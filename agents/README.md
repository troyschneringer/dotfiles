# Agent rules

Rules, guardrails, and skills for coding agents.

| Path | What it is |
|---|---|
| `agents.md` | The rules every session loads: guardrails, workflow, code principles. |
| `settings.json` | What an agent is allowed and denied in Claude Code. |
| `SETTINGS.md` | How the permissions work, and how to change them. |
| `setup.sh` | Links all of this into Claude Code or Copilot CLI. |
| `skills/` | `tdd`, `refactoring`, `design-principles`, `review-and-fix`. |
| `github/` | Setup for agents that run in GitHub. |

## Install on your machine

Run `setup.sh` with the agents you use:

```sh
./setup.sh claude
./setup.sh copilot
./setup.sh claude copilot
```

It links the files in this directory into the agent's config directory. Run it
again whenever a skill is added or the directory moves. It replaces its own
links. It won't replace a real file: it stops and tells you which one.

The links point at the copy the script lives in. Run it from the checkout you
want live, not from a worktree or a scratch clone.

Edits to a file that's already linked need nothing. The link points at the
file, so the change is live.

| Target | What gets linked |
|---|---|
| `claude` | `agents.md` to `~/.claude/CLAUDE.md`, `settings.json` to `~/.claude/settings.json`, each skill into `~/.claude/skills/`. |
| `copilot` | `agents.md` to `~/.copilot/copilot-instructions.md`, each skill into `~/.copilot/skills/`. |

Skills you already have in those directories stay where they are.

### Claude Code

If `~/.claude/settings.json` is a real file with settings you want, merge them
into `settings.json` here first, then move the old file away.

Then follow "Check that it works" in `SETTINGS.md`. Don't skip it. A broken link
means no guardrails, and nothing warns you.

### Copilot CLI

There is nothing to link for `settings.json`. Copilot CLI has no file of allow
and deny rules that you write yourself. It asks before it runs a command, and
remembers what you approve per repository. So in Copilot the written rules are
the only guardrail. Read each prompt before you approve it, and don't start it
with `--allow-all` or `--yolo`.

To check it: start `copilot`, run `/skills`, and look for the four skills.
Then ask it what its rules say about merging a PR. If it can't answer from
`agents.md`, the link is broken.

## Install as a plugin

This directory is also a Claude Code plugin, carrying the skills. Use it for
teammates, or anywhere you'd rather not link files.

The plugin doesn't carry `agents.md` or the permission lists in `settings.json`.
Those still need linking or copying.

## Change the rules

Edit `settings.json` to change what's allowed or denied. `SETTINGS.md` explains
how to do that safely.

Agents are denied edits to the installed copies in `~/.claude`. If those are
links into this directory, an agent working here can still edit the real files,
so review every change to this directory like any other code.

## Agents in GitHub

See `github/README.md`.

## Use this as the base for a shared repo

The directory is self-contained. Nothing in it refers to a person or a machine.

1. Create the new repository.
2. Copy this directory in as the repository root. To keep its history, split it
   out first with `git subtree split --prefix=<path to this directory>` and push
   the result.
3. Replace `OWNER/agent-rules` in `github/` with the real repository name.
4. Run `setup.sh` from a clone of the new repository, so there's one source.
