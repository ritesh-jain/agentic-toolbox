import { describe, it, expect, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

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
} from './operations.js';

// Track temp directories so every test can clean up deterministically.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atx-fs-operations-test-'));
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

afterEach(() => {
  cleanupTempDirs();
});

describe('readFile', () => {
  it('reads UTF-8 content from an existing file', () => {
    const dir = makeTempDir();
    const file = path.join(dir, 'hello.txt');
    fs.writeFileSync(file, 'hello world', 'utf8');

    expect(readFile(file)).toBe('hello world');
  });

  it('throws when the file does not exist', () => {
    const dir = makeTempDir();
    const missing = path.join(dir, 'nope.txt');

    expect(() => readFile(missing)).toThrow();
  });
});

describe('writeFile', () => {
  it('writes content to an existing directory', () => {
    const dir = makeTempDir();
    const file = path.join(dir, 'out.txt');

    writeFile(file, 'some content');

    expect(fs.readFileSync(file, 'utf8')).toBe('some content');
  });

  it('creates missing parent directories recursively', () => {
    const dir = makeTempDir();
    const file = path.join(dir, 'a', 'b', 'c', 'out.txt');

    writeFile(file, 'nested');

    expect(fs.readFileSync(file, 'utf8')).toBe('nested');
  });
});

describe('copyFile', () => {
  it('copies a file into an existing directory', () => {
    const dir = makeTempDir();
    const src = path.join(dir, 'src.txt');
    const dest = path.join(dir, 'dest.txt');
    fs.writeFileSync(src, 'payload', 'utf8');

    copyFile(src, dest);

    expect(fs.readFileSync(dest, 'utf8')).toBe('payload');
  });

  it('creates missing parent directories for the destination', () => {
    const dir = makeTempDir();
    const src = path.join(dir, 'src.txt');
    const dest = path.join(dir, 'deep', 'nested', 'dest.txt');
    fs.writeFileSync(src, 'payload', 'utf8');

    copyFile(src, dest);

    expect(fs.readFileSync(dest, 'utf8')).toBe('payload');
  });
});

describe('copyDirectory', () => {
  it('copies a directory tree into a new destination', () => {
    const dir = makeTempDir();
    const src = path.join(dir, 'src');
    const dest = path.join(dir, 'dest');
    fs.mkdirSync(path.join(src, 'sub'), { recursive: true });
    fs.writeFileSync(path.join(src, 'a.txt'), 'A', 'utf8');
    fs.writeFileSync(path.join(src, 'sub', 'b.txt'), 'B', 'utf8');

    copyDirectory(src, dest);

    expect(fs.readFileSync(path.join(dest, 'a.txt'), 'utf8')).toBe('A');
    expect(fs.readFileSync(path.join(dest, 'sub', 'b.txt'), 'utf8')).toBe('B');
  });

  it('merges into an existing destination directory', () => {
    const dir = makeTempDir();
    const src = path.join(dir, 'src');
    const dest = path.join(dir, 'dest');
    fs.mkdirSync(src, { recursive: true });
    fs.writeFileSync(path.join(src, 'a.txt'), 'A', 'utf8');
    fs.mkdirSync(dest, { recursive: true });
    fs.writeFileSync(path.join(dest, 'existing.txt'), 'E', 'utf8');

    copyDirectory(src, dest);

    expect(fs.readFileSync(path.join(dest, 'a.txt'), 'utf8')).toBe('A');
    expect(fs.readFileSync(path.join(dest, 'existing.txt'), 'utf8')).toBe('E');
  });
});

describe('removeDirectory', () => {
  it('removes an existing directory tree', () => {
    const dir = makeTempDir();
    const target = path.join(dir, 'target');
    fs.mkdirSync(path.join(target, 'sub'), { recursive: true });
    fs.writeFileSync(path.join(target, 'sub', 'f.txt'), 'x', 'utf8');

    removeDirectory(target);

    expect(fs.existsSync(target)).toBe(false);
  });

  it('does nothing when the directory does not exist', () => {
    const dir = makeTempDir();
    const target = path.join(dir, 'missing');

    expect(() => removeDirectory(target)).not.toThrow();
    expect(fs.existsSync(target)).toBe(false);
  });
});

describe('exists', () => {
  it('returns true for an existing path', () => {
    const dir = makeTempDir();

    expect(exists(dir)).toBe(true);
  });

  it('returns false for a missing path', () => {
    const dir = makeTempDir();
    const missing = path.join(dir, 'nope');

    expect(exists(missing)).toBe(false);
  });
});

describe('readDirectory', () => {
  it('lists entries in an existing directory', () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a', 'utf8');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b', 'utf8');

    const entries = readDirectory(dir);

    expect(entries.sort()).toEqual(['a.txt', 'b.txt']);
  });

  it('returns an empty array when the directory is missing', () => {
    const dir = makeTempDir();
    const missing = path.join(dir, 'nope');

    expect(readDirectory(missing)).toEqual([]);
  });
});

describe('stat', () => {
  it('returns Stats for an existing file', () => {
    const dir = makeTempDir();
    const file = path.join(dir, 'file.txt');
    fs.writeFileSync(file, 'content', 'utf8');

    const result = stat(file);

    expect(result.isFile()).toBe(true);
    expect(result.size).toBe('content'.length);
  });

  it('throws when the path does not exist', () => {
    const dir = makeTempDir();
    const missing = path.join(dir, 'nope');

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
    const file = path.join(dir, 'file.txt');
    fs.writeFileSync(file, 'x', 'utf8');

    expect(isDirectory(file)).toBe(false);
  });

  it('returns false for a nonexistent path', () => {
    const dir = makeTempDir();
    const missing = path.join(dir, 'nope');

    expect(isDirectory(missing)).toBe(false);
  });
});

describe('isFile', () => {
  it('returns true for a file', () => {
    const dir = makeTempDir();
    const file = path.join(dir, 'file.txt');
    fs.writeFileSync(file, 'x', 'utf8');

    expect(isFile(file)).toBe(true);
  });

  it('returns false for a directory', () => {
    const dir = makeTempDir();

    expect(isFile(dir)).toBe(false);
  });

  it('returns false for a nonexistent path', () => {
    const dir = makeTempDir();
    const missing = path.join(dir, 'nope');

    expect(isFile(missing)).toBe(false);
  });
});