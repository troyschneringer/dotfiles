#!/bin/sh
# Link the rules, settings, and skills in this directory into an agent's
# config directory. Safe to run again after a change.
#
#   setup.sh claude
#   setup.sh copilot
#   setup.sh claude copilot

set -eu

RULES="$(cd "$(dirname "$0")" && pwd -P)"

usage() {
  echo "usage: $(basename "$0") claude|copilot ..." >&2
  exit 2
}

# link SOURCE DEST: point DEST at SOURCE. Replaces a link. Refuses to replace a
# real file or directory, so nothing you wrote gets lost.
link() {
  if [ ! -e "$1" ]; then
    echo "error: $1 is missing" >&2
    exit 1
  fi
  if [ -e "$2" ] && [ ! -L "$2" ]; then
    echo "error: $2 is a real file, not a link. Move it or merge it, then run this again." >&2
    exit 1
  fi
  ln -sfn "$1" "$2"
  echo "  $2 -> $1"
}

link_skills() {
  mkdir -p "$1"
  for skill in "$RULES"/skills/*/; do
    skill="${skill%/}"
    link "$skill" "$1/$(basename "$skill")"
  done
  warn_dead_links "$1"
}

# A skill deleted from this directory leaves its link behind.
warn_dead_links() {
  for entry in "$1"/*; do
    if [ -L "$entry" ] && [ ! -e "$entry" ]; then
      echo "  warning: $entry points at nothing. Delete it." >&2
    fi
  done
}

setup_claude() {
  echo "Claude Code:"
  mkdir -p "$HOME/.claude"
  link "$RULES/agents.md" "$HOME/.claude/CLAUDE.md"
  link "$RULES/settings.json" "$HOME/.claude/settings.json"
  link_skills "$HOME/.claude/skills"
}

setup_copilot() {
  echo "Copilot CLI:"
  mkdir -p "$HOME/.copilot"
  link "$RULES/agents.md" "$HOME/.copilot/copilot-instructions.md"
  link_skills "$HOME/.copilot/skills"
}

[ $# -gt 0 ] || usage

for target in "$@"; do
  case "$target" in
    claude | copilot) ;;
    *) echo "error: unknown target: $target" >&2; usage ;;
  esac
done

for target in "$@"; do
  "setup_$target"
done
