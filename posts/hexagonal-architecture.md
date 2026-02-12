# Why Hexagonal Architecture Changed How I Think About Code

For years, I built applications the way most of us learned: controllers at the top, services in the middle, repositories at the bottom. The classic layered architecture. It works — until it doesn't.

## The Breaking Point

The moment that changed everything for me was a migration project at NTT Data. We had a monolithic WPF application that needed to move to Azure microservices. The business logic was tangled with infrastructure concerns so deeply that extracting it felt like performing surgery with a chainsaw.

Every database call was woven into the service layer. Every external API dependency was hard-coded into the business rules. Testing meant spinning up entire environments. Changing one thing risked breaking ten others.

## Ports and Adapters: The Revelation

Hexagonal architecture (or "ports and adapters") flips the dependency direction. Instead of your business logic depending on your database, your database depends on an interface defined by your business logic.

```csharp
// The PORT — defined by the domain
public interface IOrderRepository
{
    Task<Order> GetByIdAsync(OrderId id);
    Task SaveAsync(Order order);
}

// The ADAPTER — infrastructure implements the port
public class SqlOrderRepository : IOrderRepository
{
    public async Task<Order> GetByIdAsync(OrderId id)
    {
        // SQL Server implementation
    }
}
```

This sounds simple. It is simple. But the implications are profound.

## What Changed

**Testing became trivial.** Business logic tests don't need a database, an HTTP client, or a message queue. They test pure behavior against in-memory fakes.

**Migrations became manageable.** When we moved from SQL Server to Cosmos DB for one service, we wrote a new adapter. The business logic didn't change at all. Not a single line.

**Onboarding got faster.** New team members could understand the domain model without wading through infrastructure noise. The architecture told a story about the business, not about the tech stack.

## The Mental Shift

The real change wasn't in the code structure — it was in how I think about dependencies. Every time I write a new feature, I ask: "What does the *business* need?" not "What does the *framework* provide?"

This sounds obvious in retrospect, but years of working framework-first had trained my brain to think in terms of controllers, middleware, and ORM mappings rather than in terms of domain concepts.

## Advice for Teams Considering the Switch

1. **Start with one bounded context.** Don't rewrite everything at once.  
2. **Let the domain drive the ports.** Don't just wrap your existing repositories in interfaces and call it hexagonal.  
3. **Embrace the verbosity.** Yes, you'll have more files. The clarity is worth it.  
4. **Invest in your team's understanding.** Architecture only works if everyone follows it.

Hexagonal architecture isn't a silver bullet. But for teams building complex, long-lived systems that need to evolve — it's the clearest thinking tool I've found.
