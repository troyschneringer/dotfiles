#!/usr/bin/env node
// Blocks edits to the agent's own rules, settings, hooks, and skills. Runs
// before every file-editing tool call.

import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runHook, block } from './lib/hook-io.mjs';
import { protectedPaths, isProtected } from './lib/protected-paths.mjs';

const configDirectory = process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude');
const hooksDirectory = dirname(fileURLToPath(import.meta.url));

runHook(({ input, cwd }) => {
  const target = input.file_path ?? input.notebook_path ?? input.path;
  if (typeof target !== 'string') return;
  if (isProtected(resolve(cwd, target), protectedPaths(configDirectory, hooksDirectory))) {
    block('agents do not edit their own rules, settings, hooks, or skills. Write the change somewhere else for a human to apply.');
  }
});
