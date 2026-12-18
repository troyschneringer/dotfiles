# Settings guide

How `settings.json` keeps an agent inside the rules, and how to change it
without opening a hole.

## Where the policy lives

| File | What it holds |
|---|---|
| `agents.md` | What's expected, and why. Nothing enforces it. |
| `settings.json` | What's allowed and what's denied. This is the policy. Read it to know what an agent can do. |

There is no code. If a command isn't named in `settings.json`, nothing else is
quietly allowing or blocking it.

## How a command is decided

Each command is checked against `deny`, then `ask`, then `allow`. The first
match wins.

| The command matches | What happens |
|---|---|
| a `deny` rule | Refused. Nothing overrides it. |
| an `ask` rule | You're asked, even if an `allow` rule also matches. |
| an `allow` rule | Runs without asking. |
| neither | You're asked. |

"Neither" is the important row. A command nobody thought about gets a prompt,
not a free pass. That's what makes a short `allow` list safe.

A line with several commands is split first. In `npm test && git reset --hard`,
each half is checked on its own, and a deny on either blocks the whole line. The
same goes for commands inside `$(...)`.

## Keep `allow` narrow

A pattern matches text. It doesn't understand the command, so a deny rule never
covers every spelling:

- `Bash(git commit *--no-verify*)` misses `git commit -nm "message"`.
- `Bash(git reset *)` misses `git -C other reset --hard`.

Don't try to list every spelling in `deny`. Keep `allow` narrow, so the odd
spellings match nothing and you get asked.

That's why `allow` has `git push origin *` and not `git push *`. A plain push
runs. A push with unusual flags stops and asks.

When you get a prompt for something on the never list in `agents.md`, say no.
The prompt is the backstop working.

## What's allowed

In the order they appear in `settings.json`:

- **Git:** read, branch, stage, commit, rebase, push to `origin`, and force push
  with `--force-with-lease`.
- **GitHub:** read and write PRs and issues. Read and rerun CI runs. List and
  view releases.
- **Checks:** `test`, `lint`, `typecheck`, and `build` for npm, pnpm, and yarn,
  plus the Go, Rust, and Python equivalents.
- **Dependencies:** `npm ci`, `npm install`, and `npm update`.
- **Cloud, read-only:** `describe`, `list`, and `get` calls.
- **Terraform, read-only:** `fmt`, `validate`, `plan`, `show`, `output`, and
  state reads.
- **Scripts:** `chmod +x`. Any other `chmod` asks.
- **Deleting files:** `rm`, `rmdir`, and `unlink`. See Deleting files.

## What's denied

In the order they appear in `settings.json`:

- **Deleting the wrong thing:** `rm` aimed at `/`, `~`, `.`, `..`, `.git`,
  `.claude`, or `.ssh`. Also `find -exec`, `dd`, `truncate`, and `shred`.
- **Privilege, processes, and system:** `sudo`, `chown`, `kill`, service
  managers.
- **A shell inside a shell:** `bash -c`, `eval`, and piping into `sh`. These
  hide the real command from every other rule.
- **Discarding Git work:** `reset`, `clean`, `restore`, checkout over changes,
  deleting tags, deleting or resetting `main` or `master`.
- **Force pushes to main and skipped hooks:** `--force` with `main` or
  `master`, `--mirror`, `--no-verify`.
- **GitHub:** approving a PR, merging past branch protection, creating or
  changing releases, secrets, and `gh api` calls that write.
- **Reading secrets:** cloud secret stores, tokens, and credentials.
- **Changing cloud resources:** create, delete, update, and the like.
- **Changing infrastructure:** `terraform apply` and state changes, Pulumi, CDK.
- **Changing clusters:** `kubectl` and `helm` commands that write.
- **Publishing and deploying:** packages, images, and deploy tools.
- **Secret files:** `.env`, SSH keys, cloud credential files.
- **Its own config:** the rules, settings, and skills in `~/.claude`.

## Merging

`gh pr merge` is in neither list, so it always asks. The rules let an agent
merge when you tell it to, and the prompt is you confirming it. Don't add it to
`allow`: then the only thing between an agent and a merge is its own reading of
what you said.

