import { describe, it, expect } from 'vitest';

import { printHelp } from './print-help.js';

describe('printHelp', () => {
  it('prints global help without throwing', () => {
    expect(() => printHelp()).not.toThrow();
  });

  it('prints command help for a known command without throwing', () => {
    expect(() => printHelp('sync')).not.toThrow();
  });

  it('falls back to global help for an unknown command without throwing', () => {
    expect(() => printHelp('bogus')).not.toThrow();
  });
});