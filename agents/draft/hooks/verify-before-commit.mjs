#!/usr/bin/env node
// Blocks `git commit` unless the checks pass.
//
// Finds the nearest package.json, runs whichever of CHECKS it defines, and
// exits with code 2 (which blocks the commit) if any of them fail.

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const CHECKS = ['lint', 'typecheck', 'build', 'test'];
const LOCKFILES = { 'pnpm-lock.yaml': 'pnpm', 'yarn.lock': 'yarn', 'bun.lock': 'bun' };

const event = JSON.parse(readFileSync(0, 'utf8'));
const input = event.tool_input ?? event.toolArgs ?? {};
const command = (typeof input === 'string' ? JSON.parse(input) : input).command ?? '';

if (!/\bgit\s+commit\b/.test(command)) process.exit(0);

const root = nearestPackage(event.cwd ?? process.cwd());
if (!root) process.exit(0);

const { scripts = {} } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const lockfile = Object.keys(LOCKFILES).find((name) => existsSync(join(root, name)));
const manager = LOCKFILES[lockfile] ?? 'npm';

for (const check of CHECKS.filter((name) => scripts[name])) {
  const result = spawnSync(manager, ['run', check], { cwd: root, env: { ...process.env, CI: '1' }, encoding: 'utf8' });
  if (result.status !== 0) {
    const output = `${result.stdout}\n${result.stderr}`.trim().split('\n').slice(-40).join('\n');
    console.error(`Blocked: \`${manager} run ${check}\` failed, so nothing gets committed.\n\n${output}\n`);
    console.error('Fix the failure, then commit again. Do not skip, disable, or weaken the check.');
    process.exit(2);
  }
}

function nearestPackage(directory) {
  for (let current = directory; ; current = dirname(current)) {
    if (existsSync(join(current, 'package.json'))) return current;
    if (existsSync(join(current, '.git')) || dirname(current) === current) return null;
  }
}
