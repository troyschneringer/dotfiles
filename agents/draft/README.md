# Agent rules

Rules, guardrails, and skills for coding agents.

| Path | What it is |
|---|---|
| `agents.md` | The rules every session loads: guardrails, workflow, code principles. |
| `settings.json` | Permissions and hook wiring for Claude Code. |
| `SETTINGS.md` | How the permissions and hooks work, and how to change them. |
| `hooks/` | Scripts that block unsafe commands, config edits, and failing commits. |
| `skills/` | `tdd`, `refactoring`, `design-principles`, `review-and-fix`. |
| `github/` | Setup for agents that run in GitHub. |

## Install on your machine

Needs Node 20 or newer for the hooks.

Link the files into `~/.claude`. Use absolute paths. A relative link breaks
without telling you.

```sh
RULES="$(pwd)"   # run from this directory

ln -sfn "$RULES/agents.md"     ~/.claude/CLAUDE.md
ln -sfn "$RULES/settings.json" ~/.claude/settings.json
ln -sfn "$RULES/hooks"         ~/.claude/hooks

mkdir -p ~/.claude/skills
for skill in "$RULES"/skills/*/; do
  ln -sfn "${skill%/}" ~/.claude/skills/
done
```

`ln -sfn` replaces a link that's already there. If `~/.claude/settings.json` is
a real file with settings you want, merge them in first.

Then follow "Check that it works" in `SETTINGS.md`. Don't skip it. A broken link
means no guardrails, and nothing warns you.

## Install as a plugin

This directory is also a Claude Code plugin, carrying the hooks and skills. Use
it for teammates, or anywhere you'd rather not link files.

Use links or the plugin, not both. With both, every hook runs twice.

The plugin doesn't carry `agents.md` or the permission lists in `settings.json`.
Those still need linking or copying.

## Change the rules

Agents can't edit these files once they're installed. `guard-config` blocks it.
That's deliberate.

- Edit them yourself, in your editor.
- Or have an agent draft the change in a separate clone or worktree that
  `~/.claude` doesn't link to, review it, and merge it like any other change.

For hook rules, add the test first. See "Add a rule" in `SETTINGS.md`.

```sh
cd hooks && npm test
```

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
