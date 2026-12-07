// Works out which files an agent must not edit: its own rules, settings,
// hooks, and skills, by link name and by the real file behind each link.

import { existsSync, readdirSync, realpathSync } from 'node:fs';
import { basename, dirname, join, sep } from 'node:path';

const CONFIG_FILES = ['CLAUDE.md', 'AGENTS.md', 'settings.json', 'settings.local.json'];
const CONFIG_DIRECTORIES = ['hooks'];
const LINKED_COLLECTIONS = ['skills', 'agents'];

export function protectedPaths(configDirectory, hooksDirectory) {
  const paths = [
    hooksDirectory,
    ...CONFIG_FILES.map((name) => join(configDirectory, name)),
    ...CONFIG_DIRECTORIES.map((name) => join(configDirectory, name)),
    ...LINKED_COLLECTIONS.flatMap((name) => entries(join(configDirectory, name))),
  ];
  return [...new Set(paths.flatMap((path) => [path, realPath(path)]))];
}

export function isProtected(target, paths) {
  const candidates = [target, realPath(target)];
  return candidates.some((candidate) =>
    paths.some((path) => candidate === path || candidate.startsWith(path + sep)),
  );
}

function entries(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).map((name) => join(directory, name));
}

// Resolves links. For a file that doesn't exist yet, resolves its nearest
// existing parent and keeps the rest of the path.
function realPath(path) {
  if (existsSync(path)) return realpathSync(path);
  const parent = dirname(path);
  return parent === path ? path : join(realPath(parent), basename(path));
}
