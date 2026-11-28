import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { validateConfig } from '@/core/config/schema.js';
import { loadConfig } from '@/core/config/loader.js';
import { ConfigError, ConfigErrorCode } from '@/utils/errors/classes.js';
import type { Config } from '@/types/index.js';

// Track temp directories so every test can clean up deterministically.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atx-config-extra-'));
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

describe('validateConfig (schema.ts, extra)', () => {
  it('reports an error when sync is not an object', () => {
    const config = { sync: 'nope' } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'sync', message: 'sync must be an object' }),
      ]),
    );
  });

  it('reports an error when transform is not an object', () => {
    const config = { transform: 42 } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'transform', message: 'transform must be an object' }),
      ]),
    );
  });

  it('reports an error when paths is not an object', () => {
    const config = { paths: 'nope' } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'paths', message: 'paths must be an object' }),
      ]),
    );
  });

  it('reports an error when paths.agents is not a string', () => {
    const config = { paths: { agents: 123 } } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'paths.agents',
          message: 'paths.agents must be a string',
        }),
      ]),
    );
  });

  it('reports an error when paths.skills is not a string', () => {
    const config = { paths: { skills: false } } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'paths.skills',
          message: 'paths.skills must be a string',
        }),
      ]),
    );
  });

  it('reports an error when transform.preserveComments is not a boolean', () => {
    const config = { transform: { preserveComments: 'yes' } } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'transform.preserveComments',
          message: 'transform.preserveComments must be a boolean',
        }),
      ]),
    );
  });
});

describe('loadConfig (loader.ts, extra)', () => {
  const originalCwd = process.cwd();

  // loadConfig reads process.cwd() via getParentProjectRoot(), so we move the
  // working directory into a temp dir for the duration of these tests.
  beforeEach(() => {
    process.chdir(makeTempDir());
  });

  afterEach(() => {
    process.chdir(originalCwd);
  });

  it('loads a valid config file and returns the resolved targets', () => {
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

  it('throws a ConfigError when the config file contains invalid JSON', () => {
    fs.writeFileSync(path.join(process.cwd(), 'agentic-toolbox.json'), '{ not json ');

    expect(() => loadConfig()).toThrow(ConfigError);

    try {
      loadConfig();
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError);
      expect((error as ConfigError).code).toBe(ConfigErrorCode.CONFIG_INVALID_JSON);
    }
  });

  it('falls back to auto-discovery and resolves the claude target', () => {
    fs.writeFileSync(path.join(process.cwd(), 'claude.json'), '{}');

    const loaded = loadConfig();

    expect(loaded.targets).toEqual(['claude']);
    expect(loaded.resolvedTargets).toEqual(['claude']);
  });
});