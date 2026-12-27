import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import { writeFileAtomic } from './atomic';

// Track temp directories so every test can clean up deterministically.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'atx-fs-atomic-test-'));
  tempDirs.push(dir);
  return dir;
}

// List any leftover temp files (the atomic writer uses a `.${basename}.tmp.<hex>` pattern).
function listTempFiles(dir: string): string[] {
  return readdirSync(dir).filter((name) => name.includes('.tmp.'));
}

function cleanupTempDirs(): void {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}

afterEach(() => {
  cleanupTempDirs();
});

describe('writeFileAtomic', () => {
  it('writes content to an existing directory', () => {
    const dir = makeTempDir();
    const file = join(dir, 'out.txt');

    writeFileAtomic(file, 'atomic content');

    expect(readFileSync(file, 'utf8')).toBe('atomic content');
  });

  it('creates missing parent directories', () => {
    const dir = makeTempDir();
    const file = join(dir, 'a', 'b', 'out.txt');

    writeFileAtomic(file, 'nested');

    expect(readFileSync(file, 'utf8')).toBe('nested');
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
