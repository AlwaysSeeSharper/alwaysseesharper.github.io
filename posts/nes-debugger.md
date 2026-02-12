# Writing a NES emulator debugger that understands intent (not just opcodes)

The first time I bolted a debugger onto my NES emulator, I felt smug for about fifteen minutes.

I had a disassembly view. I had step/over/out. I could set breakpoints on $C012 and watch the CPU politely stop there like a well-trained dog.

Then I tried to answer the only question I actually cared about:

"Why did the sprite flicker on frame 237?"

I stared at a trace log that looked like a receipt from Hell. It was technically correct, and completely useless. The emulator was telling me what the CPU did, not what the game *meant* to do.

That is the gap I want to talk about: building a debugger that stops being an opcode microscope and starts acting like a nosey coworker who asks, "Ok, but what were you trying to accomplish?"

This post is about the little tricks that get you there.

---

## The problem with opcode goggles

A normal emulator debugger is great at low-level questions:

- Did the CPU jump to the wrong address?
- Did this instruction write the wrong byte?
- Is the stack corrupted?

The moment you start doing game dev archaeology, the questions shift:

- Where does the game wait for VBlank?
- Which code path is the NMI handler, and what does it do per frame?
- When does it read input, and how does it debounce it?
- What code uploads sprite OAM data, and why is it sometimes late?
- What is the difference between "logic update" and "render update" in this particular ROM?

If you have ever used a mature NES debugger like Mesen or FCEUX, you know the vibe. The good ones already give you a lot: PPU viewers, nametables, OAM, palettes, breakpoints on PPU register writes, and so on.

What I wanted was a layer above that. Something that watches behavior and starts labeling it in human-ish terms.

Not "STA $2006". More like "VRAM address set for a nametable update."

---

## What "intent" looks like on the NES

The NES has a handful of memory-mapped I/O addresses that scream intent if you pay attention:

- PPU registers: $2000-$2007
- OAM DMA: $4014
- Controllers: $4016/$4017
- APU and misc: $4000-$4017 (and friends)
- NMI entry point: vector at $FFFA-$FFFB

Games are forced into patterns because the hardware is picky. VRAM writes are time-sensitive. Sprite DMA is chunked. Input is polled through a shift register. Most games end up with a frame loop that smells like:

1. Wait for NMI / VBlank
2. Read input
3. Update game state
4. Prepare buffers
5. In NMI: upload sprites and push VRAM updates

The debugger can exploit that. If you can recognize those patterns, you can stop showing raw execution and start showing "phases".

---

## Step one: record events, not instructions

If you only log CPU instructions, you are stuck doing interpretation later, and it is miserable. Instead, log high-level events as they happen.

Think of each executed instruction as potentially producing a handful of interesting events:

- Entered NMI / IRQ / Reset
- Read from controller port
- Wrote to a PPU register (and which one)
- Performed OAM DMA
- Wrote to APU registers
- Crossed a scanline / dot boundary (if you have that info)

Here is a sketch in C# of what I mean. This is not "drop-in emulator code", it's the shape of the idea:

```csharp
public enum EventKind
{
    NmiEnter,
    IrqEnter,
    CpuRead,
    CpuWrite,
    PpuRegWrite,
    PpuRegRead,
    OamDma,
    ControllerStrobe,
    ControllerRead,
}

public readonly record struct TraceEvent(
    long Cycles,
    ushort PC,
    EventKind Kind,
    ushort Address,
    byte Value);

public sealed class EventTap
{
    private readonly List<TraceEvent> _events = new();

    public IReadOnlyList<TraceEvent> Events => _events;

    public void OnCpuWrite(long cycles, ushort pc, ushort addr, byte value)
    {
        if (addr is >= 0x2000 and <= 0x2007)
            _events.Add(new(cycles, pc, EventKind.PpuRegWrite, addr, value));
        else if (addr == 0x4014)
            _events.Add(new(cycles, pc, EventKind.OamDma, addr, value));
        else if (addr == 0x4016)
            _events.Add(new(cycles, pc, EventKind.ControllerStrobe, addr, value));
        else
            _events.Add(new(cycles, pc, EventKind.CpuWrite, addr, value));
    }

    public void OnCpuRead(long cycles, ushort pc, ushort addr, byte value)
    {
        if (addr == 0x4016 || addr == 0x4017)
            _events.Add(new(cycles, pc, EventKind.ControllerRead, addr, value));
        else if (addr is >= 0x2000 and <= 0x2007)
            _events.Add(new(cycles, pc, EventKind.PpuRegRead, addr, value));
        else
            _events.Add(new(cycles, pc, EventKind.CpuRead, addr, value));
    }

    public void OnNmiEnter(long cycles, ushort pc)
        => _events.Add(new(cycles, pc, EventKind.NmiEnter, 0, 0));
}
```

Now you have something you can slice without re-decoding opcodes later. The event stream is where "intent" lives.

---

## Step two: find the frame boundary (and stop guessing)

On the NES, NMI is your friend. Many games use NMI as the per-frame boundary, because it is the only sane time to touch VRAM.

So the first "intent feature" I built was embarrassingly simple:

- Mark NMI entry as "start of a frame update"
- Group events between NMI entries
- Show a tiny frame timeline

Even if a game does weird stuff, this gives you a stable anchor. It also makes bugs easier to talk about:

"Sprites flicker because OAM DMA happened late in the NMI window" is a sentence you can actually work with.

Implementation detail: you can find the NMI handler entry point from the vector at $FFFA-$FFFB, but you can also detect it dynamically by catching the NMI signal and logging the PC when the CPU starts executing its handler.

I prefer dynamic logging because it survives mapper quirks and my own bugs.

