import { describe, it, expect } from 'vitest';

import { reassembleContent } from '@/core/transform/reassembler/reassembler.js';
import { parseFrontmatter } from '@/core/transform/parser/parser.js';

describe('reassembleContent (reassembler.ts)', () => {
  it('round-trips frontmatter and body', () => {
    const content = '---\nname: test-agent\ndescription: A test\n---\n\nBody line';

    const parsed = parseFrontmatter(content);
    const reassembled = reassembleContent(parsed, content);
    const reparsed = parseFrontmatter(reassembled);

    expect(reparsed.hasFrontmatter).toBe(true);
    expect(reparsed.frontmatter).toEqual({
      name: 'test-agent',
      description: 'A test',
    });
    expect(reparsed.body).toBe('Body line');
  });

  it('reassembles with updated (stripped) frontmatter', () => {
    const content = '---\nname: test-agent\ntools: Read\n---\n\nBody';

    const parsed = parseFrontmatter(content);
    const reassembled = reassembleContent(
      { ...parsed, frontmatter: { name: 'test-agent' } },
      content,
    );
    const reparsed = parseFrontmatter(reassembled);

    expect(reparsed.frontmatter).toEqual({ name: 'test-agent' });
    expect(reparsed.body).toBe('Body');
  });

  it('returns the original content unchanged when there is no frontmatter', () => {
    const content = 'plain body only';

    const parsed = parseFrontmatter(content);
    const reassembled = reassembleContent(parsed, content);

    expect(reassembled).toBe(content);
  });

  it('returns the original content unchanged when delimiters are missing despite hasFrontmatter', () => {
    // hasFrontmatter=true but no real delimiters in originalContent.
    const originalContent = 'no delimiters here';
    const parsed = {
      frontmatter: { name: 'x' },
      body: 'body',
      hasFrontmatter: true,
    };

    const reassembled = reassembleContent(parsed, originalContent);

    expect(reassembled).toBe(originalContent);
  });
});