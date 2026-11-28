import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { loadConfig } from '@/core/config/loader/loader.js';
import { ConfigError, ConfigErrorCode } from '@/utils/errors/classes.js';

const tempDirs: string[] = [];
const originalCwd = process.cwd();

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atx-loader-'));
  tempDirs.push(dir);
  return dir;
}

beforeEach(() => {
  process.chdir(makeTempDir());
});

afterEach(() => {
  process.chdir(originalCwd);
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('loadConfig (loader.ts)', () => {
  it('loads a valid config file and returns its targets plus resolvedTargets', () => {
    fs.writeFileSync(
      path.join(process.cwd(), 'agentic-toolbox.json'),
      JSON.stringify({ targets: ['opencode', 'claude'] }),
    );

    const loaded = loadConfig();

    expect(loaded.targets).toEqual(['opencode', 'claude']);
    expect(loaded.resolvedTargets).toEqual(['opencode', 'claude']);
  });

  it('defaults resolvedTargets to ["agents"] when targets is omitted', () => {
    fs.writeFileSync(path.join(process.cwd(), 'agentic-toolbox.json'), JSON.stringify({}));

    const loaded = loadConfig();

    expect(loaded.resolvedTargets).toEqual(['agents']);
  });

  it('loads an explicit custom config path', () => {
    fs.writeFileSync(path.join(process.cwd(), 'custom.json'), JSON.stringify({ targets: ['claude'] }));

    const loaded = loadConfig('custom.json');

    expect(loaded.targets).toEqual(['claude']);
    expect(loaded.resolvedTargets).toEqual(['claude']);
  });

  it('falls back to discovery when no config file exists (missing -> discovery)', () => {
    fs.writeFileSync(path.join(process.cwd(), 'opencode.json'), '{}');

    const loaded = loadConfig();

    expect(loaded.targets).toEqual(['opencode']);
    expect(loaded.resolvedTargets).toEqual(['opencode']);
  });

  it('throws a ConfigError with CONFIG_INVALID_JSON on invalid JSON', () => {
    fs.writeFileSync(path.join(process.cwd(), 'agentic-toolbox.json'), '{ not json ');

    expect(() => loadConfig()).toThrow(ConfigError);

    try {
      loadConfig();
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError);
      expect((error as ConfigError).code).toBe(ConfigErrorCode.CONFIG_INVALID_JSON);
    }
  });

  it('throws a ConfigError with CONFIG_VALIDATION_FAILED for an unknown target', () => {
    fs.writeFileSync(
      path.join(process.cwd(), 'agentic-toolbox.json'),
      JSON.stringify({ targets: ['not-a-target'] }),
    );

    expect(() => loadConfig()).toThrow(ConfigError);

    try {
      loadConfig();
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError);
      expect((error as ConfigError).code).toBe(ConfigErrorCode.CONFIG_VALIDATION_FAILED);
    }
  });
});