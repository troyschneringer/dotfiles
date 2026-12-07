// Decides whether a shell command breaks the guardrails in agents.md.
// checkCommand returns null when the command may run, or the reason it may not.
//
// This is a backstop for the permission lists, not a sandbox. It reads the
// command text. It cannot see what a script does once it runs.

import { findCommands, unwrap, positionals, hasShortFlag, hasAny } from './shell.mjs';

export { findCommands };

const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh', 'fish']);

const DOWNLOAD_INTO_SHELL = [
  /\b(curl|wget)\b[^|;&\n]*\|\s*((sudo|env)\s+)?(ba|z|da|k|fi)?sh\b/,
  /\b(ba|z|da|k)?sh\b[^|;&\n]*(<\(|\$\(|`)\s*(curl|wget)\b/,
];

export function checkCommand(input) {
  if (DOWNLOAD_INTO_SHELL.some((pattern) => pattern.test(input))) {
    return 'runs a download as code';
  }
  for (const argv of findCommands(input)) {
    const reason = checkArgv(unwrap(argv));
    if (reason) return reason;
  }
  return null;
}

function checkArgv([name, ...args]) {
  if (name === undefined) return null;
  if (SHELLS.has(name)) return checkInlineScript(args);
  if (name === 'eval') return checkCommand(args.join(' '));
  const rule = RULES[name];
  return rule ? rule(args, name) : null;
}

function checkInlineScript(args) {
  const flag = args.findIndex((arg) => /^-[A-Za-z]*c$/.test(arg));
  return flag === -1 ? null : checkCommand(args[flag + 1] ?? '');
}

// --- git -------------------------------------------------------------------

const GIT_GLOBAL_VALUE_FLAGS = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace']);
const COMMIT_VALUE_LETTERS = /[mCcFt]/;

function git(args) {
  const [sub, ...rest] = skipGlobalFlags(args, GIT_GLOBAL_VALUE_FLAGS);
  const check = GIT_RULES[sub];
  return check ? check(rest) : null;
}

const GIT_RULES = {
  push: (args) => {
    if (hasAny(args, ['--force', '--force-with-lease', '--force-if-includes']) || hasShortFlag(args, 'f')) {
      return 'force push rewrites history';
    }
    if (hasAny(args, ['--delete', '--mirror', '--prune']) || hasShortFlag(args, 'd')) {
      return 'this push deletes remote branches or tags';
    }
    if (positionals(args).some((arg) => arg.startsWith('+') || arg.startsWith(':'))) {
      return 'this refspec force-pushes or deletes a remote branch';
    }
    return noVerify(args);
  },
  commit: (args) => {
    const skipsHooks = args.some((arg) => {
      if (!/^-[A-Za-z]+$/.test(arg)) return false;
      const flags = arg.slice(1).split(COMMIT_VALUE_LETTERS)[0];
      return flags.includes('n');
    });
    return skipsHooks ? 'never skip commit hooks' : noVerify(args);
  },
  merge: noVerify,
  reset: () => 'git reset discards work or history',
  clean: () => 'git clean deletes untracked work',
  restore: () => 'git restore discards working-tree changes',
  checkout: (args) =>
    hasAny(args, ['--', '.', '-f', '--force', '-B']) ? 'this checkout overwrites working-tree changes' : null,
  switch: (args) =>
    hasAny(args, ['-f', '--force', '--discard-changes', '-C', '--force-create'])
      ? 'this switch discards changes or resets a branch'
      : null,
  branch: (args) =>
    hasAny(args, ['-d', '-D', '--delete', '-f', '--force', '-M']) ? 'never delete or force-move branches' : null,
  tag: (args) => {
    if (hasAny(args, ['-l', '--list'])) return null;
    if (hasAny(args, ['-d', '--delete'])) return 'never delete tags';
    return positionals(args).length > 0 ? 'creating tags is a release step for a human' : null;
  },
  stash: ([action]) => (action === 'drop' || action === 'clear' ? 'this discards stashed work' : null),
  reflog: ([action]) => (action === 'expire' || action === 'delete' ? 'this discards history' : null),
  'filter-branch': () => 'this rewrites history',
  'filter-repo': () => 'this rewrites history',
  'update-ref': (args) => (hasAny(args, ['-d', '--delete']) ? 'this deletes a ref' : null),
};

function noVerify(args) {
  return args.includes('--no-verify') ? 'never skip hooks with --no-verify' : null;
}

// --- gh --------------------------------------------------------------------

const GH_VALUE_FLAGS = new Set(['-R', '--repo']);
const GH_BLOCKED = {
  pr: { merge: 'agents never merge. A human merges.' },
  workflow: { run: 'never trigger workflows', enable: 'never change workflows', disable: 'never change workflows' },
  run: { rerun: 'never rerun workflows', cancel: 'never cancel workflow runs', delete: 'never delete workflow runs' },
  release: { create: RELEASE(), delete: RELEASE(), edit: RELEASE(), upload: RELEASE(), 'delete-asset': RELEASE() },
  repo: { delete: REPO(), archive: REPO(), unarchive: REPO(), rename: REPO(), edit: REPO() },
  secret: { set: 'never change secrets', delete: 'never change secrets', remove: 'never change secrets' },
  variable: { set: 'never change repository variables', delete: 'never change repository variables' },
  issue: { delete: 'never delete issues' },
  auth: { token: 'never print credentials' },
  cache: { delete: 'never delete remote caches' },
};

function RELEASE() {
  return 'releases are a human step';
}
function REPO() {
  return 'never change or delete repositories';
}

function gh(args) {
  const [group, action] = positionals(args, GH_VALUE_FLAGS);
  if (group === 'api') return ghApi(args);
  if (group === 'pr' && action === 'review' && hasAny(args, ['--approve', '-a'])) {
    return 'agents never approve PRs';
  }
  if (group === 'auth' && hasAny(args, ['--show-token', '-t'])) return 'never print credentials';
  return GH_BLOCKED[group]?.[action] ?? null;
}

const GH_FIELD_FLAGS = ['-f', '-F', '--field', '--raw-field', '--input'];

function ghApi(args) {
  if (positionals(args).includes('graphql')) {
    return args.some((arg) => /\bmutation\b/.test(arg)) ? 'gh api mutation changes remote state' : null;
  }
  const method = flagValue(args, '-X', '--method');
  if (method) return method.toUpperCase() === 'GET' ? null : `gh api ${method.toUpperCase()} changes remote state`;
  return hasAny(args, GH_FIELD_FLAGS) ? 'gh api with fields sends a POST' : null;
}

// --- cloud -----------------------------------------------------------------

const AWS_VALUE_FLAGS = new Set([
  '--profile', '--region', '--output', '--endpoint-url', '--query', '--color', '--ca-bundle',
  '--cli-read-timeout', '--cli-connect-timeout',
]);
const AWS_READ_ONLY =
  /^(describe|list|get|head|batch-get|lookup|search|tail|filter|ls|help|wait|simulate|validate|check|scan|query)(-|$)/;
const AWS_SECRET_READS = {
  secretsmanager: /^(batch-)?get-secret-value$/,
  ecr: /^get-(login-password|authorization-token)$/,
  'ecr-public': /^get-(login-password|authorization-token)$/,
  codeartifact: /^get-authorization-token$/,
  sts: /^get-(session|federation)-token$/,
};

function aws(args) {
  const [service, operation] = positionals(args, AWS_VALUE_FLAGS);
  if (!service || !operation || service === 'help' || service === 'sso') return null;
  if (service === 'configure') return awsConfigure(operation, args);
  if (AWS_SECRET_READS[service]?.test(operation)) return 'never read secret values or tokens';
  if (service === 'ssm' && operation.startsWith('get-parameter') && args.includes('--with-decryption')) {
    return 'never read decrypted secrets';
  }
  return AWS_READ_ONLY.test(operation) ? null : `aws ${service} ${operation} is not a read-only operation`;
}

function awsConfigure(operation, args) {
  if (operation === 'list' || operation === 'list-profiles') return null;
  if (operation === 'get') {
    return args.some((arg) => /secret|token|key/i.test(arg)) ? 'never read credentials' : null;
  }
  return 'never change or export cloud credentials';
}

const CLOUD_MUTATING_VERBS = new Set([
  'create', 'delete', 'update', 'deploy', 'set', 'unset', 'patch', 'apply', 'import', 'restart', 'start', 'stop',
  'reset', 'resize', 'rollback', 'undelete', 'enable', 'disable', 'ssh', 'scp', 'submit', 'replace', 'migrate',
  'move', 'rename', 'execute', 'invoke', 'call', 'publish', 'write', 'purge', 'cancel', 'promote', 'failover',
  'drain', 'resume', 'suspend', 'attach', 'detach', 'clear', 'remove', 'add', 'run-command', 'upload',
]);
const CLOUD_MUTATING_PREFIX = /^(add|remove|set|update|create|delete)-/;

function mutatingVerb(words) {
  return words.slice(1).find((word) => CLOUD_MUTATING_VERBS.has(word) || CLOUD_MUTATING_PREFIX.test(word));
}

function gcloud(args) {
  const words = positionals(args);
  const line = words.join(' ');
  if (/\bsecrets versions access\b/.test(line)) return 'never read secret values';
  if (/\bprint-(access|identity)-token\b|\bconfig-helper\b/.test(line)) return 'never print credentials';
  if (words[0] === 'auth' && words[1] !== 'list') return 'never change cloud credentials';
  const verb = mutatingVerb(words);
  return verb ? `gcloud ${verb} is not a read-only operation` : null;
}

function az(args) {
  const words = positionals(args);
  const line = words.join(' ');
  if (/\bget-access-token\b/.test(line)) return 'never print credentials';
  if (/\bkeyvault (secret|key|certificate) (show|download|backup)\b/.test(line)) return 'never read secret values';
  const verb = mutatingVerb(words);
  return verb ? `az ${verb} is not a read-only operation` : null;
}

// --- infrastructure --------------------------------------------------------

const TERRAFORM_BLOCKED = new Set(['apply', 'destroy', 'import', 'refresh', 'taint', 'untaint', 'force-unlock']);
const TERRAFORM_STATE_BLOCKED = new Set(['mv', 'rm', 'push', 'replace-provider']);

function terraform(args, name) {
  const words = positionals(args);
  const [sub, action] = words;
  if (TERRAFORM_BLOCKED.has(sub)) return `never run ${name} ${sub}`;
  if (name === 'terragrunt' && words.some((word) => TERRAFORM_BLOCKED.has(word))) {
    return 'never apply or destroy infrastructure';
  }
  if (sub === 'state' && TERRAFORM_STATE_BLOCKED.has(action)) return `never change ${name} state`;
  if (sub === 'workspace' && action === 'delete') return 'never delete a workspace';
  if (sub === 'init' && hasAny(args, ['-migrate-state', '-force-copy'])) {
    return 'never migrate a backend. A human does that.';
  }
  return null;
}

const KUBECTL_VALUE_FLAGS = new Set([
  '-n', '--namespace', '--context', '--kubeconfig', '-l', '--selector', '-o', '--output', '-f', '--filename', '-c',
  '--container',
]);
const KUBECTL_BLOCKED = new Set([
  'apply', 'delete', 'create', 'replace', 'patch', 'edit', 'scale', 'drain', 'cordon', 'uncordon', 'taint', 'label',
  'annotate', 'set', 'exec', 'cp', 'run', 'expose', 'autoscale', 'attach', 'debug',
]);
const KUBECTL_ROLLOUT_BLOCKED = new Set(['restart', 'undo', 'pause', 'resume']);
const KUBECTL_CONFIG_READS = new Set(['view', 'current-context', 'get-contexts', 'get-clusters', 'get-users']);

function kubectl(args) {
  const [sub, target] = positionals(args, KUBECTL_VALUE_FLAGS);
  if (KUBECTL_BLOCKED.has(sub)) return `kubectl ${sub} changes the cluster`;
  if (sub === 'rollout' && KUBECTL_ROLLOUT_BLOCKED.has(target)) return `kubectl rollout ${target} changes the cluster`;
  if (sub === 'get' && /^secrets?(\/|$)/.test(target ?? '') && hasAny(args, ['-o', '--output'])) {
    return 'never read secret values';
  }
  if (sub === 'config') {
    if (!KUBECTL_CONFIG_READS.has(target)) return 'never change cluster configuration';
    if (args.includes('--raw')) return 'never print credentials';
  }
  return null;
}

function blockSubcommands(tool, blocked, reason) {
  const set = new Set(blocked);
  return (args) => {
    const [sub] = positionals(args);
    return set.has(sub) ? `${tool} ${sub}: ${reason}` : null;
  };
}

const DEPLOYS = 'deploys or changes live infrastructure';
const PUBLISHES = 'publishing is a human step';

function yarn(args) {
  const words = positionals(args);
  const publishes = words[0] === 'publish' || (words[0] === 'npm' && words[1] === 'publish');
  return publishes ? `yarn publish: ${PUBLISHES}` : null;
}

function vercel(args) {
  const [sub] = positionals(args);
  const reads = new Set(['ls', 'list', 'inspect', 'logs', 'whoami', 'dev', 'build', 'help']);
  return reads.has(sub) ? null : `vercel: ${DEPLOYS}`;
}

const REGISTRY_BLOCKED = ['publish', 'unpublish', 'deprecate', 'dist-tag', 'token', 'owner'];

const RULES = {
  git,
  gh,
  aws,
  gcloud,
  az,
  terraform,
  tofu: terraform,
  terragrunt: terraform,
  kubectl,
  oc: kubectl,
  helm: blockSubcommands('helm', ['install', 'upgrade', 'uninstall', 'delete', 'rollback', 'push'], DEPLOYS),
  npm: blockSubcommands('npm', REGISTRY_BLOCKED, PUBLISHES),
  pnpm: blockSubcommands('pnpm', REGISTRY_BLOCKED, PUBLISHES),
  bun: blockSubcommands('bun', ['publish'], PUBLISHES),
  yarn,
  docker: blockSubcommands('docker', ['push'], PUBLISHES),
  podman: blockSubcommands('podman', ['push'], PUBLISHES),
  pulumi: blockSubcommands('pulumi', ['up', 'destroy', 'refresh', 'import', 'cancel', 'state'], DEPLOYS),
  cdk: blockSubcommands('cdk', ['deploy', 'destroy', 'bootstrap', 'import', 'rollback'], DEPLOYS),
  serverless: blockSubcommands('serverless', ['deploy', 'remove', 'rollback'], DEPLOYS),
  sls: blockSubcommands('sls', ['deploy', 'remove', 'rollback'], DEPLOYS),
  firebase: blockSubcommands('firebase', ['deploy'], DEPLOYS),
  netlify: blockSubcommands('netlify', ['deploy'], DEPLOYS),
  fly: blockSubcommands('fly', ['deploy', 'destroy', 'scale'], DEPLOYS),
  flyctl: blockSubcommands('flyctl', ['deploy', 'destroy', 'scale'], DEPLOYS),
  wrangler: blockSubcommands('wrangler', ['deploy', 'publish', 'delete', 'rollback'], DEPLOYS),
  sam: blockSubcommands('sam', ['deploy', 'delete', 'sync'], DEPLOYS),
  vercel,
  sudo: () => 'never elevate privileges',
  su: () => 'never elevate privileges',
  doas: () => 'never elevate privileges',
  pkexec: () => 'never elevate privileges',
};

// --- helpers ---------------------------------------------------------------

function skipGlobalFlags(args, valueFlags) {
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) {
    i += valueFlags.has(args[i]) ? 2 : 1;
  }
  return args.slice(i);
}

function flagValue(args, short, long) {
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === short || arg === long) return args[i + 1];
    if (arg.startsWith(`${long}=`)) return arg.slice(long.length + 1);
    if (arg.startsWith(short) && arg.length > short.length) return arg.slice(short.length);
  }
  return undefined;
}
