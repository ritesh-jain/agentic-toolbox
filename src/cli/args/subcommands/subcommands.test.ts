import { describe, it, expect } from 'vitest';

import { subcommands } from './subcommands';

describe('subcommands', () => {
  it('defines the expected command names', () => {
    const names = subcommands.map((c) => c.name);
    expect(names).toEqual(['sync', 'validate', 'diff', 'init', 'doctor']);
  });

  it('every subcommand has a description, flags and a handler', () => {
    for (const cmd of subcommands) {
      expect(typeof cmd.description).toBe('string');
      expect(cmd.description.length).toBeGreaterThan(0);
      expect(Array.isArray(cmd.flags)).toBe(true);
      expect(typeof cmd.handler).toBe('function');
    }
  });

  it('exposes the doctor alias "check"', () => {
    const doctor = subcommands.find((c) => c.name === 'doctor');
    expect(doctor?.alias).toBe('check');
  });
});
