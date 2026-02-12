# Recreating 2004-style PHP architecture in .NET (so you can feel it)

I have a theory that a lot of modern “best practices” only stick once you’ve been personally burned by the old stuff.

You can read about why global state is bad. You can nod politely about why “execute whatever file the request points at” is terrifying. You can memorize the phrase “separation of concerns.”

Or you can build a tiny web app that recreates 2004-era PHP vibes and watch it fail in real time.

That’s what I did.

Not because I miss it. Because I wanted to *understand* it.

---

## The rules of the experiment

- It has to run on ASP.NET Core.
- It has to be “include-driven”: request comes in, it chooses a file, it runs it.
- Templates and logic must be mixed.
- State must leak.

One safety rule so I didn’t accidentally create a security incident:

> This app only runs locally. No public hosting. No untrusted input.

---

## Reintroducing the classic sins

### Global request bag (aka: the junk drawer)

Every page gets a shared dictionary:

```csharp
public static class G
{
    public static readonly Dictionary<string, object?> Globals = new();
}
```

Yes, static. Yes, shared across requests.

The first time you run concurrent requests, you learn why this is awful. It’s not theoretical. It’s immediate.

### Implicit side effects (aka: “why did this change?”)

Pages mutate globals, includes mutate globals, helpers mutate globals.

So you can create a bug where changing the footer breaks login. Which is… historically accurate.

### Logic mixed with templates (aka: spaghetti couture)

Control blocks right next to HTML. No boundaries. No shame.

---

## The specific bugs that appear like clockwork

### Caching bugs

If you cache parsed templates:
- it gets faster
- edits don’t show up
- you restart the app like it’s 2006

If you don’t cache:
- it stays slow
- you still have bugs, just slower

### Race conditions you can reproduce with two tabs

- user A sets `G["currentUser"]`
- user B sets `G["currentUser"]`
- user A sees user B’s name in the header

It takes about five minutes to build a horrifying demo.

### Debugging via printf, because you gave up

Once enough behavior is implicit, stepping through a debugger becomes less useful than printing “I GOT HERE”.

---

## Why do this at all?

1) It’s a teaching tool.  
Once you feel the pain, modern patterns stop sounding like dogma.

2) It makes you better at rescuing legacy apps.  
Plenty of real systems still have these shapes, even if they’re written in modern frameworks.

---

## The only advice in this post

If you inherit a codebase that feels like this, resist the urge to rewrite everything.

Instead:
- put boundaries around state
- isolate the worst side effects first
- add visibility (logging/tracing)
- write tests around the valuable flows

And if you ever feel tempted to add a static global bag “just for convenience”…

Go build this experiment first. It will cure you.
