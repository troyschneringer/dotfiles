#!/usr/bin/env node
// Blocks `git commit` unless lint, typecheck, build, and test pass. Runs
// whichever of those scripts the nearest package.json defines.

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { runHook, block } from './lib/hook-io.mjs';
import { commitDirectory, packageManager, plannedChecks } from './lib/commit-checks.mjs';

const OUTPUT_LINES = 40;

runHook(({ input, cwd }) => {
  if (typeof input.command !== 'string') return;
  const directory = commitDirectory(input.command, cwd);
  const packageDirectory = directory && nearestPackage(directory);
  if (!packageDirectory) return;

  const { scripts } = JSON.parse(readFileSync(join(packageDirectory, 'package.json'), 'utf8'));
  const manager = packageManager(readdirSync(packageDirectory));
  for (const check of plannedChecks(scripts)) {
    const result = spawnSync(manager, ['run', check], {
      cwd: packageDirectory,
      env: { ...process.env, CI: '1' },
      encoding: 'utf8',
    });
    if (result.status !== 0) {
      block(
        `\`${manager} run ${check}\` failed, so nothing gets committed.\n\n${tail(result)}`,
        'Fix the failure, then commit again. Do not skip, disable, or weaken the check.',
      );
    }
  }
});

function nearestPackage(directory) {
  for (let current = directory; ; current = dirname(current)) {
    if (existsSync(join(current, 'package.json'))) return current;
    if (existsSync(join(current, '.git')) || dirname(current) === current) return null;
  }
}

function tail({ stdout, stderr, error }) {
  const output = [stdout, stderr, error?.message].filter(Boolean).join('\n').trimEnd();
  return output.split('\n').slice(-OUTPUT_LINES).join('\n');
}