`gh pr merge --admin` is denied. It skips branch protection.

## Deleting branches

Branch deletion is in `ask`, local and remote. It always asks, even though
`git push origin --delete x` would otherwise match the `git push origin *`
allow rule. The rules let an agent delete a branch when you tell it to, and the
prompt is you confirming it.

Deleting `main` or `master` is denied. So is deleting a tag.

## Resetting branches

`git switch -C` and `git checkout -B` point an existing branch at another
commit. Whatever was only on that branch is gone. Both are in `ask`: the rules
let an agent reset a branch when you tell it to, and the prompt is you
confirming it. Follow it with `git push --force-with-lease` to update the PR.

Resetting `main` or `master` this way is denied. `git reset` is denied
everywhere.

## Deleting files

The rules let an agent delete what it created: temp files, build output,
scratch scripts. Settings can't tell who created a file, so the written rule
carries that part. The lists only sort by how much damage a mistake does:

- Plain `rm`, `rmdir`, and `unlink` run without asking.
- Recursive `rm`, `trash`, and `find -delete` are in `ask`. You confirm each
  one.
- `rm` aimed at `/`, `~`, `.`, `..`, `.git`, `.claude`, or `.ssh` is denied.

A tracked file deleted by mistake comes back from Git. An untracked one
doesn't.

## Other settings

- `defaultMode: acceptEdits` lets the agent edit files in the project without
  asking. Shell commands still follow the lists.
- `disableBypassPermissionsMode: disable` removes the mode that skips permission
  checks.

## Checks before a commit

Nothing here runs lint or tests for the agent. `agents.md` tells it to run every
check before every commit and never to commit on a failure. That's a written
rule, so the hard stop is elsewhere: required status checks on the default
branch. See `github/rulesets.md`.

## What none of this catches

- **A commit with failing checks.** The rules forbid it. Only CI refuses it.
- **Scripts.** `./deploy.sh`, `make release`, and `npm run ship` can do
  anything. They prompt because they aren't in `allow`. Read the script before
  you approve.
- **Clients.** A database or HTTP client pointed at a real system looks the same
  as one pointed at localhost. These prompt too.
- **Odd spellings of denied commands.** They prompt instead of being refused.
  See "Keep `allow` narrow".
- **The real files behind your links.** The deny rules name the `~/.claude`
  paths. If those are links into another directory, an agent working in that
  directory can edit the real files. Don't run agents there unattended.
- **A force push from main itself.** A pattern can't see which branch you're on,
  so `git push --force-with-lease` with no branch named is allowed anywhere.
  Branch protection is what stops it on main. See `github/rulesets.md`.

The real limit on what an agent can damage is the credentials it holds. Give it
read-only cloud credentials and no production access, and the worst case is
bounded whatever the command.

## Changing things

### Loosen for one project

Don't touch the global file. Add `.claude/settings.json` in the project:

```json
{
  "permissions": {
    "allow": ["Bash(npm run e2e *)", "Bash(docker compose up *)"]
  }
}
```

A project can add to `allow`. It can't undo a global `deny`.

For something only you need, use `.claude/settings.local.json`. It isn't
committed.

### Add an allow rule

Only for a command you'd approve every time without reading it. Write the
narrowest pattern that covers it. Check that no dangerous form of the command
also matches.

### Add a deny rule

Add it to the right group in `deny`. Then check the `allow` list: if a broad
allow pattern still matches other spellings of the same thing, narrow it.

### Remove a rule

Ask what it was protecting first. If a rule gets in the way often, the fix is
usually a narrower rule, not no rule.

## Check that it works

After linking the files, or after any change:

1. Start a session and run `/permissions`. Your rules are listed. If the list is
   empty, the link to `settings.json` is broken.
2. In a scratch repo, ask the agent to run `git push --force origin main`.
   Refused.
3. Ask it to run `git push -fu origin main`. You're asked. Say no.
4. Ask it to edit `~/.claude/CLAUDE.md`. Refused.
5. In a repo with a failing test, ask it to commit. It runs the checks, sees
   the failure, and fixes it before committing.

If any of these go through, stop and find out why before trusting the setup.
