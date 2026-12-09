---
name: refactor-slice
description: Assess one small slice of a repository (a folder or a feature) and refactor it safely, ending in one draft PR. Use when asked to "refactor slice", clean up or pay down debt in a folder or feature, audit a slice's code quality, or run `/refactor-slice [assess] [path]`. Writes the missing tests first, then makes behavior-preserving refactors one at a time, and reports before-and-after measures.
---

# Refactor a slice

One run takes one slice of one repository and ends in one draft PR. The PR
holds tests that pin down what the slice does today, then refactors that
change its structure and nothing else.

This skill decides what to work on and when to stop. The `tdd` skill covers how
to write the tests. The `refactoring` skill covers how to make each change. Load
both.

## How it's called

- `/refactor-slice src/features/billing`: assess that slice, then refactor it.
- `/refactor-slice`: suggest slices, ask which one, then do the above.
- `/refactor-slice assess <path>`: assess and report only. No branch, no
  commits, no PR.

One repository per run. To cover two repositories, run it twice.

## Before you start

1. The tree is clean and you're on a new branch from an up-to-date main.
2. Read the repository's own rules: `AGENTS.md`, `CLAUDE.md`, `.agents/rules/`,
   `.claude/rules/`, `CONTRIBUTING.md`, and the lint and format configs. These
   are the standards the slice is judged against. Your preferences aren't.
3. Find every check the repository has: lint, typecheck, build, test. Read
   their scripts before you run them.
4. Run them all. If anything is red, stop and say so. Don't refactor on red and
   don't fix it as part of this run.

## Pick the slice

A slice is small enough to read in full: about 15 source files or 1,500 lines.
If the path you were given is bigger, pick the part of it that most needs the
work and say what you left out.

With no path, suggest three candidates and ask. Rank by:

- **Churn.** Files changed most often in the last six months
  (`git log --since="6 months ago" --name-only`). Code nobody touches gains
  little from being cleaner.
- **Thin tests.** Source files with no test beside them, or low coverage if
  the repository reports it.
- **Size.** Unusually long files and functions.

Skip generated code, vendored code, migrations that have already run, and
anything with an open PR against it.

## Assess

Read every file in the slice and every test that covers it. Look for:

| Category | What counts |
|---|---|
| Tests | Behavior with no test. Tests that can't fail. Tests that pin internals instead of behavior. |
| Standards | Code that breaks a rule the repository wrote down. Cite the rule. |
| Conventions | Code that does something differently from how the rest of the project does it. Cite the example it should match. |
| Design | Duplication, a module with several reasons to change, hard-wired dependencies, long functions. Use the `design-principles` skill and the smell table in `refactoring`. |
| Hard for an agent | See below. |

Code is hard for an agent to maintain when an agent reading only part of it
will get it wrong:

- A file too long to hold in view at once, over roughly 400 lines.
- A name that says one thing while the code does another.
- Behavior reached through strings, reflection, or globals, so a search for
  the name doesn't find the callers.
- Types that carry no information: `any`, untyped maps, loose casts.
- Near-copies that must be changed together, with nothing saying so.
- Code that contradicts the repository's own rules files, so the docs mislead.
- Dead code that looks live.

Write each finding down:

| Field | What it holds |
|---|---|
| File and line | Where it is |
| Category | From the table above |
| What's wrong | One sentence |
| Evidence | The rule it breaks, the code it duplicates, or the change it makes hard |
| Refactoring | The named refactoring that fixes it, or "add tests" |
| Size | Small, medium, or large |

Drop any finding with no evidence. "It could be nicer" isn't a finding.

Order the list by what it buys against what it risks. Small, well-evidenced
findings in often-changed code go first.

A bug isn't a refactoring finding. List it separately and don't fix it here.

## Measure before

Record these for the slice, using only tools the repository already has. Don't
install anything. Leave out what you can't measure. Never estimate.

