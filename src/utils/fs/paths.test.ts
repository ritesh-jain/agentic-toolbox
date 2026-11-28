import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import {
  DEFAULT_CONFIG_NAME,
  getParentProjectRoot,
  getToolkitDir,
  getConfigPath,
  resolveTargetDir,
} from './paths.js';

// Track temp directories so every test can clean up deterministically.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atx-fs-paths-test-'));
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

const originalCwd = process.cwd();

afterEach(() => {
  process.chdir(originalCwd);
  cleanupTempDirs();
});

describe('DEFAULT_CONFIG_NAME', () => {
  it('is the expected config file name', () => {
    expect(DEFAULT_CONFIG_NAME).toBe('agentic-toolbox.json');
  });
});

describe('getParentProjectRoot', () => {
  it('returns process.cwd()', () => {
    const dir = fs.realpathSync(makeTempDir());
    process.chdir(dir);

    expect(getParentProjectRoot()).toBe(process.cwd());
    expect(getParentProjectRoot()).toBe(dir);
  });
});

describe('getToolkitDir', () => {
  it('returns a non-empty string ending in src or dist', () => {
    const toolkitDir = getToolkitDir();

    expect(typeof toolkitDir).toBe('string');
    expect(toolkitDir.length).toBeGreaterThan(0);

    const base = path.basename(toolkitDir);
    expect(base === 'src' || base === 'dist').toBe(true);
  });

  it('resolves to a location whose utils subdirectory exists', () => {
    const toolkitDir = getToolkitDir();
    // __dirname is <root>/src/utils/fs (or dist/...), so up two levels lands
    // on src/dist, whose child is the utils directory.
    expect(fs.existsSync(path.join(toolkitDir, 'utils'))).toBe(true);
  });
});

describe('getConfigPath', () => {
  const original = process.cwd();

  beforeEach(() => {
    process.chdir(makeTempDir());
  });

  afterEach(() => {
    process.chdir(original);
  });

  it('returns the provided custom path verbatim when given', () => {
    expect(getConfigPath('/custom/config.json')).toBe('/custom/config.json');
  });

  it('defaults to <root>/agentic-toolbox.json when no path is given', () => {
    const result = getConfigPath();

    expect(result).toBe(path.join(process.cwd(), DEFAULT_CONFIG_NAME));
    expect(result).toBe(path.join(getParentProjectRoot(), 'agentic-toolbox.json'));
  });

  it('uses process.cwd() as the base for the default path', () => {
    const dir = process.cwd();

    expect(getConfigPath()).toBe(path.join(dir, 'agentic-toolbox.json'));
  });
});

describe('resolveTargetDir', () => {
  const original = process.cwd();

  beforeEach(() => {
    process.chdir(makeTempDir());
  });

  afterEach(() => {
    process.chdir(original);
  });

  it('joins the target dir onto the project root', () => {
    const result = resolveTargetDir('.opencode');

    expect(result).toBe(path.join(process.cwd(), '.opencode'));
    expect(result).toBe(path.join(getParentProjectRoot(), '.opencode'));
  });

  it('resolves nested target directories relative to the root', () => {
    const result = resolveTargetDir(path.join('config', 'agents'));

    expect(result).toBe(path.join(process.cwd(), 'config', 'agents'));
  });
});