---
name: refactoring
description: Safe refactoring, following Martin Fowler's "Refactoring". Use for any change to the structure of code that must keep its behaviour the same - renaming, extracting, moving, splitting, removing duplication, or cleaning up before or after a feature.
---

# Refactoring

Refactoring changes how code is built without changing what it does. If the
behaviour changes, it isn't refactoring.

## Before you start

- **The tests are green.** Run them first. If they're red, stop. That's a bug
  to fix, not a refactor.
- **The code is covered.** If the code you're about to change has no tests,
  write them first and commit them. Use the `tdd` skill.
- **The tree is clean.** Commit or set aside other work, so you can always get
  back to the last green state.
- **You know why.** Refactor to make the next change easier or the code easier
  to understand. "It could be nicer" isn't a reason.

## Two hats

You're either adding behaviour or refactoring. Never both at once.

- Refactoring: no new behaviour, no new tests, tests stay green.
- Adding behaviour: new tests, no restructuring.

Switch as often as you like. Just know which hat is on, and commit before you
swap.

## The steps

1. Pick ONE refactoring. Name it.
2. Make the smallest change that moves toward it.
3. Run the tests.
4. Green: commit. Red: undo that step and take a smaller one.
5. Repeat.

When a step goes red, don't debug it. Go back to the last green state and try a
smaller step. Small steps are faster because you never have to hunt for what
broke.

Each named refactoring in the book has mechanics: a sequence of small steps that
keeps the code working throughout. Follow them. For example, Extract Function:

1. Create the new function and name it for what it does, not how.
2. Copy the code into it.
3. Pass in what it reads. Return what it changes.
4. Run the tests.
5. Replace the original code with a call.
6. Run the tests. Commit.

## When to refactor

- **Before a feature.** If the change is hard to make, first make the change
  easy, then make the easy change. That's two separate commits, or two PRs.
- **To understand.** If you had to work out what code does, put that
  understanding into the code with a better name or a smaller function.
- **The third time.** The first time, write it. The second time, notice the
  duplication. The third time, refactor.

Don't refactor code you aren't otherwise working in. Don't refactor when a
rewrite is the honest answer.

## From smell to refactoring

| What you see | What to do |
|---|---|
| A name that doesn't say what it is | Rename Variable, Change Function Declaration |
| The same code in two places | Extract Function, Pull Up Method |
| A long function | Extract Function, Replace Temp with Query, Decompose Conditional |
| A long parameter list | Introduce Parameter Object, Preserve Whole Object |
| The same few values always passed together | Extract Class, Introduce Parameter Object |
| A primitive standing in for a concept | Replace Primitive with Object |
| The same `switch` in several places | Replace Conditional with Polymorphism |
| A loop doing several jobs | Split Loop, Replace Loop with Pipeline |
| A function more interested in another module's data | Move Function |
| One change means edits in many places | Move Function, Move Field, Combine Functions into Class |
| One module changed for many different reasons | Split Phase, Extract Class |
| A class that does too much | Extract Class |
| A class that does almost nothing | Inline Class, Inline Function |
| A chain of calls through other objects | Hide Delegate |
| A class that only forwards calls | Remove Middle Man |
| Generality nobody uses | Collapse Hierarchy, Inline Function, Remove Dead Code |
| A variable assigned for several purposes | Split Variable |
| Data changed from all over | Encapsulate Variable, Separate Query from Modifier |
| A comment explaining what a block does | Extract Function, named for what the comment said |
| Nested conditionals hiding the normal path | Replace Nested Conditional with Guard Clauses |

## Commits and PRs

- One refactoring per commit. The message names it: `refactor: extract
  calculateShipping from checkout`.
- Never put a refactoring and a behaviour change in the same commit.
- A small refactor that the task needs goes in the same PR, in its own commits.
- A large one gets its own PR. A reviewer should be able to check "nothing
  changed" without also reviewing a feature.

## Changing a public interface

Other code depends on it, so don't break it in one step.

1. Add the new form alongside the old.
2. Have the old form call the new one.
3. Move callers over, a few at a time, tests green throughout.
4. Remove the old form when nothing uses it.

If callers live outside this repo, stop and ask before removing anything.

## Stop when

- The tests are red and a smaller step doesn't fix it.
- You find a bug. Note it, finish or undo the refactor, then fix the bug
  test-first in its own commit.
- The refactor is growing past what the task needs. Finish the current step,
  commit, and raise the rest as its own piece of work.
- You're tempted to change a test to make it pass. That means behaviour changed.

## Never

- Refactor on red.
- Refactor code that has no tests.
- Change behaviour "while you're in there".
- Take one big step because the small ones feel slow.
- Edit a test and the code it covers in the same step.
