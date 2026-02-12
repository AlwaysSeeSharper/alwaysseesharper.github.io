# Using AI to reverse-engineer game file formats (without trusting it)

I love reverse-engineering binary formats, but I hate the first hour of it.

You know the hour:
- stare at a hex dump
- guess where the header ends
- argue with yourself about endianness
- see “00 00 80 3F” and whisper “float… probably?”
- take one wrong assumption and build a whole castle on it

So I tried something: let an LLM help with the *guessing* part.

Not the “final answer” part. Just the initial hypotheses.

It worked better than I expected, as long as I treated the model like an enthusiastic intern who lies constantly by accident.

---

## The approach in one sentence

1) Extract small, representative samples of the file.  
2) Ask the model to propose a structure.  
3) Write code that tries to validate the structure.  
4) Feed the validation results back.  
5) Repeat until the format stops fighting you.

The critical rule is step 3. If you skip validation, you will hallucinate your way into a fake spec.

---

## The simplest validation code I keep reusing

The most useful early win is: scan for repeatable structure.

I start with:
- search for ASCII strings
- search for likely “magic” headers
- try little-endian vs big-endian reads
- look for plausible counts that multiply into the file size

```csharp
using System;
using System.Buffers.Binary;
using System.Text;

static class Bin
{
    public static uint U32LE(ReadOnlySpan<byte> s, int off) =>
        BinaryPrimitives.ReadUInt32LittleEndian(s.Slice(off, 4));

    public static float F32LE(ReadOnlySpan<byte> s, int off)
    {
        var u = U32LE(s, off);
        return BitConverter.Int32BitsToSingle((int)u);
    }

    public static string AsciiZ(ReadOnlySpan<byte> s, int off, int maxLen = 64)
    {
        int end = off;
        while (end < s.Length && end - off < maxLen && s[end] != 0) end++;
        return Encoding.ASCII.GetString(s.Slice(off, end - off));
    }
}
```

Then I write tiny experiments like:
- “If offset 0x20 is a table pointer, does it point inside the file?”
- “If there are N records of size S, does `N * S` line up with anything?”
- “Do multiple files show the same pattern at the same offsets?”

---

## Where the model is genuinely helpful

### It proposes multiple plausible interpretations quickly

When I’m tired, I get stuck on one assumption and force everything to fit.

The model will happily suggest:
- maybe it’s big-endian
- maybe those are floats
- maybe there’s a table-of-contents after the header

Most of those are wrong. One being right saves you time.

### It’s good at “naming” structures

Even if it can’t prove field meaning, it can propose labels that help you think:
- header
- chunk table
- record count
- string pool
- vertex buffer

Those names become useful once you start seeing the same pattern in multiple formats.

---

## Where it is dangerous

### It will invent semantics

It sees a 32-bit value and says “timestamp” because it wants to be helpful.

Do not let it assign meaning until you have evidence. A field is “timestamp-like” only when it behaves like one across samples.

### It will overfit to one sample

One file might have a special case. If you only provide one sample, the model will build a theory around it.

Always use multiple files if you can.

---

## The punchline

The model is not the reverse-engineer.

The model is the person who throws out guesses so you don’t have to spend an hour staring at a hex dump waiting for inspiration.

As long as you keep the “prove it with code” loop tight, it can speed up the most annoying part of the job.

And if you ever catch yourself thinking, “the AI says this field is definitely X”…

That’s your cue to write the smallest possible test that can embarrass that statement.
