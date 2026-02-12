# A tiny scripting language that compiles to LINQ expression trees

Every dev eventually ships the same feature under a new name:

> “Can the user filter this list?”

At first it’s a dropdown. Then it’s “advanced filters.” Then it’s “just let me type the query.”

And that’s where you either:
1) build a safe little language, or  
2) accidentally invent Remote Code Execution with a friendly UI.

I wanted option (1).

My goal was a syntax like:

```
(price > 100 and volume > 1_000_000) and startsWith(symbol, "E")
```

…and a result that is a real `Expression<Func<T, bool>>` so I can:
- run it in memory, or
- feed it to EF Core and let it become SQL (when possible)

This post is about how that actually went.

---

## Why expression trees, specifically?

Expression trees are a weirdly practical “middle layer”:

- they’re structured (not a string)
- they’re inspectable (you can validate them)
- they can become delegates (fast enough for most uses)
- they can be translated by providers (sometimes)

The “sometimes” is important. EF Core will translate a lot, but not everything. Your tool has to accept that and fail gracefully.

---

## The language: keep it tiny or it will eat you

I kept the grammar intentionally boring:

- numbers, strings, booleans
- identifiers
- parentheses
- `and`, `or`, `not`
- `== != < <= > >=`
- a small list of whitelisted functions

That was it. No loops. No variables. No “let”. No user-defined functions. No arithmetic at first (I added it later and immediately regretted it).

This is a filter language. Not a programming language. That boundary matters.

---

## Parsing: Pratt parsing saved me

I used a Pratt parser because it makes operator precedence easy without writing a wall of recursive descent code.

You give each operator a binding power and the parser does the rest. The code is short, and it doesn’t feel like you’re assembling IKEA furniture without the instructions.

---

## Compiling into Expression trees

Once you have an AST, you walk it and produce expression nodes.

The key trick is: you need a parameter expression for the target object.

```csharp
var param = Expression.Parameter(typeof(T), "x");
```

Then identifiers become member access:

```csharp
Expression ReadIdentifier(string name)
{
    var prop = typeof(T).GetProperty(name,
        System.Reflection.BindingFlags.Instance |
        System.Reflection.BindingFlags.Public |
        System.Reflection.BindingFlags.IgnoreCase);

    if (prop == null)
        throw new Exception($"Unknown field '{name}'.");

    return Expression.Property(param, prop);
}
```

And you whitelist functions with explicit signatures.

---

## Whitelisting functions without opening a trapdoor

I treated every function call as suspicious.

Instead of letting users call arbitrary methods, I built a dictionary:

```csharp
var functions = new Dictionary<string, Func<Expression[], Expression>>(StringComparer.OrdinalIgnoreCase)
{
    ["startsWith"] = args => Expression.Call(
        args[0],
        typeof(string).GetMethod(nameof(string.StartsWith), new[] { typeof(string) })!,
        args[1]),
};
```

Then the compiler checks:
- function exists
- argument count matches
- argument types make sense

No reflection escape hatches. No “just call whatever.” No surprises.

---

## The EF Core reality check

The first time you ship this and point it at a database, you learn what “translation” really means.

So I ended up with two paths:

1) **Try provider translation**
2) If translation fails, either:
   - fall back to in-memory filtering (if the dataset is small), or
   - reject the query and tell the user which function/operator caused it

If you hide translation errors, you’ll create a debugging nightmare for future you.

---

## A small, complete example

Given this filter:

```
price >= 100 and startsWith(symbol, "E")
```

You compile it into:

```csharp
Expression<Func<T, bool>> predicate = x =>
    x.Price >= 100 &&
    x.Symbol.StartsWith("E");
```

That’s the entire point. You get a real expression tree you can:
- inspect
- run
- translate

---

## What I’d do differently next time

- Write a test suite early. Parser bugs are sneaky.
- Keep the language small. Every “just one more feature” multiplies complexity.
- Treat translation errors as a first-class UI thing.

If you keep the boundaries tight, this becomes one of those tools you reuse everywhere: admin panels, dashboards, internal apps, even game tooling.

And the best part is you get to say, with a straight face, that you built a compiler.
