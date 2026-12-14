---
name: review-and-fix
description: Review a PR and fix what the review finds. Use once a PR has been marked ready for review, or when asked to review and fix a branch. Do not use on a draft PR unless asked. Runs the full checks, reviews the whole branch diff, fixes findings, and repeats until clean.
---

# Review and fix

"It works" isn't done. Done means the checks pass, the change has been reviewed,
and what the review found has been dealt with.

## When to run

Run this once the PR is marked ready, not before. A draft PR is still being
worked on.

- Work complete, PR still a draft: say the work is complete and stop. Don't
  review it and don't mark it ready yourself.
- Marked ready, by a person or by you because you were told to: start here.
- Asked to review a draft anyway: do it. Leave it a draft when you finish.

## Before the review

1. Commit everything. The tree is clean.
2. Run lint, build, and the full test suite. Any failure, fix it first. Don't
   review red code.
3. Read the task again. List what was asked for and check each item is there.
   Missing work is a finding.

## The loop

Up to THREE rounds.

1. **Review** the whole branch diff against its base. Not only the last commit.
2. **Sort** each finding. See the next section.
3. **Fix** what belongs in this PR. One finding, one commit.
4. **Check.** Lint, build, and test pass.
5. **Go again.** Review the new diff. Fixes can introduce problems.

Stop when a round finds nothing to fix. If round three still has findings, stop
anyway and report them. Don't keep going.

## The reviewer

**Current reviewer:** the agent's built-in code review, run on the branch diff.
In Claude Code, that's the `code-review` skill.

A reviewer is anything that takes the branch diff and returns findings in this
form:

| Field | What it holds |
|---|---|
| File and line | Where the problem is |
| Severity | Defect, structure, or nit |
| What's wrong | One sentence |
| Proof | A failing test, a repro, or the input that breaks it |

To change reviewers, change the line above. The rest of this skill stays the
same.

If no reviewer is available, review the diff yourself in a fresh context, such
as a subagent that sees only the diff and the task. Don't review your own work
from the context that wrote it. Look for:

- **Correctness:** wrong logic, missed edge cases, unhandled errors, races.
- **Tests:** behavior with no test, tests that can't fail, tests of internals.
  Terraform with no test is not a finding.
- **Security:** unchecked input, secrets in code, missing permission checks.
- **Design:** see the `design-principles` skill.
- **Scope:** changes the task didn't ask for.
- **Leftovers:** debug output, commented-out code, TODOs, dead code.

## Sorting findings

### Defects: fix here

Bugs, unhandled errors, missing tests, security holes.

1. Write a test that fails because of the defect.
2. Fix it. The test passes.
3. Commit the test and the fix together.

Use the `tdd` skill.

### Minimal structural changes: fix here

A structural finding is minimal when ALL of these are true:

- It stays inside files this PR already touches.
- It changes no public interface.
- It's a single named refactoring: rename, extract function, inline, move within
  a file, remove a local duplicate.

Fix it as its own refactoring commit, tests green before and after. Use the
`refactoring` skill.

### Anything bigger: new PR

If it fails any of the three tests above, it doesn't go in this PR.

1. Finish this PR first.
2. Create a branch from this one.
3. Do the refactor there, with the `refactoring` skill.
4. Open it as a draft PR. Say what it refactors, why, and which review finding
   asked for it.
5. Link the two PRs to each other.

If you're not sure whether it's minimal, it isn't.

### Not proven

A finding with no proof is a hunch. Try to prove it by writing the failing test.

- It fails: it's a defect. Fix it.
- You can't make it fail: don't change the code. List it in the report as
  unproven.

### You disagree

Don't drop it silently and don't fix it against your judgment. List it in the
report with your reason. A human decides.

## Never

- Mark a finding resolved without a change or a stated reason.
- Fix a finding by weakening a test, loosening a type, or silencing a linter.
- Fold a large refactor into this PR because a reviewer asked for it.
- Run more than three rounds.
- Merge, unless you were told to merge this PR.

## When you're done

1. Run lint, build, and test one last time.
2. Push.
3. Update the PR description with the report below.
4. Stop there. Don't merge unless you were told to.

### The report

```markdown
## Review

Rounds: 2 of 3. Final round clean.

### Fixed
- `src/cart.js:42` Total ignored the discount when the cart was empty.
  Test added. (abc1234)
- `src/cart.js:88` Extracted `applyDiscount`. (def5678)

### Moved to another PR
- Split `CartService` into pricing and persistence: #124

### Not changed
- `src/api.js:12` Reviewer suggested caching the lookup. Unproven: no test
  or measurement shows a problem.

### Checks
lint, build, test: passing
```

Leave out sections that are empty. If round three ended with findings still
open, say so at the top.
