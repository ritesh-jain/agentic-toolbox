import { describe, it, expect } from 'vitest';

import { validateConfig, createDefaultConfig, migrateConfig, CURRENT_CONFIG_VERSION } from '@/core/config/schema/schema.js';
import type { Config } from '@/types/index.js';

describe('validateConfig (schema.ts)', () => {
  it('accepts a fully valid config', () => {
    const config: Config = {
      targets: ['opencode', 'claude', 'agents'],
      agents: ['a', 'b'],
      skills: ['s'],
      sync: { backup: false, conflict: 'warn' },
      transform: { preserveComments: true },
      paths: { agents: 'agents', skills: 'skills' },
    };

    const result = validateConfig(config);

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('accepts an empty object', () => {
    const result = validateConfig({});

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('reports an error for an unknown target', () => {
    const config = { targets: ['bogus'] } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'targets', value: 'bogus' }),
      ]),
    );
  });

  it('reports an error when targets is not an array', () => {
    const config = { targets: 'opencode' } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'targets', message: 'targets must be an array' }),
      ]),
    );
  });

  it('reports an error when sync.conflict is invalid', () => {
    const config = { sync: { conflict: 'nope' } } as unknown as Config;
    const result = validateConfig(config);
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'sync.conflict' })]),
    );
  });

  it('reports an error when agents is not an array of strings', () => {
    const config = { agents: [1, 2] } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'agents', message: 'agents must be an array of strings' }),
      ]),
    );
  });

  it('accepts a valid version and rejects unsupported ones', () => {
    expect(validateConfig({ version: CURRENT_CONFIG_VERSION }).valid).toBe(true);
    // Missing version is allowed (legacy configs).
    expect(validateConfig({}).valid).toBe(true);

    for (const bad of [0, -1, 1.5, '1']) {
      const result = validateConfig({ version: bad } as unknown as Config);
      expect(result.valid).toBe(false);
      expect(result.errors).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'version' })]),
      );
    }
  });

  it('rejects a config newer than the supported version', () => {
    const result = validateConfig({ version: CURRENT_CONFIG_VERSION + 1 });

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'version', message: expect.stringContaining('newer') }),
      ]),
    );
  });

  it('reports an error for an unknown config field', () => {
    const config = { mystery: true } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'mystery', message: 'Unknown config field: mystery' }),
      ]),
    );
  });

  it('accumulates multiple errors', () => {
    const config = {
      targets: ['bogus'],
      transform: { preserveComments: 'nope' },
      extra: 1,
    } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    const fields = result.errors.map(e => e.field);
    expect(fields).toEqual(expect.arrayContaining(['targets', 'transform.preserveComments', 'extra']));
  });
});

describe('createDefaultConfig (schema.ts)', () => {
  it('returns a valid default config', () => {
    const config = createDefaultConfig();

    expect(config.targets).toEqual(['agents']);
    expect(config.agents).toEqual([]);
    expect(config.skills).toEqual([]);
    expect(config.sync).toEqual({ backup: true, conflict: 'warn' });
    expect(config.transform).toEqual({ preserveComments: false });
    expect(config.paths).toEqual({ agents: 'agents', skills: 'skills', manifest: '.agentic-toolbox' });
    expect(config.version).toBe(CURRENT_CONFIG_VERSION);
  });

  it('produces a config that passes validation', () => {
    const result = validateConfig(createDefaultConfig());

    expect(result.valid).toBe(true);
  });

  it('returns a fresh object each call (no shared reference)', () => {
    const a = createDefaultConfig();
    const b = createDefaultConfig();

    expect(a).not.toBe(b);
    expect(a.sync).not.toBe(b.sync);
  });
});

describe('migrateConfig (schema.ts)', () => {
  it('is an identity migration at the current version', () => {
    const config: Config = { version: 1, targets: ['opencode'] };

    expect(migrateConfig(config)).toEqual(config);
    expect(migrateConfig(config)).toBe(config);
  });
});