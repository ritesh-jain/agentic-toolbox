import { describe, it, expect } from 'vitest';

import { validateConfig, createDefaultConfig } from '@/core/config/schema/schema.js';
import type { Config } from '@/types/index.js';

describe('validateConfig (schema.ts)', () => {
  it('accepts a fully valid config', () => {
    const config: Config = {
      targets: ['opencode', 'claude', 'agents'],
      agents: ['a', 'b'],
      skills: ['s'],
      sync: { incremental: true, backup: false },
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

  it('reports an error when sync.incremental is not a boolean', () => {
    const config = { sync: { incremental: 'yes' } } as unknown as Config;

    const result = validateConfig(config);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'sync.incremental' }),
      ]),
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
    expect(config.sync).toEqual({ incremental: false, backup: true, conflict: 'warn' });
    expect(config.transform).toEqual({ preserveComments: false });
    expect(config.paths).toEqual({ agents: 'agents', skills: 'skills' });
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