// Reads the hook event an agent sends on stdin, and blocks a tool call by
// exiting with code 2 and the reason on stderr. Claude Code and GitHub Copilot
// both understand that.

export async function readEvent() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  const event = JSON.parse(raw);
  const input = event.tool_input ?? event.toolArgs ?? {};
  return {
    tool: String(event.tool_name ?? event.toolName ?? '').toLowerCase(),
    input: typeof input === 'string' ? JSON.parse(input) : input,
    cwd: event.cwd ?? process.cwd(),
  };
}

const NO_WORKAROUNDS = 'Do not retry this another way. See the guardrails in the agent rules.';

export function block(reason, advice = NO_WORKAROUNDS) {
  process.stderr.write(`Blocked: ${reason}\n${advice}\n`);
  process.exit(2);
}

// Runs a hook. A hook that crashes blocks the call: failing open would turn
// every bug in a guard into a hole.
export async function runHook(handler) {
  try {
    await handler(await readEvent());
  } catch (error) {
    block(`the guard hook failed (${error.message}). Tell the user.`);
  }
}
