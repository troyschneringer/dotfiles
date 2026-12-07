# Agents in GitHub

Nothing in `~/.claude` reaches an agent running in GitHub. There, the rules come
from the organisation's settings, and the hard limits come from GitHub itself.

| Part | Where it comes from | File |
|---|---|---|
| Rules | Organisation custom instructions for Copilot | `org-instructions.md` |
| Hard limits | Organisation rulesets | `rulesets.md` |
| Skills and hooks | Two small files in each repository | `repo-pointer/` |

Do them in that order. The first two need an organisation admin and cover every
repository at once. The third is per repository.

## What an admin does

1. Paste `org-instructions.md` into the organisation's Copilot custom
   instructions.
2. Turn on the rules in `rulesets.md`.
3. Check that the Copilot agent's environment has no cloud credentials and no
   deploy secrets. An agent can't change what it can't reach.

## What a repository adds

See `repo-pointer/README.md`. The Claude Code file is documented behaviour. The
Copilot files are UNTESTED. Try them in one repository before using them
anywhere else.

## What matters most

Rulesets and credentials. Instructions and hooks tell an agent what to do, and a
ruleset decides what can happen. If you only do one thing, do `rulesets.md`.
