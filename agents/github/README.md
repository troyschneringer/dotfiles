# Agents in GitHub

Nothing in `~/.claude` reaches an agent running in GitHub. There, the rules come
from the organization's settings, and the hard limits come from GitHub itself.

| Part | Where it comes from | File |
|---|---|---|
| Rules | Organization custom instructions for Copilot | `../agents.md` |
| Hard limits | Organization rulesets | `rulesets.md` |
| Skills | Two small files in each repository | `repo-pointer/` |

Do them in that order. The first two need an organization admin and cover every
repository at once. The third is per repository.

## What an admin does

1. Paste the whole of `../agents.md` into the organization's Copilot custom
   instructions. There's no separate version for Copilot. Paste it again when
   it changes.
2. Turn on the rules in `rulesets.md`.
3. Check that the Copilot agent's environment has no cloud credentials and no
   deploy secrets. An agent can't change what it can't reach.

## What a repository adds

See `repo-pointer/README.md`. The Claude Code file is documented behavior. The
Copilot file is UNTESTED. Try it in one repository before using it anywhere
else.

## What matters most

Rulesets and credentials. Instructions tell an agent what to do, and a ruleset
decides what can happen. If you only do one thing, do `rulesets.md`.
