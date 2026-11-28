// Path resolution utilities
import * as path from 'path';
import { fileURLToPath } from 'url';
import * as fs from 'fs';

// Dual ESM/CJS base directory:
// - CommonJS: the `__dirname` global exists (used here).
// - ESM: derive from import.meta.url. In the CJS build the bundler replaces
//   `import.meta` with an empty object, but that branch is guarded out.
const baseDir: string =
  typeof __dirname !== 'undefined'
    ? (typeof __dirname === 'string' ? __dirname : '')
    : path.dirname(fileURLToPath(import.meta.url));

export const DEFAULT_CONFIG_NAME = 'agentic-toolbox.json';

let cachedVersion: string = '0.0.0';

export function getPackageVersion(): string {
  if (cachedVersion !== '0.0.0') {
    return cachedVersion;
  }

  // Walk up from the module dir to find package.json across layouts:
  // - bundled build: dist/index.js -> __dirname = dist -> up 1 = project root
  // - source (tsx/ts-node): src/utils/fs -> up 3 = project root
  const possiblePaths: string[] = [];
  for (let depth = 1; depth <= 4; depth++) {
    const parts: string[] = [];
    for (let i = 0; i < depth; i++) parts.push('..');
    parts.push('package.json');
    possiblePaths.push(path.join(baseDir, ...parts));
  }

  for (const packageJsonPath of possiblePaths) {
    try {
      const content = fs.readFileSync(packageJsonPath, 'utf8');
      const pkg = JSON.parse(content);
      if (pkg.version) {
        cachedVersion = pkg.version;
        return cachedVersion;
      }
    } catch {
      // continue to next path
    }
  }

  cachedVersion = '0.0.0';
  return cachedVersion;
}

export function getParentProjectRoot(): string {
  return process.cwd();
}

export function getToolkitDir(): string {
  // Bundled build: this module is dist/index.js (or dist/index.cjs), so the
  // toolkit dir (holding agents/ and skills/) is the dist directory itself.
  // Source runs (tsx): __dirname = src/utils/fs -> up 2 = src (dev only).
  // Bundled build: this module is dist/esm/index.js or dist/cjs/index.cjs, so
  // the toolkit dir (holding agents/ and skills/) is that output folder.
  // Source runs (tsx): __dirname = src/utils/fs -> up 2 = src (dev only).
  const base = path.basename(baseDir);
  if (base === 'esm' || base === 'cjs' || base === 'dist') {
    return baseDir;
  }
  return path.join(baseDir, '..', '..');
}

export function getToolkitAgentsDir(): string {
  return path.join(getToolkitDir(), 'agents');
}

export function getToolkitSkillsDir(): string {
  return path.join(getToolkitDir(), 'skills');
}

export function resolveTargetDir(targetDir: string): string {
  return path.join(getParentProjectRoot(), targetDir);
}

export function getConfigPath(customPath?: string): string {
  return customPath || path.join(getParentProjectRoot(), DEFAULT_CONFIG_NAME);
}