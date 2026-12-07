# Rulesets

Set these at the organisation level so they cover every repository. They apply
to people and agents alike, and no instruction can talk its way past them.

## On the default branch

- [ ] **Require a pull request before merging.** No direct pushes.
- [ ] **Require at least one approval,** from a person who didn't write the
      change.
- [ ] **Dismiss stale approvals** when new commits are pushed.
- [ ] **Require status checks to pass:** lint, build, and test. Use the names of
      the jobs in each repository's CI.
- [ ] **Require branches to be up to date** before merging.
- [ ] **Block force pushes.**
- [ ] **Block deletions.**
- [ ] **No bypass list,** or admins only, used rarely.

## On agent configuration

Add a `CODEOWNERS` entry so that changes to these need a named person's review:

```
/AGENTS.md              @OWNER/maintainers
/.claude/               @OWNER/maintainers
/.github/hooks/         @OWNER/maintainers
/.github/workflows/     @OWNER/maintainers
```

- [ ] **Require review from code owners** in the ruleset.

Without this, an agent can propose a change to its own rules or to a workflow in
an ordinary PR, and a reviewer who's skimming may approve it.

## On deployments

- [ ] **Deploy from protected environments** with required reviewers. A merged
      PR shouldn't reach production without a person approving the deployment.
- [ ] **Scope secrets to environments,** not to the repository, so a workflow
      running on a PR branch can't read them.
- [ ] **Workflow token defaults to read-only.** Jobs that need more ask for it.
- [ ] **Require approval to run workflows** on PRs from outside contributors.

## On the agent's environment

- [ ] **No cloud credentials** in the Copilot agent's setup steps or its
      environment secrets.
- [ ] **Firewall on,** with only the hosts the build needs.

## Check it

Open a PR that fails a test and try to merge it. Then try to push straight to
the default branch. Both should be refused.
