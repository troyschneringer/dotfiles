// Works out whether a command commits, and which checks must pass first.

import { resolve } from 'node:path';
import { findCommands, unwrap } from './shell.mjs';

const CHECKS = ['lint', 'typecheck', 'build', 'test'];
const LOCKFILES = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
];

// Returns the directory a `git commit` in this command runs in, or null when
// the command doesn't commit.
export function commitDirectory(command, cwd) {
  for (const argv of findCommands(command)) {
    const [name, ...args] = unwrap(argv);
    if (name !== 'git') continue;
    const { directory, rest } = gitTarget(args, cwd);
    if (rest[0] === 'commit' && !rest.includes('--dry-run')) return directory;
  }
  return null;
}

function gitTarget(args, cwd) {
  let directory = cwd;
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) {
    if (args[i] === '-C') directory = resolve(directory, args[i + 1] ?? '.');
    i += ['-C', '-c', '--git-dir', '--work-tree', '--namespace'].includes(args[i]) ? 2 : 1;
  }
  return { directory, rest: args.slice(i) };
}

export function packageManager(files) {
  const match = LOCKFILES.find(([lockfile]) => files.includes(lockfile));
  return match ? match[1] : 'npm';
}

export function plannedChecks(scripts = {}) {
  return CHECKS.filter((name) => scripts[name] && !isPlaceholder(scripts[name]));
}

function isPlaceholder(script) {
  return script.includes('no test specified');
}
