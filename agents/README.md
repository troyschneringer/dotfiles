# Agent rules

Rules, guardrails, and skills for coding agents.

| Path | What it is |
|---|---|
| `agents.md` | The rules every session loads: guardrails, workflow, code principles. |
| `settings.json` | What an agent is allowed and denied in Claude Code. |
| `SETTINGS.md` | How the permissions work, and how to change them. |
| `skills/` | `tdd`, `refactoring`, `design-principles`, `review-and-fix`. |
| `github/` | Setup for agents that run in GitHub. |

## Install on your machine

### Claude Code

Link the files into `~/.claude`. Use absolute paths. A relative link breaks
without telling you.

```sh
RULES="$(pwd)"   # run from this directory

ln -sfn "$RULES/agents.md"     ~/.claude/CLAUDE.md
ln -sfn "$RULES/settings.json" ~/.claude/settings.json

mkdir -p ~/.claude/skills
for skill in "$RULES"/skills/*/; do
  ln -sfn "${skill%/}" ~/.claude/skills/
done
```

`ln -sfn` replaces a link that's already there. If `~/.claude/settings.json` is
a real file with settings you want, merge them in first.

Then follow "Check that it works" in `SETTINGS.md`. Don't skip it. A broken link
means no guardrails, and nothing warns you.

### Copilot CLI

Link the rules and skills into `~/.copilot`. Same rule: absolute paths.

```sh
RULES="$(pwd)"   # run from this directory

ln -sfn "$RULES/agents.md" ~/.copilot/copilot-instructions.md

mkdir -p ~/.copilot/skills
for skill in "$RULES"/skills/*/; do
  ln -sfn "${skill%/}" ~/.copilot/skills/
done
```

Skills you already have in `~/.copilot/skills` stay where they are.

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
4. Point your machine's links at a clone of the new repository, so there's one
   source.
