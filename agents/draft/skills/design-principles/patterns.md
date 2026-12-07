# Design patterns

The Gang of Four patterns that come up in everyday code, arranged by the problem
they solve. Find your problem first. If none of these is your problem, you don't
need a pattern.

In languages with first-class functions, many of these are just "pass a
function". Use the lightest form that works.

## Behaviour that varies

| Problem | Pattern | In short |
|---|---|---|
| Several ways to do one job, chosen at runtime | **Strategy** | Put each way behind one interface and pass in the one to use. Often just a function. |
| Behaviour depends on the object's current state, with `if (status === ...)` everywhere | **State** | One class per state. The object hands the work to its current state. |
| The steps are fixed and the details vary | **Template Method** | The base defines the sequence and subclasses fill in steps. Prefer Strategy if you can avoid inheritance. |
| A request should pass through handlers until one deals with it | **Chain of Responsibility** | Each handler handles it or passes it on. Middleware is this. |
| An action must be queued, logged, retried, or undone | **Command** | Turn the action into an object with an `execute`, and an `undo` if needed. |
| New operations over a fixed set of types, without touching those types | **Visitor** | Rarely worth it. Reach for it only with a stable type hierarchy, such as a syntax tree. |

## Creating objects

| Problem | Pattern | In short |
|---|---|---|
| The caller shouldn't know which concrete class it gets | **Factory Method** | One function decides what to create and returns the interface. |
| Families of related objects that must match | **Abstract Factory** | One factory per family. Use only when you really have families. |
| Many optional parts, or construction in steps | **Builder** | Build step by step, then produce the object. Try named or default arguments first. |
| Exactly one instance | **Singleton** | Avoid it. It's a global, and it makes tests depend on each other. Create one instance at startup and pass it in. |

## Fitting things together

| Problem | Pattern | In short |
|---|---|---|
| You need to use something whose interface doesn't fit | **Adapter** | Wrap it in the interface your code expects. Put every third-party API behind one. |
| A subsystem is complicated and most callers need little of it | **Facade** | One simple entry point in front of the complexity. |
| Add behaviour such as logging, caching, or retries without changing the class | **Decorator** | Wrap the object in another with the same interface. They stack. |
| Control access to an object: lazy loading, permissions, remote calls | **Proxy** | Same interface, stands in front of the real one. |
| Treat one thing and a group of things the same way | **Composite** | Leaves and containers share an interface. Trees, menus, file systems. |

## Keeping things in sync

| Problem | Pattern | In short |
|---|---|---|
| When one thing changes, others must react, and it shouldn't know who they are | **Observer** | Subscribers register and the subject notifies them. Events and callbacks are this. |
| Many objects talk to each other in a tangle | **Mediator** | They talk to one coordinator instead of to each other. |
| Walk a collection without exposing how it's stored | **Iterator** | Built into most languages. Use the language's own. |

## Before you use one

1. Name the problem in your own words. If you can't, stop.
2. Check that the problem exists now, in this code, not in a future you're
   imagining.
3. Look for what the codebase already does for this problem. Use that.
4. Try the plain version first: a function, a map of functions, a parameter.
5. Name the pattern in the code, such as `RetryDecorator` or `PricingStrategy`,
   so the next reader recognises it.

## Signs you've overdone it

- A factory that creates one type.
- A strategy with one implementation.
- An interface nobody else implements, in front of a class nobody needs to fake.
- More files than ideas.
- You have to explain the structure before anyone can find the logic.

Take it back out. Inline Class and Inline Function are refactorings too.
