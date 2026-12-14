---
name: tdd
description: Test-driven development. Use for any change in behavior - a new feature, a bug fix, or a change to how existing code behaves - and before touching code that has no tests. Covers red-green-refactor, writing missing tests first, and committing in small steps. Not for Terraform.
---

# Test-driven development

No production code without a failing test that asks for it.

Terraform is the exception. Don't write tests for it. Check it with
`terraform fmt`, `validate`, and `plan`.

## The loop

1. **Red.** Write one small test for the next piece of behavior. Run it. Watch
   it fail.
2. **Green.** Write the least code that makes it pass. Run everything.
3. **Refactor.** Clean up the code and the test while everything stays green.
4. **Commit.** Then go again.

One loop is minutes, not hours. If you've been red for a long time, the step was
too big. Back up and pick a smaller one.

## Red

- Write ONE failing test at a time.
- Test behavior through the public interface. Don't test private functions or
  how the code is arranged inside.
- Name the test for what the code should do: `rejects an expired token`, not
  `test token 2`.
- Run it and read the failure. It must fail because the behavior is missing. A
  typo, a bad import, or a broken setup is the wrong reason. Fix the test until
  the failure is the one you meant.
- A test that passes the first time proves nothing. Either the behavior already
  exists or the test can't fail. Find out which.

## Green

- Write the simplest code that passes. Hard-coding the answer is fine if no test
  asks for more yet. The next test will.
- Don't add behavior that no test asks for.
- Run the whole suite, not only the new test.

## Refactor

- Only when green.
- Remove duplication, fix names, split what got too long. Clean the tests too.
- Change structure, not behavior. If a test needs to change, you changed
  behavior.
- Run the tests after every change. For anything beyond a quick tidy, use the
  `refactoring` skill.

## Code without tests

Before you change it:

1. Write tests that pin down what it does today, including behavior that looks
   wrong. These are characterization tests.
2. Run them. They pass against the code as it is.
3. Commit them on their own, before any other change.
4. If the code can't be tested as written, make the smallest safe change that
   lets you get a test in, and nothing more.
5. Now start the loop.

Found a bug while pinning behavior? Don't fix it in passing. Pin what it does
today, then fix it in its own loop with its own failing test.

## Bug fixes

1. Write a test that reproduces the bug. Watch it fail.
2. Fix the bug. Watch it pass.
3. Commit the test and the fix together.

No reproducing test, no fix. If you can't make it fail, you don't understand the
bug yet.

## Commits

- Commit at every green. Many small commits, not one large one.
- Each commit passes lint, build, and test. No exceptions.
- Keep refactoring commits separate from behavior commits.
- The message says what behavior changed, not which files.

## Tests worth having

- One reason to fail per test.
- Fast, and independent of each other and of the order they run in.
- No network, clock, or randomness unless you control it.
- Fake only what you don't own or can't run: the network, the clock, a paid
  API. Don't mock the thing you're testing.
- Cover the edges: empty, one, many, the boundary, and the failure path.

## Never

- Write the code first and the tests after.
- Delete, skip, or weaken a test to get to green.
- Assert on something that can't be wrong, or assert nothing.
- Change a test and the code it covers in the same step during a refactor.
- Commit on red.
