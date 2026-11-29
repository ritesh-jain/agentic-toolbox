import { describe, it, expect } from 'vitest';

import { flags } from './flags';

describe('flags', () => {
  it('defines the expected flag names', () => {
    const names = flags.map((f) => f.name);
    expect(names).toEqual(
      expect.arrayContaining([
        'config',
        'dryRun',
        'verbose',
        'help',
        'version',
        'targets',
        'quiet',
        'json',
        'conflict',
      ]),
    );
    expect(names).toHaveLength(9);
  });

  it('every flag has a name, description and valid type', () => {
    const validTypes = new Set(['boolean', 'string', 'string[]']);
    for (const flag of flags) {
      expect(typeof flag.name).toBe('string');
      expect(flag.name.length).toBeGreaterThan(0);
      expect(typeof flag.description).toBe('string');
      expect(validTypes.has(flag.type)).toBe(true);
    }
  });

  it('exposes aliases for the documented short flags', () => {
    const byName = new Map(flags.map((f) => [f.name, f.alias]));
    expect(byName.get('config')).toBe('c');
    expect(byName.get('dryRun')).toBe('d');
    expect(byName.get('verbose')).toBe('v');
    expect(byName.get('help')).toBe('h');
    expect(byName.get('version')).toBe('V');
    expect(byName.get('targets')).toBe('t');
    expect(byName.get('quiet')).toBe('q');
  });
});
