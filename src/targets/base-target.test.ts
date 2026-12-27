// Regression tests for BaseTarget.transform (the OOP whitelist transform used
// by the sync engine). Guards against the closing frontmatter delimiter being
// glued to the first body line ("---body").
import { describe, it, expect } from 'vitest';

import { OpenCodeTarget } from './opencode/opencode.target';
import { AgentsTarget } from './agents/agents.target';

describe('BaseTarget.transform (OOP whitelist path)', () => {
  const content = [
    '---',
    'name: my-agent',
    'description: Does things',
    'color: blue',
    'tools: Read, Write',
    '---',
    '# Heading',
    '',
    'Body',
  ].join('\n');

  it('keeps the closing delimiter on its own line (no "---# Heading" glue)', () => {
    const out = new OpenCodeTarget().transform(content);
    const lines = out.split('\n');

    expect(lines).toContain('---');
    expect(lines.some((l) => l.startsWith('---') && l.length > 3)).toBe(false);
    const closingIdx = lines.lastIndexOf('---');
    expect(lines[closingIdx + 1]).toBe('');
    expect(lines[closingIdx + 2]).toBe('# Heading');
  });

  it('whitelists includeFields and drops the rest (opencode)', () => {
    const out = new OpenCodeTarget().transform(content);

    expect(out).toContain('name: my-agent');
    expect(out).toContain('color: blue'); // whitelisted for opencode
    expect(out).not.toContain('tools'); // not in includeFields
  });

  it('passes content through unchanged for a target with an empty whitelist', () => {
    const out = new AgentsTarget().transform(content);
    expect(out).toBe(content);
  });
});
