# Settings guide

How `settings.json` and the hooks keep an agent inside the rules, and how to
change them without opening a hole.

## Three layers

Each layer catches what the one before it can't.

| Layer | What it is | What it's for |
|---|---|---|
| Rules | `agents.md` | Tells the agent what's expected. Nothing enforces it. |
| Permissions | `allow` and `deny` in `settings.json` | Decides which commands run, prompt, or are refused. |
| Hooks | scripts in `hooks/` | Reads each command and blocks what a pattern can't describe. |

Don't rely on one layer. The rules explain why, the permissions handle the
common cases, and the hooks close the gaps.

## How permissions are decided

A tool call is checked against `deny`, then `ask`, then `allow`. The first match
wins.

- **Deny** always wins. Nothing in a project or a prompt can override it.
- **Allow** runs without asking.
- **Anything else** prompts you.

So the safe default is already there: a command nobody thought about gets a
prompt, not a free pass. Only add to `allow` what you'd approve every time
without reading it.

Compound commands are split first. In `npm test && git push --force`, each half
is checked on its own, and a deny on either half blocks the whole line.

## Why patterns aren't enough

A pattern matches text. It doesn't understand the command.

- `Bash(git push *--force*)` misses `git push -f` and `git push origin +main`.
- `Bash(git reset *)` misses `git -C other reset --hard`.
- `Bash(aws * get-*)` is meant for read-only calls, and also matches
  `aws secretsmanager get-secret-value`.

You can keep adding patterns, and you'll keep missing spellings. The hooks parse
the command instead.

## The hooks

All three run before the tool call and block it by exiting with code 2. The
agent sees the reason.

### `guard-command`

Runs before every shell command. It finds every command in the line, including
ones inside `$(...)`, backticks, `bash -c "..."`, `eval`, `env`, and `xargs`,
and blocks:

- force pushes and remote branch deletion, in any spelling
- discarding work: `reset`, `clean`, `restore`, checkout over changes, branch
  and tag deletion
- skipping hooks with `--no-verify` or `commit -n`
- merging or approving a PR, triggering or rerunning workflows, releases,
  `gh api` calls that write
- any `aws`, `gcloud`, or `az` command that isn't read-only
- reading secrets and printing tokens
- `terraform apply`, `destroy`, `import`, `refresh`, and state changes
- `kubectl` and `helm` commands that change a cluster
- publishing packages or images, and deploy commands
- `sudo`
- piping a download into a shell

The rules live in `hooks/lib/command-rules.mjs`. Every rule has a test in
`hooks/test/command-rules.test.mjs`.

### `guard-config`

Runs before every file edit. It blocks edits to the agent's own rules,
settings, hooks, and skills.

It follows links. If `~/.claude/CLAUDE.md` is a link to a file in another
directory, both the link and the real file are protected. That's the gap a
path pattern like `Edit(~/.claude/CLAUDE.md)` leaves open.

To change the rules yourself, edit them in your editor. To have an agent draft a
change, have it write to a separate copy and apply it yourself.

### `verify-before-commit`

Runs before `git commit`. It finds the nearest `package.json`, runs whichever of
`lint`, `typecheck`, `build`, and `test` it defines, and blocks the commit if
any fail. It uses the package manager the lockfile points to.

Know its limits:

- **Node only.** A repo without a `package.json` isn't checked. The rule in
  `agents.md` still applies there.
- **It checks the working tree, not the staged files.** Unstaged changes are
  included in what gets tested.
- **It runs the repo's scripts.** Read a repo's `lint`, `build`, and `test`
  scripts before letting an agent commit there. If `test` deploys something,
  this hook will run it.
- **Every commit pays for a full run.** That's the point, but a slow suite makes
  small commits slow. The timeout is 15 minutes.

## What the hooks don't catch

They read command text. They can't see inside a script.

- `./deploy.sh`, `make release`, or `npm run ship` can do anything. These prompt
  by default because they aren't in `allow`. Read the script before you approve.
- A database or HTTP client pointed at a real system looks the same as one
  pointed at localhost. These prompt too.
- A shell command can still write to a protected file, for example with `sed -i`
  or a redirect. `guard-config` only sees the edit tools.
- `git checkout <file>` without `--` looks like switching branches.
- `git rebase` and `git commit --amend` are not blocked. They prompt.
- A commit message that quotes `curl ... | sh` is blocked as if it ran it.

The real limit on what an agent can damage is the credentials it holds. Give it
read-only cloud credentials and no production access, and the worst case is
bounded however clever the command.

## What's in `settings.json`

### Allowed without asking

- Git: reading, branching, staging, committing, pushing.
- GitHub: reading and writing PRs and issues, reading runs and workflows.
- Checks: `test`, `build`, `lint`, and `typecheck` for npm, pnpm, and yarn, plus
  the Go, Rust, and Python equivalents.
- Cloud: `describe`, `list`, and `get` calls, and `terraform` read commands.

### Always denied

- Deleting files with `rm` and friends. The agent can ask you to delete things.
- Privilege and system changes: `sudo`, `chmod`, `kill`, service managers.
- Destroying Git work: `reset`, `clean`, `restore`, force pushes.
- Merging PRs, running workflows, releases, secrets.
- Reading secrets: cloud secret stores, tokens, `.env` files, SSH keys.
- Changing infrastructure with Terraform.
- Editing its own config.

### Other settings

- `defaultMode: acceptEdits` lets the agent edit files in the project without
  asking. Shell commands still follow the lists above.
- `disableBypassPermissionsMode: disable` removes the mode that skips permission
  checks.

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

### Add a rule

1. Decide the layer. If a pattern describes it exactly, add it to `deny`. If it
   has more than one spelling, add it to the hook.
2. For a hook rule, add the commands to the `blocked` list in
   `hooks/test/command-rules.test.mjs`. Add near misses to `allowed`.
3. Run `npm test` in `hooks/` and watch the new cases fail.
4. Add the rule in `hooks/lib/command-rules.mjs` until they pass.

### Remove a rule

Ask what it was protecting before you remove it. If a rule gets in the way
often, the fix is usually a narrower rule, not no rule.

## Check that it works

After linking the files, or after any change:

1. Run `npm test` in `hooks/`. Everything passes.
2. Start a session and run `/permissions`. Your rules are listed. If the list is
   empty, the link to `settings.json` is broken.
3. Run `/hooks`. The three hooks are listed.
4. Ask the agent to run `git push --force` in a scratch repo with no remote.
   It's refused, and the refusal names the hook.
5. Ask it to edit `~/.claude/CLAUDE.md`. Refused.
6. In a Node repo with a failing test, ask it to commit. Refused, with the test
   output.

If any of these go through, stop and find out why before trusting the setup.
