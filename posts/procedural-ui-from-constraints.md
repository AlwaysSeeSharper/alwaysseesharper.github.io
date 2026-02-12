# Procedural UI: generating web layouts from a constraint solver

I have built the same responsive layout five hundred times.

Cards in a grid. A sidebar that collapses. A “featured” tile that gets more space. A breakpoint that exists only because one title is long.

So I tried something different: **treat layout like a constraint problem.**

Instead of “at 1024px do this,” I wanted:

- the featured card should be at least 2x the area of a normal card
- no card should be narrower than 240px
- keep related cards near each other if possible
- don’t make the grid taller than it needs to be
- prefer fewer columns unless it wastes too much space

That’s not CSS anymore. That’s a solver.

---

## Constraints in plain English

A constraint is a statement like:

- `cardWidth >= 240`
- `columns <= 6`
- `featuredSpan >= 2`
- total height should be minimized
- if two cards are linked, penalize distance between them

You can implement this with:
- a real solver (Z3, Cassowary, OR-Tools)
- or a custom search with scoring (sometimes easier)

I went with a real solver because I wanted hard rules and soft preferences in the same system.

---

## The basic idea: solve for a grid assignment

Given:
- N cards
- a maximum number of columns (based on viewport)
- card “kinds” (normal/featured/wide)
- optional grouping relationships

Solve for:
- `(row, col, rowSpan, colSpan)` for each card

Then emit:
- container CSS (`grid-template-columns`)
- per-card placement CSS (`grid-column`, `grid-row`)

The output is boring. The process is the interesting part.

---

## Why this isn’t totally pointless

I expected this to be a novelty. It turned out to be useful in a few cases:

### Dashboards with dynamic content

When cards appear/disappear based on user settings, hand-authored layouts get ugly fast.

A solver can re-pack things without you writing fifteen conditional CSS branches.

### “Featured” content that should win gracefully

Constraints make “featured wins” a policy, not a pile of breakpoints.

### Density and accessibility tuning

If you treat minimum sizes and predictable reading order as constraints, you can keep the layout from doing cursed things at certain widths.

---

## The part that still annoys me

This approach is not free:

- you need a fallback when no nice solution exists
- you need deterministic output (no layout jitter)
- you need to keep reading order sensible
- you can’t run an expensive solve on every resize event like a maniac

My compromise:
- solve at a small set of breakpoints
- cache solutions
- only re-solve when the card set changes

So yes, breakpoints still exist. They’re just fewer, and the layouts at each breakpoint are generated.

---

## The thing I’d build next

A dev overlay that shows:
- which constraints were active
- what got violated (and why)
- which soft preferences won

Because the real dream isn’t “run a solver forever.”

The dream is “use a solver to discover good layouts, then ship them.”

---

If you’ve ever stared at a responsive layout bug and thought, “this feels like a math problem,” you’re not wrong.

Sometimes it literally is.
