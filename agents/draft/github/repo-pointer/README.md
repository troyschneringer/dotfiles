# Repository pointer

Small files a repository adds to pick up the shared rules. They point at the
rules repository. Nothing is copied.

Replace `OWNER/agent-rules` with the real repository in each file.

## Claude Code

Copy `claude-settings.json` to `.claude/settings.json` in the repository. If the
file already exists, merge the two keys in.

Anyone who opens the repository in Claude Code and trusts the folder is pointed
at the plugin. Each person installs it once:

```sh
claude plugin install agent-rules@agent-rules --scope project
```

This needs `.claude-plugin/marketplace.json` at the root of the rules
repository, listing the plugin. Add it when the repository is created.

The plugin brings the skills. It doesn't bring `agents.md` or the permission
lists in `settings.json`. Each
person links that into `~/.claude` themselves, or the repository keeps a short
`AGENTS.md` of its own.

## Copilot: UNTESTED

This file is a best guess from GitHub's documentation. Nobody has run it. Test
in one repository first.

- Copy `copilot-setup-steps.yml` to `.github/workflows/copilot-setup-steps.yml`.
  Before the agent starts, it fetches the rules repository and puts the skills
  where Copilot looks for personal skills.

It must be on the default branch to take effect.

What to test:

1. Assign Copilot an issue that needs a behaviour change. Does it write the test
   first? Does the session log show it loading the `tdd` skill?
2. Does the fetch step work? A private rules repository needs a token that the
   default one doesn't have.

If the skills don't load, Copilot still gets the rules from the organisation
instructions, and the rulesets still hold. Remove the file if it doesn't work,
so nobody assumes it does.
