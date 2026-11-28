import { describe, it, expect } from 'vitest';

import { generateGlobalHelp, generateCommandHelp } from './templates.js';

describe('generateGlobalHelp', () => {
  it('contains the key sections', () => {
    const help = generateGlobalHelp();
    expect(help).toContain('Usage');
    expect(help).toContain('Global Options');
    expect(help).toContain('Commands');
    expect(help).toContain('Examples');
  });

  it('lists every subcommand name', () => {
    const help = generateGlobalHelp();
    for (const name of ['sync', 'validate', 'diff', 'init', 'doctor']) {
      expect(help).toContain(name);
    }
  });
});

describe('generateCommandHelp', () => {
  it('renders help for a known command', () => {
    const help = generateCommandHelp('sync');
    expect(help).toContain('agentic-toolbox sync');
    expect(help).toContain('Usage');
    expect(help).toContain('Options');
    expect(help).toContain('--dryRun');
  });

  it('reports an unknown command', () => {
    const help = generateCommandHelp('bogus');
    expect(help).toBe('Unknown command: bogus');
  });
});