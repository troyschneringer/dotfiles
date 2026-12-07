# SOLID

Five principles for classes and modules that are easy to change. Each one is a
way of keeping a change in one place.

## Single responsibility

A class has one reason to change. One reason means one person or one part of
the business that would ask for the change.

**Broken when**

- The class name needs "and", or ends in `Manager`, `Helper`, or `Utils`.
- Changes for unrelated reasons keep landing in the same file.
- A test needs a database, a mailer, and a clock just to check a calculation.

**Fix:** Extract Class. Split by who asks for the change. An `Invoice` that
calculates totals, renders a PDF, and saves itself becomes three: the
calculation, a renderer, and a repository.

## Open/closed

Add behaviour by adding code, not by editing code that already works.

**Broken when**

- A new type means finding and editing every `switch` or `if` chain that
  checks the type.
- The same conditional appears in several functions.

**Fix:** Replace Conditional with Polymorphism, or pass the varying behaviour
in as a function or a strategy. A new case becomes a new class and nothing else
changes.

**Don't** do this for a conditional that exists once and isn't growing. One
`switch` is fine.

## Liskov substitution

Anywhere the parent type works, every subtype works too, with no surprises.

**Broken when**

- A subclass throws "not supported" for an inherited method.
- A subclass ignores a parameter, returns something the parent never would, or
  demands more than the parent did.
- Callers check the concrete type before calling.

**Fix:** The subtype isn't really a kind of the parent. Use composition instead
of inheritance, or split the parent so each type only promises what it can do.
The classic case: a `Square` that extends `Rectangle` breaks any code that sets
width and height separately.

## Interface segregation

Don't make a caller depend on methods it doesn't use.

**Broken when**

- Implementers leave methods empty or throwing.
- A test fake has to stub ten methods to exercise one.
- Changing one method forces rebuilds or edits in callers that never call it.

**Fix:** Split the interface by what each caller needs. A `Printer` and a
`Scanner`, not one `MultiFunctionDevice` that a basic printer has to fake half
of.

## Dependency inversion

Business logic depends on abstractions it owns. Details such as the database,
the network, and the framework depend on those abstractions, not the other way
round.

**Broken when**

- Business code creates its own collaborators with `new`, or imports a concrete
  database or HTTP client.
- You can't test a rule without the real infrastructure.
- Swapping a vendor means editing business logic.

**Fix:** Define the interface next to the code that uses it, in that code's
terms: `OrderRepository.save(order)`, not `SqlClient.execute(query)`. Pass the
implementation in from outside. Wire everything together in one place at the
edge of the program.

## Using them together

- They overlap on purpose. A class with one job usually has small interfaces
  and few dependencies.
- They're for code that changes. Don't apply them to a script, a one-off, or
  code that's stable and understood.
- Each one adds indirection. If the indirection doesn't make a real change
  cheaper, it's just more code to read.
