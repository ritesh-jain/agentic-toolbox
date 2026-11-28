import { describe, it, expect, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { writeFileAtomic } from '@/utils/fs/atomic.js';
import {
  getToolkitDir,
  getPackageVersion,
  getConfigPath,
  resolveTargetDir,
} from '@/utils/fs/paths.js';

// Track temp directories so every test can clean up deterministically.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atx-fs-atomic-paths-extra-'));
  tempDirs.push(dir);
  return dir;
}

function cleanupTempDirs(): void {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
}

// List leftover temp files (atomic writer uses a `.${basename}.tmp.<hex>` pattern).
function listTempFiles(dir: string): string[] {
  return fs.readdirSync(dir).filter((name) => name.includes('.tmp.'));
}

afterEach(() => {
  cleanupTempDirs();
});

describe('writeFileAtomic (atomic-paths-extra)', () => {
  it('creates missing parent directories before writing', () => {
    const dir = makeTempDir();
    const file = path.join(dir, 'deep', 'nested', 'out.txt');

    writeFileAtomic(file, 'nested content');

    expect(fs.readFileSync(file, 'utf8')).toBe('nested content');
  });

  it('overwrites existing content', () => {
    const dir = makeTempDir();
    const file = path.join(dir, 'out.txt');
    fs.writeFileSync(file, 'old', 'utf8');

    writeFileAtomic(file, 'new');

    expect(fs.readFileSync(file, 'utf8')).toBe('new');
  });

  it('leaves no temporary files behind after a successful write', () => {
    const dir = makeTempDir();
    const file = path.join(dir, 'out.txt');

    writeFileAtomic(file, 'content');

    expect(listTempFiles(dir)).toEqual([]);
  });
});

describe('getToolkitDir (atomic-paths-extra)', () => {
  it('returns a non-empty string whose utils subdirectory exists', () => {
    const toolkitDir = getToolkitDir();

    expect(typeof toolkitDir).toBe('string');
    expect(toolkitDir.length).toBeGreaterThan(0);
    expect(fs.existsSync(path.join(toolkitDir, 'utils'))).toBe(true);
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
    expect(getConfigPath()).toBe(path.join(process.cwd(), 'agentic-toolbox.json'));
  });
});

describe('resolveTargetDir (atomic-paths-extra)', () => {
  it('joins a target directory onto the current project root', () => {
    expect(resolveTargetDir('.opencode')).toBe(path.join(process.cwd(), '.opencode'));
  });

  it('resolves nested target directories relative to the root', () => {
    expect(resolveTargetDir(path.join('config', 'agents'))).toBe(
      path.join(process.cwd(), 'config', 'agents'),
    );
  });
});