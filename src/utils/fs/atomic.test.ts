import { describe, it, expect, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { writeFileAtomic } from './atomic.js';

// Track temp directories so every test can clean up deterministically.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atx-fs-atomic-test-'));
  tempDirs.push(dir);
  return dir;
}

// List any leftover temp files (the atomic writer uses a `.${basename}.tmp.<hex>` pattern).
function listTempFiles(dir: string): string[] {
  return fs.readdirSync(dir).filter((name) => name.includes('.tmp.'));
}

function cleanupTempDirs(): void {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
}

afterEach(() => {
  cleanupTempDirs();
});

describe('writeFileAtomic', () => {
  it('writes content to an existing directory', () => {
    const dir = makeTempDir();
    const file = path.join(dir, 'out.txt');

    writeFileAtomic(file, 'atomic content');

    expect(fs.readFileSync(file, 'utf8')).toBe('atomic content');
  });

  it('creates missing parent directories', () => {
    const dir = makeTempDir();
    const file = path.join(dir, 'a', 'b', 'out.txt');

    writeFileAtomic(file, 'nested');

    expect(fs.readFileSync(file, 'utf8')).toBe('nested');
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