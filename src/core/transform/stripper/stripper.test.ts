import { describe, it, expect } from 'vitest';

import { stripFields } from '@/core/transform/stripper/stripper.js';
import type { FrontmatterData } from '@/types/index.js';

describe('stripFields (stripper.ts)', () => {
  it('removes the listed fields and keeps the rest', () => {
    const frontmatter: FrontmatterData = {
      name: 'agent',
      tools: 'Read, Write',
      description: 'does things',
    };

    const result = stripFields(frontmatter, ['tools']);

    expect(result).toEqual({
      name: 'agent',
      description: 'does things',
    });
    expect(result).not.toHaveProperty('tools');
  });

  it('keeps all fields when the strip list is empty', () => {
    const frontmatter: FrontmatterData = { name: 'agent', tools: 'Read' };

    const result = stripFields(frontmatter, []);

    expect(result).toEqual({ name: 'agent', tools: 'Read' });
  });

  it('keeps frontmatter untouched when the field is absent', () => {
    const frontmatter: FrontmatterData = { name: 'agent' };

    const result = stripFields(frontmatter, ['tools']);

    expect(result).toEqual({ name: 'agent' });
  });

  it('strips multiple fields at once', () => {
    const frontmatter: FrontmatterData = {
      name: 'agent',
      tools: 'Read',
      permission: 'allow',
      temperature: 0.7,
    };

    const result = stripFields(frontmatter, ['tools', 'temperature']);

    expect(result).toEqual({ name: 'agent', permission: 'allow' });
  });

  it('does not mutate the original object', () => {
    const frontmatter: FrontmatterData = { name: 'agent', tools: 'Read' };

    stripFields(frontmatter, ['tools']);

    expect(frontmatter).toHaveProperty('tools');
    expect(frontmatter).toEqual({ name: 'agent', tools: 'Read' });
  });
});