import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { protectedPaths, isProtected } from '../lib/protected-paths.mjs';

function fixture() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'guard-config-')));
  const rules = join(root, 'rules');
  const config = join(root, 'home', '.claude');
  mkdirSync(join(rules, 'hooks'), { recursive: true });
  mkdirSync(join(rules, 'skills', 'tdd'), { recursive: true });
  mkdirSync(join(config, 'skills'), { recursive: true });
  mkdirSync(join(config, 'projects'), { recursive: true });
  writeFileSync(join(rules, 'agents.md'), 'rules');
  writeFileSync(join(rules, 'settings.json'), '{}');
  writeFileSync(join(rules, 'hooks', 'guard.mjs'), '');
  writeFileSync(join(rules, 'skills', 'tdd', 'SKILL.md'), '');
  writeFileSync(join(rules, 'README.md'), '');
  symlinkSync(join(rules, 'agents.md'), join(config, 'CLAUDE.md'));
  symlinkSync(join(rules, 'settings.json'), join(config, 'settings.json'));
  symlinkSync(join(rules, 'hooks'), join(config, 'hooks'));
  symlinkSync(join(rules, 'skills', 'tdd'), join(config, 'skills', 'tdd'));
  return { root, rules, config, paths: protectedPaths(config, join(rules, 'hooks')) };
}

test('protects the config files by their link names', () => {
  const { config, paths } = fixture();
  assert.ok(isProtected(join(config, 'CLAUDE.md'), paths));
  assert.ok(isProtected(join(config, 'settings.json'), paths));
});

test('protects the files the links point to', () => {
  const { rules, paths } = fixture();
  assert.ok(isProtected(join(rules, 'agents.md'), paths));
  assert.ok(isProtected(join(rules, 'settings.json'), paths));
});

test('protects everything inside linked hooks and skills', () => {
  const { rules, config, paths } = fixture();
  assert.ok(isProtected(join(rules, 'hooks', 'guard.mjs'), paths));
  assert.ok(isProtected(join(rules, 'hooks', 'new-file.mjs'), paths));
  assert.ok(isProtected(join(rules, 'skills', 'tdd', 'SKILL.md'), paths));
  assert.ok(isProtected(join(config, 'skills', 'tdd', 'SKILL.md'), paths));
});

test('protects settings files that do not exist yet', () => {
  const { config, paths } = fixture();
  assert.ok(isProtected(join(config, 'settings.local.json'), paths));
});

test('leaves everything else alone', () => {
  const { root, rules, config, paths } = fixture();
  assert.equal(isProtected(join(rules, 'README.md'), paths), false);
  assert.equal(isProtected(join(config, 'projects', 'memory.md'), paths), false);
  assert.equal(isProtected(join(root, 'project', 'src', 'app.js'), paths), false);
  assert.equal(isProtected(join(rules, 'hooks-notes.md'), paths), false);
});
