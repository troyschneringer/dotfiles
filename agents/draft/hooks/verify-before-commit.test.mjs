import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const HOOK = new URL('./verify-before-commit.mjs', import.meta.url).pathname;

function repo(scripts) {
  const directory = mkdtempSync(join(tmpdir(), 'verify-'));
  mkdirSync(join(directory, '.git'));
  if (scripts) writeFileSync(join(directory, 'package.json'), JSON.stringify({ scripts }));
  return directory;
}

function run(command, cwd) {
  const event = JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd });
  return spawnSync('node', [HOOK], { input: event, encoding: 'utf8' });
}

test('allows a commit when every check passes', () => {
  assert.equal(run('git commit -m x', repo({ lint: 'true', test: 'true' })).status, 0);
});

test('blocks a commit when a check fails, and shows the output', () => {
  const result = run('git commit -m x', repo({ lint: 'true', test: 'echo boom && exit 1' }));
  assert.equal(result.status, 2);
  assert.match(result.stderr, /npm run test.*failed/);
  assert.match(result.stderr, /boom/);
});

test('stops at the first failing check', () => {
  const result = run('git commit -m x', repo({ lint: 'exit 1', test: 'echo ran-tests' }));
  assert.equal(result.status, 2);
  assert.doesNotMatch(result.stderr, /ran-tests/);
});

test('ignores commands that do not commit', () => {
  assert.equal(run('git status', repo({ test: 'exit 1' })).status, 0);
});

test('ignores repositories without a package.json', () => {
  assert.equal(run('git commit -m x', repo()).status, 0);
});
