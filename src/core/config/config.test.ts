import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { validateConfig } from './schema.js';
import { discoverConfig } from './discovery.js';
import { loadConfig } from './loader.js';
import { sanitizeConfigPath } from '@/utils/fs/sanitization.js';
import type { Config } from '@/types/index.js';

// Track temp directories so every test can clean up deterministically.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atx-config-test-'));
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

describe('validateConfig (schema.ts)', () => {
  it('returns { valid: true } for a fully valid config', () => {
    const config: Config = {
      targets: ['opencode', 'claude', 'agents'],
      sync: { incremental: true, backup: false },
      transform: { preserveComments: true },
      paths: { agents: 'agents', skills: 'skills' },
    };

    const result = validateConfig(config);

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('reports an error for an unknown target', () => {
    // Bypass the Target union type to exercise runtime validation.
    const config = { targets: ['bogus'] } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'targets', message: expect.stringContaining('Unknown target: bogus') }),
      ]),
    );
  });

  it('reports an error when sync.incremental is not a boolean', () => {
    const config = { sync: { incremental: 'yes' } } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'sync.incremental',
          message: 'sync.incremental must be a boolean',
        }),
      ]),
    );
  });

  it('reports an error for an unknown top-level field', () => {
    const config = { targets: ['agents'], mystery: true } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'mystery', message: 'Unknown config field: mystery' }),
      ]),
    );
  });
});

describe('discoverConfig (discovery.ts)', () => {
  it('returns ["opencode"] when opencode.json exists', () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, 'opencode.json'), '{}');

    expect(discoverConfig(dir)).toEqual({ targets: ['opencode'] });
  });

  it('returns ["claude"] when claude.json exists', () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, 'claude.json'), '{}');

    expect(discoverConfig(dir)).toEqual({ targets: ['claude'] });
  });

  it('returns ["claude"] when .clauderc exists', () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, '.clauderc'), '{}');

    expect(discoverConfig(dir)).toEqual({ targets: ['claude'] });
  });

  it('returns ["agents"] for an empty directory', () => {
    const dir = makeTempDir();

    expect(discoverConfig(dir)).toEqual({ targets: ['agents'] });
  });
});

describe('sanitizeConfigPath (utils/fs/sanitization.ts)', () => {
  it('defaults to <root>/agentic-toolbox.json when no path is given', () => {
    const dir = makeTempDir();

    const result = sanitizeConfigPath(undefined, dir);

    expect(result).toBe(path.join(dir, 'agentic-toolbox.json'));
  });

  it('resolves a .json path contained within the root', () => {
    const dir = makeTempDir();

    const result = sanitizeConfigPath('config.json', dir);

    expect(result).toBe(path.resolve(dir, 'config.json'));
  });

  it('throws for a non-.json path', () => {
    const dir = makeTempDir();

    expect(() => sanitizeConfigPath('config.txt', dir)).toThrow(/must be a JSON file/);
  });

  it('throws for a path that traverses outside the root', () => {
    const dir = makeTempDir();

    expect(() => sanitizeConfigPath('../x.json', dir)).toThrow();
  });
});

describe('loadConfig (loader.ts)', () => {
  const originalCwd = process.cwd();

  // loadConfig reads process.cwd() via getParentProjectRoot(), so we move the
  // working directory into a temp dir for the duration of these tests.
  beforeEach(() => {
    process.chdir(makeTempDir());
  });

  afterEach(() => {
    process.chdir(originalCwd);
  });

  it('loads and validates a config file written into the working directory', () => {
    fs.writeFileSync(
      path.join(process.cwd(), 'agentic-toolbox.json'),
      JSON.stringify({ targets: ['opencode'] }),
    );

    const loaded = loadConfig();

    expect(loaded.targets).toEqual(['opencode']);
    expect(loaded.resolvedTargets).toEqual(['opencode']);
  });

  it('falls back to auto-discovery when no config file exists', () => {
    fs.writeFileSync(path.join(process.cwd(), 'claude.json'), '{}');

    const loaded = loadConfig();

    expect(loaded.targets).toEqual(['claude']);
    expect(loaded.resolvedTargets).toEqual(['claude']);
  });

  it('throws a ConfigError when the config file contains invalid JSON', () => {
    fs.writeFileSync(path.join(process.cwd(), 'agentic-toolbox.json'), '{ not json ');

    expect(() => loadConfig()).toThrow(/Failed to parse config file/);
  });
});