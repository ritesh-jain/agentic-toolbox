import { describe, it, expect, afterEach } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import {
  readFile,
  writeFile,
  copyFile,
  copyDirectory,
  removeDirectory,
  exists,
  readDirectory,
  stat,
  isDirectory,
  isFile,
} from './operations';

// Track temp directories so every test can clean up deterministically.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'atx-fs-operations-test-'));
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

afterEach(() => {
  cleanupTempDirs();
});

describe('readFile', () => {
  it('reads UTF-8 content from an existing file', () => {
    const dir = makeTempDir();
    const file = join(dir, 'hello.txt');
    writeFileSync(file, 'hello world', 'utf8');

    expect(readFile(file)).toBe('hello world');
  });

  it('throws when the file does not exist', () => {
    const dir = makeTempDir();
    const missing = join(dir, 'nope.txt');

    expect(() => readFile(missing)).toThrow();
  });
});

describe('writeFile', () => {
  it('writes content to an existing directory', () => {
    const dir = makeTempDir();
    const file = join(dir, 'out.txt');

    writeFile(file, 'some content');

    expect(readFileSync(file, 'utf8')).toBe('some content');
  });

  it('creates missing parent directories recursively', () => {
    const dir = makeTempDir();
    const file = join(dir, 'a', 'b', 'c', 'out.txt');

    writeFile(file, 'nested');

    expect(readFileSync(file, 'utf8')).toBe('nested');
  });
});

describe('copyFile', () => {
  it('copies a file into an existing directory', () => {
    const dir = makeTempDir();
    const src = join(dir, 'src.txt');
    const dest = join(dir, 'dest.txt');
    writeFileSync(src, 'payload', 'utf8');

    copyFile(src, dest);

    expect(readFileSync(dest, 'utf8')).toBe('payload');
  });

  it('creates missing parent directories for the destination', () => {
    const dir = makeTempDir();
    const src = join(dir, 'src.txt');
    const dest = join(dir, 'deep', 'nested', 'dest.txt');
    writeFileSync(src, 'payload', 'utf8');

    copyFile(src, dest);

    expect(readFileSync(dest, 'utf8')).toBe('payload');
  });
});

describe('copyDirectory', () => {
  it('copies a directory tree into a new destination', () => {
    const dir = makeTempDir();
    const src = join(dir, 'src');
    const dest = join(dir, 'dest');
    mkdirSync(join(src, 'sub'), { recursive: true });
    writeFileSync(join(src, 'a.txt'), 'A', 'utf8');
    writeFileSync(join(src, 'sub', 'b.txt'), 'B', 'utf8');

    copyDirectory(src, dest);

    expect(readFileSync(join(dest, 'a.txt'), 'utf8')).toBe('A');
    expect(readFileSync(join(dest, 'sub', 'b.txt'), 'utf8')).toBe('B');
  });

  it('merges into an existing destination directory', () => {
    const dir = makeTempDir();
    const src = join(dir, 'src');
    const dest = join(dir, 'dest');
    mkdirSync(src, { recursive: true });
    writeFileSync(join(src, 'a.txt'), 'A', 'utf8');
    mkdirSync(dest, { recursive: true });
    writeFileSync(join(dest, 'existing.txt'), 'E', 'utf8');

    copyDirectory(src, dest);

    expect(readFileSync(join(dest, 'a.txt'), 'utf8')).toBe('A');
    expect(readFileSync(join(dest, 'existing.txt'), 'utf8')).toBe('E');
  });
});

describe('removeDirectory', () => {
  it('removes an existing directory tree', () => {
    const dir = makeTempDir();
    const target = join(dir, 'target');
    mkdirSync(join(target, 'sub'), { recursive: true });
    writeFileSync(join(target, 'sub', 'f.txt'), 'x', 'utf8');

    removeDirectory(target);

    expect(existsSync(target)).toBe(false);
  });

  it('does nothing when the directory does not exist', () => {
    const dir = makeTempDir();
    const target = join(dir, 'missing');

    expect(() => removeDirectory(target)).not.toThrow();
    expect(existsSync(target)).toBe(false);
  });
});

describe('exists', () => {
  it('returns true for an existing path', () => {
    const dir = makeTempDir();

    expect(exists(dir)).toBe(true);
  });

  it('returns false for a missing path', () => {
    const dir = makeTempDir();
    const missing = join(dir, 'nope');

    expect(exists(missing)).toBe(false);
  });
});

describe('readDirectory', () => {
  it('lists entries in an existing directory', () => {
    const dir = makeTempDir();
    writeFileSync(join(dir, 'a.txt'), 'a', 'utf8');
    writeFileSync(join(dir, 'b.txt'), 'b', 'utf8');

    const entries = readDirectory(dir);

    expect(entries.sort()).toEqual(['a.txt', 'b.txt']);
  });

  it('returns an empty array when the directory is missing', () => {
    const dir = makeTempDir();
    const missing = join(dir, 'nope');

    expect(readDirectory(missing)).toEqual([]);
  });
});

describe('stat', () => {
  it('returns Stats for an existing file', () => {
    const dir = makeTempDir();
    const file = join(dir, 'file.txt');
    writeFileSync(file, 'content', 'utf8');

    const result = stat(file);

    expect(result.isFile()).toBe(true);
    expect(result.size).toBe('content'.length);
  });

  it('throws when the path does not exist', () => {
    const dir = makeTempDir();
    const missing = join(dir, 'nope');

    expect(() => stat(missing)).toThrow();
  });
});

describe('isDirectory', () => {
  it('returns true for a directory', () => {
    const dir = makeTempDir();

    expect(isDirectory(dir)).toBe(true);
  });

  it('returns false for a file', () => {
    const dir = makeTempDir();
    const file = join(dir, 'file.txt');
    writeFileSync(file, 'x', 'utf8');

    expect(isDirectory(file)).toBe(false);
  });

  it('returns false for a nonexistent path', () => {
    const dir = makeTempDir();
    const missing = join(dir, 'nope');

    expect(isDirectory(missing)).toBe(false);
  });
});

describe('isFile', () => {
  it('returns true for a file', () => {
    const dir = makeTempDir();
    const file = join(dir, 'file.txt');
    writeFileSync(file, 'x', 'utf8');

    expect(isFile(file)).toBe(true);
  });

  it('returns false for a directory', () => {
    const dir = makeTempDir();

    expect(isFile(dir)).toBe(false);
  });

  it('returns false for a nonexistent path', () => {
    const dir = makeTempDir();
    const missing = join(dir, 'nope');

    expect(isFile(missing)).toBe(false);
  });
});
