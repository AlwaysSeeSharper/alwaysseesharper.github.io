# Abusing the .NET JIT as a runtime code generator (on purpose)

I used to think “runtime codegen” in .NET meant one of two things:

- you’re doing something normal with `Expression.Compile()`, or
- you’ve got `ILGenerator` open at 2 AM and you’re one coffee away from writing bytecode poetry.

Then I accidentally built a third option: letting the JIT do the hard part, and treating “C# that I generate” as my IR.

This is not a recommendation. This is a field report.

---

## The itch: I wanted a fast predicate engine

I had a pile of rules that looked like:

- `Price > 100 && Volume > 1_000_000`
- `(Symbol == "ES") && (Hour >= 9 && Hour < 16)`
- `abs(ChangePct) > 0.8 && Spread < 0.25`

If you evaluate these rules naively (a tree of delegates, a switch statement, a bunch of virtual calls), you can make it work, but you’ll also watch your CPU quietly melt if you run it over a live feed.

So I tried the usual options:

- interpret an AST (simple, slow-ish)
- compile expression trees (decent, sometimes surprisingly expensive)
- emit IL (fast, fragile)
- build a giant hand-written matcher (fast, soul-destroying)

And then I did the “bad idea” version:

**Generate a closed generic method at runtime, call it a bunch, and let tiered compilation optimize it for the hot path.**

---

## The mental model: the JIT is your optimizing backend

The JIT does a lot of the work you actually want:

- inlining small methods
- constant folding
- eliminating bounds checks in tight loops
- specializing generics (especially value types)
- “tiered compilation” re-jitting hot methods with more time spent optimizing

So instead of emitting IL directly, I started generating *source-level structure* that makes the JIT happy.

If you can arrange for your rules to become something like “a method with a bunch of straight-line comparisons”, the JIT can turn that into exactly the kind of machine code you would have written in a lower-level language.

The trick is: you need to feed it code that becomes stable and hot.

---

## A minimal example: compile a rule into a DynamicMethod, but keep it boring

Yes, I’m about to use `DynamicMethod`. The point is not “IL emit is cool” (it is). The point is that the JIT will optimize the method like any other once you call it enough.

Here’s a boring predicate that stays in JIT-friendly territory:

```csharp
using System;
using System.Reflection.Emit;

public static class RuleFactory
{
    public static Func<int, int, bool> Build(int minA, int minB)
    {
        // (a >= minA) && (b >= minB)
        var dm = new DynamicMethod(
            name: "Rule",
            returnType: typeof(bool),
            parameterTypes: new[] { typeof(int), typeof(int) },
            restrictedSkipVisibility: true);

        var il = dm.GetILGenerator();

        il.Emit(OpCodes.Ldarg_0);
        il.Emit(OpCodes.Ldc_I4, minA);
        il.Emit(OpCodes.Clt);          // a < minA
        il.Emit(OpCodes.Ldc_I4_0);
        il.Emit(OpCodes.Ceq);          // !(a < minA)  => a >= minA

        il.Emit(OpCodes.Ldarg_1);
        il.Emit(OpCodes.Ldc_I4, minB);
        il.Emit(OpCodes.Clt);          // b < minB
        il.Emit(OpCodes.Ldc_I4_0);
        il.Emit(OpCodes.Ceq);          // b >= minB

        il.Emit(OpCodes.And);
        il.Emit(OpCodes.Ret);

        return (Func<int, int, bool>)dm.CreateDelegate(typeof(Func<int, int, bool>));
    }
}
```

That’s not the interesting part. The interesting part is what happens when you generate *lots* of these, call them enough, and then profile.

- If you generate too many distinct methods, you can tank startup and balloon memory.
- If you keep the number of compiled rules stable and hammer them, tiered compilation can kick in and things get surprisingly fast.

---

## What actually worked (for me)

### 1) Compile per “shape”, not per “value”

If you generate a new method for every threshold (`minA = 100`, `minA = 101`, …), you’ll create a little JIT garbage fire.

Instead, generate a fixed method shape and pass thresholds as data. Let the JIT optimize the shape once.

In other words: you want *one hot method*, not ten thousand lukewarm ones.

### 2) Make the hot path obvious

The JIT is not psychic. If your predicate is a mess of interfaces and virtual calls, it can’t inline through it.

The best results came from:

- structs over classes for tiny value carriers
- `readonly` data blobs
- simple loops
- explicit comparisons
- avoiding “clever” LINQ in the hot path (sorry, LINQ)

### 3) Measure tiered compilation instead of guessing

Tiered compilation can change the story mid-run. Something can start “meh” and become “great” after it warms up.

So I stopped benchmarking one-shot runs and started doing:

- warm up for N iterations
- measure a long steady-state run

If you don’t do this, you’ll confidently optimize the wrong thing and then wonder why it got slower in production.

---

## Where it went off the rails

### JIT cache explosion (aka: I made my own problem)

If you generate too many distinct dynamic methods, you will:

- spend time JITting instead of doing work
- keep a lot of code pages alive
- hurt instruction cache locality
- have fun explaining to yourself why your memory graph looks like a staircase

This is the same story as “compile everything to native code” in any system: it’s fast *after* it exists, and expensive *to create*.

### AOT makes this whole game awkward

If you ever want NativeAOT or aggressive trimming, runtime codegen gets uncomfortable fast. Some approaches still work, but the “just generate code” vibe fades quickly.

This is one reason I like building systems that can fall back to interpretation.

---

## The version I’d ship

If I were building a real product out of this, I’d do a hybrid:

- interpret initially (fast startup, low memory)
- profile which rules are hot
- JIT-compile only the hot ones
- keep the compiled set bounded
- periodically evict cold compiled rules

That gives you most of the performance wins without turning your app into a “compiler that occasionally does business logic.”

---

## The real takeaway

The JIT is not a magic wand, but it *is* a real optimizer sitting in your process.

If you design your runtime rule engine so the “final evaluation” happens in a small, stable, boring method, the JIT can do the exact kind of work you would do by hand in C++.

And if you design it wrong, you invent a new genre of performance problem.

Which, honestly, is also kind of fun.
