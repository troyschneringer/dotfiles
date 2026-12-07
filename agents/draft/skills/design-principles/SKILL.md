---
name: design-principles
description: Software design principles for well-factored code - SOLID, Gang of Four design patterns, and DRY. Use when creating a new module, class, or interface, deciding how to structure a change, choosing between designs, picking a pattern, or judging whether existing code is well designed.
---

# Design principles

Good design makes the next change cheap. That's the test for every choice here.

## Start simple

In order of importance, the code should:

1. Pass its tests.
2. Say clearly what it does.
3. Say each thing once.
4. Have nothing it doesn't need.

Build for today's requirements. Add structure when the code asks for it, not
before.

## What good looks like

- **One job.** You can say what a function, class, or module does in one
  sentence without "and".
- **Hidden details.** Callers know what it does, not how. You can change the
  inside without touching them.
- **Few, explicit dependencies.** Passed in, not reached for. No globals, no
  hidden singletons.
- **Related things together.** Code that changes together lives together.
- **Open to extension.** A new case means new code, not edits scattered through
  old code.
- **Easy to test.** If it's hard to test, the design is telling you something.
  Listen to it.

## Say each thing once

DRY is about knowledge, not text. Every rule, calculation, and decision should
live in one place.

- Same rule in two places: remove the duplication.
- Two pieces of code that look alike but change for different reasons: leave
  them. Merging them couples things that aren't related.
- The wrong abstraction costs more than duplication. Wait for the third case
  before you extract.

## SOLID

Read `solid.md` when you're shaping a class or an interface, or when one of
these shows up:

| Principle | You're breaking it when |
|---|---|
| Single responsibility | One class changes for unrelated reasons |
| Open/closed | Every new case means editing the same `switch` |
| Liskov substitution | A subtype throws, ignores, or special-cases what its parent promised |
| Interface segregation | Implementers stub out methods they don't need |
| Dependency inversion | Business logic creates its own database, clock, or HTTP client |

## Patterns

A pattern is a name for a solution to a problem that keeps coming up. Start from
the problem, never from the pattern.

Read `patterns.md` when you have one of these problems:

- behaviour that varies by type or by case
- objects that are complicated or expensive to create
- code that must work with an interface it wasn't written for
- one change that must notify many others
- steps that are fixed while the details vary
- an operation you need to queue, undo, or log

## When NOT to

- Don't add an interface with one implementation, unless it's a boundary you
  need to fake in tests.
- Don't add a pattern because the code might need it someday.
- Don't add a layer that only passes calls through.
- Don't generalise from one example. Or from two.
- Don't redesign code the task doesn't touch.

If you can't name the change that the extra structure makes cheaper, leave it
out.

## In an existing codebase

Its conventions beat these. Follow the structure, naming, and patterns already
there, even where you'd choose differently. Consistency is worth more than your
preference. If the existing design is in the way, say so and propose a change.
Don't start a second style beside the first.

## Working with the other skills

- Write the test first. Hard-to-test code is a design problem you find early.
  See `tdd`.
- Get to a better design in small safe steps, not a rewrite. See `refactoring`.
