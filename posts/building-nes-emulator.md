# Building a NES Emulator: Lessons in Low-Level Programming

There's something deeply satisfying about writing software that pretends to be hardware. My NES emulator project started as a curiosity — "how hard can it be to emulate a 40-year-old CPU?" — and became one of the most educational experiences of my career.

## Why the NES?

The Nintendo Entertainment System runs on the MOS 6502 processor, the same CPU that powered the Apple II and Commodore 64. It's simple enough to be approachable (56 instructions, 13 addressing modes) but complex enough to teach real lessons about how computers actually work.

Also, I wanted to play Mega Man without an emulator I didn't write. Professional development and nostalgia — the perfect combination.

## The 6502: Deceptively Simple

The 6502 has three general-purpose registers (A, X, Y), a stack pointer, a program counter, and a status register. That's it. No floating point unit, no SIMD instructions, no branch predictor. Just raw, beautiful simplicity.

But "simple" doesn't mean "easy to emulate correctly." Here's what caught me:

### Cycle Accuracy Matters

The NES's PPU (Picture Processing Unit) is tightly synchronized with the CPU. If your CPU emulation is off by even one cycle, graphical glitches appear. Games that use mid-frame rendering tricks (like *Battletoads*) will break completely.

```csharp
public void ExecuteInstruction()
{
    byte opcode = ReadByte(PC++);
    
    switch (opcode)
    {
        case 0xA9: // LDA Immediate
            A = ReadByte(PC++);
            SetZeroNegativeFlags(A);
            Cycles += 2;
            break;
            
        case 0xAD: // LDA Absolute
            ushort addr = ReadWord(PC);
            PC += 2;
            A = ReadByte(addr);
            SetZeroNegativeFlags(A);
            Cycles += 4;
            break;
        
        // ... 54 more instructions across 151 opcodes
    }
}
```

### Memory-Mapped I/O is Wild

The NES doesn't have separate I/O ports. Everything — controller input, graphics registers, sound registers — is mapped to memory addresses. Reading from address `$2002` doesn't give you RAM contents; it gives you the PPU status register and *clears the vertical blank flag as a side effect*.

This means reads can have side effects. Welcome to 1983.

### The Undocumented Opcodes

The 6502 has 256 possible opcodes but only 151 are "official." The remaining 105 are undocumented behaviors that arise from how the silicon decodes instructions. Some games use them. Your emulator needs to handle them.

## What I Learned (That Applies to All Software)

**1. Read the spec first, then the spec again.** I thought I could wing it from blog posts. I was wrong. The nesdev wiki became my bible.

**2. Test at the smallest unit possible.** I wrote tests for individual opcodes before ever trying to run a ROM. When things broke (and they did), I knew exactly where to look.

**3. Bit manipulation is a superpower.** Working with the 6502 made me completely comfortable with bitwise operations, flag registers, and binary arithmetic. These skills transfer directly to performance-sensitive code in any language.

**4. Abstractions exist for good reasons.** After manually managing memory maps, cycle counts, and hardware registers, I have a much deeper appreciation for operating systems, compilers, and runtime environments.

## Current Status

The emulator successfully runs most mapper-0 games (Super Mario Bros, Donkey Kong, etc.). I'm currently working on additional mapper support to handle games with bank switching — the memory expansion technique that let later NES games grow beyond the base 32KB.

Next up: the x86. Because apparently I enjoy suffering.
