import { describe, it, expect, afterEach } from 'vitest';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import { writeFileAtomic } from './atomic';
import { getToolkitDir, getPackageVersion, getConfigPath, resolveTargetDir } from './paths';

// Track temp directories so every test can clean up deterministically.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'atx-fs-atomic-paths-extra-'));
  tempDirs.push(dir);
  return dir;
}

function cleanupTempDirs(): void {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}

// List leftover temp files (atomic writer uses a `.${basename}.tmp.<hex>` pattern).
function listTempFiles(dir: string): string[] {
  return readdirSync(dir).filter((name) => name.includes('.tmp.'));
}

afterEach(() => {
  cleanupTempDirs();
});

describe('writeFileAtomic (atomic-paths-extra)', () => {
  it('creates missing parent directories before writing', () => {
    const dir = makeTempDir();
    const file = join(dir, 'deep', 'nested', 'out.txt');

    writeFileAtomic(file, 'nested content');

    expect(readFileSync(file, 'utf8')).toBe('nested content');
  });

  it('overwrites existing content', () => {
    const dir = makeTempDir();
    const file = join(dir, 'out.txt');
    writeFileSync(file, 'old', 'utf8');

    writeFileAtomic(file, 'new');

    expect(readFileSync(file, 'utf8')).toBe('new');
  });

  it('leaves no temporary files behind after a successful write', () => {
    const dir = makeTempDir();
    const file = join(dir, 'out.txt');

    writeFileAtomic(file, 'content');

    expect(listTempFiles(dir)).toEqual([]);
  });
});

describe('getToolkitDir (atomic-paths-extra)', () => {
  it('returns a non-empty string whose utils subdirectory exists', () => {
    const toolkitDir = getToolkitDir();

    expect(typeof toolkitDir).toBe('string');
    expect(toolkitDir.length).toBeGreaterThan(0);
    expect(existsSync(join(toolkitDir, 'utils'))).toBe(true);
  });
});

describe('getPackageVersion (atomic-paths-extra)', () => {
  it('returns a non-empty version string', () => {
    const version = getPackageVersion();

    expect(typeof version).toBe('string');
    expect(version.length).toBeGreaterThan(0);
  });
});

describe('getConfigPath (atomic-paths-extra)', () => {
  it('returns the custom path verbatim when provided', () => {
    expect(getConfigPath('/custom/config.json')).toBe('/custom/config.json');
  });

  it('defaults to <cwd>/agentic-toolbox.json when no path is given', () => {
    expect(getConfigPath()).toBe(join(process.cwd(), 'agentic-toolbox.json'));
  });
});

describe('resolveTargetDir (atomic-paths-extra)', () => {
  it('joins a target directory onto the current project root', () => {
    expect(resolveTargetDir('.opencode')).toBe(join(process.cwd(), '.opencode'));
  });

  it('resolves nested target directories relative to the root', () => {
    expect(resolveTargetDir(join('config', 'agents'))).toBe(
      join(process.cwd(), 'config', 'agents'),
    );
  });
});
