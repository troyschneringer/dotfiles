// Splits a shell command line into the simple commands it would run.
// This is a reader, not a shell: it understands quotes, separators, and
// command substitutions well enough to find what is being run.

const SEPARATORS = new Set([';', '\n', '|', '&', '(', ')']);

export function findCommands(input) {
  const commands = [];
  let argv = [];
  let token = '';
  let inToken = false;
  let quote = null;

  const endToken = () => {
    if (inToken) argv.push(token);
    token = '';
    inToken = false;
  };
  const endCommand = () => {
    endToken();
    if (argv.length > 0) commands.push(argv);
    argv = [];
  };
  const nested = (start, close) => {
    const end = close === '`' ? closingBacktick(input, start) : closingParen(input, start);
    commands.push(...findCommands(input.slice(start, end)));
    token += input.slice(start, end);
    inToken = true;
    return end;
  };

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (quote === "'") {
      if (ch === "'") quote = null;
      else token += ch;
      continue;
    }
    if (ch === '\\' && next !== undefined) {
      token += next;
      inToken = true;
      i++;
      continue;
    }
    if (ch === '`') {
      i = nested(i + 1, '`');
      continue;
    }
    if (ch === '$' && next === '(') {
      i = nested(i + 2, ')');
      continue;
    }
    if (quote === '"') {
      if (ch === '"') quote = null;
      else token += ch;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      inToken = true;
      continue;
    }
    if ((ch === '<' || ch === '>') && next === '(') {
      i = nested(i + 2, ')');
      continue;
    }
    if (isRedirectAmpersand(input, i)) {
      token += ch;
      inToken = true;
      continue;
    }
    if (SEPARATORS.has(ch)) {
      endCommand();
      continue;
    }
    if (/\s/.test(ch)) {
      endToken();
      continue;
    }
    token += ch;
    inToken = true;
  }
  endCommand();
  return commands;
}

// `2>&1` and `&>file` are redirections, not background operators.
function isRedirectAmpersand(input, i) {
  return input[i] === '&' && (input[i - 1] === '>' || input[i + 1] === '>');
}

function closingParen(input, start) {
  let depth = 1;
  for (let i = start; i < input.length; i++) {
    if (input[i] === '(') depth++;
    if (input[i] === ')' && --depth === 0) return i;
  }
  return input.length;
}

function closingBacktick(input, start) {
  const end = input.indexOf('`', start);
  return end === -1 ? input.length : end;
}

const KEYWORDS = new Set(['if', 'then', 'elif', 'else', 'do', 'while', 'until', '!', '{']);
const WRAPPERS = new Set(['env', 'command', 'builtin', 'exec', 'time', 'nohup', 'nice', 'xargs', 'npx', 'bunx']);
const WRAPPER_VALUE_FLAGS = new Set(['-n', '-I', '-P', '-L', '-d', '-u', '-p']);

// Strips what sits in front of the real command: variable assignments, shell
// keywords, and wrappers such as `env` or `xargs`. Returns the command's argv
// with the program reduced to its base name.
export function unwrap(argv) {
  let rest = [...argv];
  for (;;) {
    while (rest.length > 0 && (isAssignment(rest[0]) || KEYWORDS.has(rest[0]))) {
      rest = rest.slice(1);
    }
    if (rest.length === 0) return rest;
    const name = baseName(rest[0]);
    if (!WRAPPERS.has(name)) return [name, ...rest.slice(1)];
    rest = skipFlags(rest.slice(1));
  }
}

function skipFlags(argv) {
  let i = 0;
  while (i < argv.length && argv[i].startsWith('-')) {
    i += WRAPPER_VALUE_FLAGS.has(argv[i]) ? 2 : 1;
  }
  return argv.slice(i);
}

function isAssignment(token) {
  return /^[A-Za-z_][A-Za-z0-9_]*=/.test(token);
}

function baseName(path) {
  return path.slice(path.lastIndexOf('/') + 1);
}

// Positional arguments: everything that isn't a flag or a flag's value.
export function positionals(args, valueFlags = new Set()) {
  const found = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith('-')) found.push(arg);
    else if (valueFlags.has(arg)) i++;
  }
  return found;
}

// True when a short flag cluster such as `-uf` contains the letter.
export function hasShortFlag(args, letter) {
  return args.some((arg) => /^-[A-Za-z]+$/.test(arg) && arg.includes(letter));
}

export function hasAny(args, flags) {
  return args.some((arg) => flags.includes(arg) || flags.includes(arg.split('=')[0]));
}