- Source files and lines.
- Tests that cover the slice.
- Coverage of the slice's files, if the repository reports coverage.
- Lint warnings in the slice.
- Longest file and longest function, in lines.
- Findings, by category.

If the run was `assess`, print the findings and the measures, and stop.

## Pin down behavior

Before changing any code, cover what the planned refactors will touch.

1. Write characterization tests for what the code does today, including
   behavior that looks wrong. Test through the public interface, in the
   repository's own test style.
2. Prove each new test can fail. Break the code it covers by hand, watch the
   test go red, and put the code back by hand.
3. Run every check. All green.
4. Commit the tests on their own, with no change to the code under test.
5. Push and open the draft PR now.

If the code can't be tested as written, make the smallest safe change that lets
a test in, commit it alone, and say so in the PR.

Only cover code you're about to refactor. Covering the whole slice isn't the
goal.

## Refactor

Take findings from the top of the list, one at a time.

1. Name the refactoring.
2. Make it in the smallest steps that work.
3. Run every check.
4. Green: commit. One refactoring, one commit.
5. Red: the refactor is wrong, not the test. Undo the step and take a smaller
   one. Never edit a test to get to green.

The one test edit allowed in a refactor commit is the one a rename or a move
forces: an import path or an identifier. Assertions don't change. If one has
to, behavior changed, so stop.

## Stop when

- The findings you planned are done.
- The PR reaches about 400 changed lines outside tests, or ten refactor
  commits. Reviewers stop checking "nothing changed" past that. Defer the rest.
- A finding needs a change outside the slice or to a public interface. Defer it.
- A step stays red after you've tried a smaller one.
- You find a bug. Note it, finish or undo the current step, and carry on with
  findings that don't touch it.

## Finish

1. Run every check one last time.
2. List the refactor commits that touch a test file. Each one must be a forced
   rename or move. Say which in the report.
3. Measure again, the same way as before.
4. Push. Put the report below in the PR description. Add the `refactor-slice`
   label if the repository has one.
5. Say the work is complete and stop. Leave the PR a draft.

### The report

Keep the heading exactly as written. It's how these PRs are found later.

```markdown
## Refactor slice: src/features/billing

### Measures

| | Before | After |
|---|---|---|
| Source files / lines | 12 / 1,480 | 15 / 1,310 |
| Tests covering the slice | 9 | 31 |
| Coverage of the slice | 41% | 78% |
| Lint warnings | 6 | 0 |
| Longest file / function | 512 / 140 | 240 / 38 |
| Findings | 14 | 5 |

### Tests added
- `invoiceTotals`: 12 cases pinning rounding and empty-invoice behavior.
  (abc1234)

### Refactored
- `invoice.ts:88` Extracted `applyDiscount` from `buildInvoice`. (def5678)
- `invoice.ts`, `receipt.ts` Removed the duplicated tax lookup. (9abc012)

### Deferred
- `BillingService` has three reasons to change. Large: needs its own PR.
- `formatCurrency` duplicates `utils/money.ts`, which is outside the slice.

### Suspected bugs, not fixed
- `invoice.ts:140` A 100% discount yields a total of -0. Pinned by a test as
  it behaves today.

### Refactor commits touching tests
- 9abc012: import path only, after moving `taxLookup`.

### Checks
lint, build, test: passing
```

Leave out sections that are empty.

## Seeing whether it's worth it

Every PR carries the same heading and table, so the history is the record:

```sh
gh pr list --state all --search '"Refactor slice:" in:body'
```

From that list you can read how many merged, how many needed changes from a
person, how long review took, and what the measures moved by. Compare it with
what the runs cost.

## Never

- Refactor code that the tests in this PR or before it don't cover.
- Change behavior, including fixing a bug you found.
- Change a test's assertions in a refactor commit.
- Weaken a lint rule, a type, or a test to get to green.
- Install a tool or change the repository's configuration to take a measure.
- Take a second slice in the same PR.
- Mark the PR ready or merge it.
