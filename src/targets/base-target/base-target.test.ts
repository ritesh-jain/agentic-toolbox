// Contract tests for BaseTarget.transform (the single OOP whitelist path shared
// by sync and diff). Guards the closing-delimiter invariant and both
// preserveComments modes.
import { describe, it, expect } from 'vitest';

import { AgentsTarget, ClaudeTarget, OpenCodeTarget } from '@targets';

describe('BaseTarget.transform (single Document path)', () => {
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

  it('strips comments by default (preserveComments=false) without canonicalizing styles', () => {
    const src = [
      '---',
      '# top comment',
      'name: "my-agent" # inline',
      'description: >',
      '  Does things',
      'tools: Read, Write',
      '---',
      '',
      '# Heading',
    ].join('\n');
    const out = new OpenCodeTarget().transform(src);
    expect(out).not.toContain('# top comment');
    expect(out).not.toContain('inline');
    expect(out).toContain('name: "my-agent"');
    expect(out).toContain('description: >');
    expect(out).not.toContain('tools');
    expect(out).toContain('\n---\n\n# Heading');
  });

  it('preserves comments when preserveComments=true while still filtering fields', () => {
    const src = [
      '---',
      '# top comment',
      'name: my-agent # inline',
      'temperature: 0.7',
      'tools: Read, Write',
      '---',
      '',
      '# Heading',
    ].join('\n');
    const out = new ClaudeTarget().transform(src, { preserveComments: true });
    expect(out).toContain('# top comment');
    expect(out).toContain('# inline');
    expect(out).toContain('tools: Read, Write'); // whitelisted for claude
    expect(out).not.toContain('temperature'); // opencode-only field
    expect(out).toContain('\n---\n\n# Heading');
  });

  it('exposes layout and discovery markers per target', () => {
    expect(new OpenCodeTarget().discoveryMarkers).toEqual(['opencode.json']);
    expect(new ClaudeTarget().discoveryMarkers).toEqual(['claude.json', '.clauderc']);
    expect(new AgentsTarget().discoveryMarkers).toEqual([]);
    expect(new OpenCodeTarget().agentsDir).toBe('agents');
    expect(new OpenCodeTarget().skillsDir).toBe('skills');
  });
});
