# Achieving 400% Performance Gains in Legacy .NET Systems

When someone tells you a system is "slow," the first instinct is to throw hardware at it. More RAM, faster CPUs, bigger VMs. But after profiling a decade-old .NET codebase at NTT Data, I discovered that the bottlenecks had nothing to do with hardware — and everything to do with how data moved through the system.

## The Starting Point

The application processed insurance claim records in batch. On a good day, it handled around 2,000 records per minute. The client needed 10,000. Four times faster wasn't a nice-to-have — it was a contractual requirement.

## Step 1: Profile Before You Guess

The single most important lesson: **never optimize without profiling first.** 

I've seen developers spend weeks optimizing code paths that account for 0.1% of execution time. We used dotTrace and Application Insights to build a clear picture of where time was actually spent.

The results were surprising:

- **62%** of time was in database operations (not the queries themselves — the round trips)
- **23%** was in serialization/deserialization
- **11%** was in string operations
- **4%** was everything else

## Step 2: Batch Those Round Trips

The biggest offender was a pattern I call "the N+1 death spiral." For each claim, the system made individual database calls for:

- The claim record
- Associated documents (one query per document)
- Validation rules
- Audit log entries

For 2,000 claims with an average of 5 documents each, that was over 12,000 database round trips per batch cycle.

We restructured the data access layer to use batch fetching with Dapper:

```csharp
// BEFORE: N+1 queries
foreach (var claim in claims)
{
    claim.Documents = await repo.GetDocuments(claim.Id);
}

// AFTER: 1 query with proper batching
var allDocuments = await repo.GetDocumentsBatch(claimIds);
var grouped = allDocuments.GroupBy(d => d.ClaimId);
```

This single change cut processing time by nearly 50%.

## Step 3: Rethink Serialization

The system used `BinaryFormatter` (yes, really) for internal message passing. Switching to `System.Text.Json` with source generators reduced serialization time by 80% and eliminated the security concerns with `BinaryFormatter`.

## Step 4: StringBuilder and Span&lt;T&gt;

String concatenation in hot paths was creating enormous GC pressure. We moved to `StringBuilder` for assembly operations and `Span<T>` for parsing, cutting string-related overhead by 70%.

## The Result

After three weeks of targeted optimization:

- **Before:** 2,000 records/minute
- **After:** 8,400 records/minute
- **Improvement:** 420%

No new hardware. No architectural rewrite. Just measured, targeted improvements to the actual bottlenecks.

## The Takeaway

Legacy systems aren't slow because they're old. They're slow because they were built with different performance assumptions. The tools to find and fix bottlenecks are better than ever — you just have to use them before reaching for the "rewrite it all" button.
