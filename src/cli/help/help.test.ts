import { describe, it, expect } from 'vitest';

import { generateGlobalHelp, generateCommandHelp } from '@/cli/help/templates.js';
import { printHelp } from '@/cli/help/print-help.js';

describe('help templates', () => {
  it('generateGlobalHelp contains key sections', () => {
    const help = generateGlobalHelp();
    expect(help).toContain('Usage');
    expect(help).toContain('Commands');
    expect(help).toContain('sync');
  });

  it('generateCommandHelp renders a known command', () => {
    const help = generateCommandHelp('sync');
    expect(help).toContain('sync');
    expect(help).toContain('Options');
  });

  it('generateCommandHelp reports an unknown command', () => {
    const help = generateCommandHelp('bogus');
    expect(help).toContain('Unknown command');
  });
});

describe('printHelp', () => {
  it('prints global help without throwing', () => {
    expect(() => printHelp()).not.toThrow();
  });

  it('prints command help without throwing', () => {
    expect(() => printHelp('sync')).not.toThrow();
  });
});