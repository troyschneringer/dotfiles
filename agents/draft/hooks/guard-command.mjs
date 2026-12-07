#!/usr/bin/env node
// Blocks shell commands that break the guardrails. Runs before every shell
// tool call.

import { runHook, block } from './lib/hook-io.mjs';
import { checkCommand } from './lib/command-rules.mjs';

runHook(({ input }) => {
  if (typeof input.command !== 'string') return;
  const reason = checkCommand(input.command);
  if (reason) block(reason);
});