---

## Step three: teach the debugger a few "obvious" patterns

Once you have a frame-chunked event list, you can start doing pattern recognition. Keep it dumb at first. Dumb is fine. Dumb that works is gold.

### 1) VRAM upload sequences

A lot of games do some version of:

- Write high byte to $2006
- Write low byte to $2006
- Stream bytes into $2007

If you watch $2006/$2007 writes, you can label the block as "VRAM upload" and record the destination address and length.

You do not need perfect accuracy to make this useful. You are not proving a theorem. You are building a tool that helps your eyes.

### 2) OAM DMA

Any write to $4014 is "sprite upload". Period.

That single event is so meaningful that I ended up giving it special UI. When you can click an OAM DMA event and jump straight to the page of RAM it used as the source, debugging sprite garbage becomes way less mystical.

### 3) Controller reads

Input polling is usually a strobe to $4016, followed by reads from $4016 (and sometimes $4017) in a tight loop.

When you detect "strobe then N reads", you can label it as "input poll" and record how many bits were consumed.

This sounds small, but it lets you answer questions like:

- Is the game reading input every frame?
- Is it reading twice (once in main loop, once in NMI)?
- Is it doing a weird number of reads and shifting garbage?

### 4) The VBlank wait loop

This is one of those NES behaviors that becomes obvious once you look for it. Many games spin on $2002 (PPUSTATUS) waiting for a flag.

If you detect a tight loop with repeated reads from $2002, label it as "VBlank wait" and show how long it waited in cycles.

The first time you see a game waiting too long, or not waiting at all, you immediately know where to look next.

---

## Step four: build a tiny "intent classifier" for code regions

Once you can label events, the next step is labeling *where they came from*.

I do this by maintaining a running profile keyed by PC (or by subroutine entry if you have a call stack):

- How often does this address write to PPU regs?
- How often does it touch $4014?
- Does it read input?
- Does it run inside NMI frequently?

After a few seconds of gameplay, you can start tagging code blocks:

- "PPU-heavy"
- "Sprite upload"
- "Input poll"
- "Main loop hotspot"
- "NMI handler region"

This is not machine learning. It is a handful of counters and some thresholds.

Here is the kind of logic I mean:

```csharp
public sealed class PcProfile
{
    public int PpuWrites;
    public int OamDma;
    public int ControllerReads;
    public int TotalEvents;
    public int NmiFramesSeen;
}

public static string? Classify(PcProfile p)
{
    if (p.TotalEvents < 50) return null;

    var ppuRatio = (double)p.PpuWrites / p.TotalEvents;
    if (p.OamDma > 0) return "sprite upload";
    if (p.ControllerReads > 20) return "input poll";
    if (ppuRatio > 0.30) return "PPU update";
    if (p.NmiFramesSeen > 30 && ppuRatio > 0.10) return "NMI work";
    return null;
}
```

If you have ever tried to reverse-engineer a ROM with no symbols, this kind of labeling feels like cheating.

You still have to do the real work, but now the debugger is pointing a flashlight at the right rooms.

---

## A concrete example: "why are my sprites flickering?"

This is the kind of bug that sent me down this rabbit hole.

With an intent-aware debugger, the investigation stops being abstract:

1. Go to the frame timeline.
2. Find a frame where sprites flicker.
3. Look for the OAM DMA event (write to $4014).
4. Compare its cycle timestamp to other frames.

If the OAM DMA is happening later than usual, that is a real clue. Maybe your PPU timing is off. Maybe you are running too much code inside NMI. Maybe you are missing a stall.

If the OAM DMA source page changes unexpectedly, that is another clue. Maybe you are writing sprites into the wrong page. Maybe your zero page pointer got clobbered.

In a normal debugger, you might eventually find this, but you would do it by scrolling, stepping, and suffering. With intent labels, you jump straight to "the sprite upload for this frame" and start from there.

---

## The part that surprised me: it helps emulator correctness too

I started this as a quality-of-life tool for reverse engineering.

It also turned into a correctness detector.

When you build event timelines, you notice when your emulator behaves strangely:

- PPU writes happening outside VBlank in games that should not do that
- Input polling happening in the wrong phase
- NMI handler re-entering unexpectedly
- VRAM upload sequences getting interrupted

Sometimes the game is weird. Often, the emulator is wrong.

The debugger doesn't just help you inspect the ROM. It helps you inspect your emulator.

---

## UI: the boring part that makes it usable

If you build all of this and then dump it into a log, you have reinvented the original problem.

The best UI move I made was a compact "frame strip" view:

- Each frame is a row
- Inside the row, you render labeled blocks: input poll, VRAM upload, OAM DMA
- Clicking a block jumps you to the disassembly at the PC that produced it
- Hover shows counts and key values (VRAM destination, DMA page, input bits read)

You do not need a fancy frontend. You just need to stop forcing yourself to interpret a million tiny details every time.

This is the entire point: the debugger should do the boring interpretation so your brain can do the interesting part.

---

## Where to take it next (if you feel like going too far)

There is a slippery slope here, and it is fun:

- Detect common engine structures: sprite update loops, entity iterators, collision passes
- Auto-label RAM addresses by behavior ("this byte looks like a frame counter")
- Compare runs and highlight deltas ("this frame did an extra VRAM upload")
- Save and replay timelines like flight recorder data

You can also stop and ship something halfway through. That is allowed. The NES is already hard enough.

---

If you build any piece of this, the win is immediate: you go from "I can see everything" to "I can see what matters."

And once you have that, you stop asking the emulator "what happened?" and start asking the game "why did you do that?"

That is the moment the debugger stops being a microscope and starts being a translator.
