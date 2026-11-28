import { describe, it, expect } from 'vitest';
import { parseFrontmatter } from '@/core/transform/parser/parser.js';
import { stripFields } from '@/core/transform/stripper/stripper.js';
import { reassembleContent } from '@/core/transform/reassembler/reassembler.js';
import { transformAgentContent } from '@/core/transform/transform-agent/transform-agent.js';
import { ParseError } from '@/utils/errors/classes.js';

describe('parseFrontmatter', () => {
  it('parses valid frontmatter and returns fields plus body', () => {
    const content = '---\nname: test-agent\ndescription: A test agent\n---\n\nHello body';

    const result = parseFrontmatter(content);

    expect(result.hasFrontmatter).toBe(true);
    expect(result.frontmatter).toEqual({
      name: 'test-agent',
      description: 'A test agent',
    });
    // Leading blank line after the closing delimiter is trimmed.
    expect(result.body).toBe('Hello body');
  });

  it('reports no frontmatter when the document has none', () => {
    const content = 'Just some plain body text';

    const result = parseFrontmatter(content);

    expect(result.hasFrontmatter).toBe(false);
    expect(result.frontmatter).toEqual({});
    expect(result.body).toBe(content);
  });

  it('throws a ParseError for invalid YAML frontmatter', () => {
    // Unterminated double-quoted scalar -> the `yaml` parser rejects it.
    const content = '---\nname: "unterminated\n---\nbody';

    expect(() => parseFrontmatter(content)).toThrow(ParseError);
  });
});

describe('stripFields', () => {
  it('removes the listed fields and keeps the rest', () => {
    const frontmatter = {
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

  it('leaves frontmatter untouched when the field is absent', () => {
    const frontmatter = { name: 'agent' };

    const result = stripFields(frontmatter, ['tools']);

    expect(result).toEqual({ name: 'agent' });
  });

  it('does not mutate the original object', () => {
    const frontmatter = { name: 'agent', tools: 'Read' };

    stripFields(frontmatter, ['tools']);

    expect(frontmatter).toHaveProperty('tools');
  });
});

describe('reassembleContent', () => {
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

  it('returns the original content unchanged when there is no frontmatter', () => {
    const content = 'plain body only';

    const parsed = parseFrontmatter(content);
    const reassembled = reassembleContent(parsed, content);

    expect(reassembled).toBe(content);
  });
});

describe('transformAgentContent', () => {
  const content = [
    '---',
    'name: my-agent',
    'description: Does things',
    'tools: Read, Write',
    '---',
    'Agent body',
  ].join('\n');

  it("strips Claude-only fields for the 'opencode' target and keeps others", () => {
    const result = transformAgentContent(content, 'opencode');
    const parsed = parseFrontmatter(result);

    expect(parsed.frontmatter).not.toHaveProperty('tools');
    expect(parsed.frontmatter).toMatchObject({
      name: 'my-agent',
      description: 'Does things',
    });
    expect(parsed.body).toBe('Agent body');
  });

  it("returns content unchanged for the 'agents' target (no strip fields)", () => {
    const result = transformAgentContent(content, 'agents');

    expect(result).toBe(content);
  });

  it('preserveComments=true keeps comments while stripping fields', () => {
    const src = ['---', '# keep: this', 'name: my-agent', 'tools: Read, Write', '---', 'Agent body'].join('\n');
    const result = transformAgentContent(src, 'opencode', undefined, true);
    expect(result).toContain('# keep: this');
    expect(result).toContain('name: my-agent');
    expect(result).not.toContain('tools');
    expect(result).toContain('Agent body');
  });
});