import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commitDirectory, packageManager, plannedChecks } from '../lib/commit-checks.mjs';

test('finds a commit and the directory it runs in', () => {
  assert.equal(commitDirectory('git commit -m "x"', '/repo'), '/repo');
  assert.equal(commitDirectory('git add . && git commit -m "x"', '/repo'), '/repo');
  assert.equal(commitDirectory('git -C packages/api commit -m "x"', '/repo'), '/repo/packages/api');
  assert.equal(commitDirectory('git -C /other commit -m "x"', '/repo'), '/other');
});

test('ignores commands that do not commit', () => {
  assert.equal(commitDirectory('git status', '/repo'), null);
  assert.equal(commitDirectory('git log --grep commit', '/repo'), null);
  assert.equal(commitDirectory('echo "git commit"', '/repo'), null);
  assert.equal(commitDirectory('git commit --dry-run', '/repo'), null);
});

test('picks the package manager from the lockfile', () => {
  assert.equal(packageManager(['package.json', 'pnpm-lock.yaml']), 'pnpm');
  assert.equal(packageManager(['yarn.lock', 'package.json']), 'yarn');
  assert.equal(packageManager(['bun.lock']), 'bun');
  assert.equal(packageManager(['package-lock.json']), 'npm');
  assert.equal(packageManager(['package.json']), 'npm');
});

test('plans only the checks the package defines, in order', () => {
  const scripts = { test: 'vitest run', start: 'node .', lint: 'eslint .', build: 'tsc' };
  assert.deepEqual(plannedChecks(scripts), ['lint', 'build', 'test']);
  assert.deepEqual(plannedChecks({ typecheck: 'tsc --noEmit', test: 'x' }), ['typecheck', 'test']);
  assert.deepEqual(plannedChecks({}), []);
  assert.deepEqual(plannedChecks(undefined), []);
});

test('skips npm\'s placeholder test script', () => {
  const scripts = { test: 'echo "Error: no test specified" && exit 1' };
  assert.deepEqual(plannedChecks(scripts), []);
});
