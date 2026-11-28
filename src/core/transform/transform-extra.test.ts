import { describe, it, expect } from 'vitest';
import {
  parseFrontmatter,
  stringifyFrontmatter,
  extractFrontmatterDelimiters,
  parseFrontmatterDocument,
  stringifyDocument,
} from '@/core/transform/parser.js';
import { transformAgentContent } from '@/core/transform/transform-agent.js';
import { ParseError } from '@/utils/errors/classes.js';
import type { FrontmatterData } from '@/types/index.js';

describe('parseFrontmatter (extra)', () => {
  it('throws a ParseError for invalid YAML frontmatter', () => {
    // A flow mapping that is never closed -> the `yaml` parser rejects it.
    const content = '---\nname: {unterminated: true\n---\nbody';

    expect(() => parseFrontmatter(content)).toThrow(ParseError);
  });
});

describe('stringifyFrontmatter (extra)', () => {
  it('round-trips through parseFrontmatter', () => {
    const frontmatter: FrontmatterData = {
      name: 'round-trip-agent',
      description: 'survives a stringify/parse cycle',
      tools: 'Read, Write',
    };

    const yaml = stringifyFrontmatter(frontmatter);
    const content = `---\n${yaml}---\nbody text`;

    const parsed = parseFrontmatter(content);

    expect(parsed.hasFrontmatter).toBe(true);
    expect(parsed.frontmatter).toEqual(frontmatter);
    expect(parsed.body).toBe('body text');
  });
});

describe('extractFrontmatterDelimiters (extra)', () => {
  it('returns null when the content has no frontmatter', () => {
    const content = 'just a plain body without delimiters';

    expect(extractFrontmatterDelimiters(content)).toBeNull();
  });

  it('returns the opening and closing delimiters when present', () => {
    const content = '---\nname: agent\n---\nbody';

    expect(extractFrontmatterDelimiters(content)).toEqual({
      opening: '---\n',
      closing: '\n---',
    });
  });
});

describe('parseFrontmatterDocument + stringifyDocument (extra)', () => {
  it('preserves a comment on a kept field and drops a stripped field', () => {
    const content = [
      '---',
      '# important: keep this note',
      'name: commented-agent',
      'tools: Read, Write',
      '---',
      'Agent body',
    ].join('\n');

    const parsed = parseFrontmatterDocument(content);
    expect(parsed.hasFrontmatter).toBe(true);

    // Strip the `tools` field via the Document API (preserveComments path).
    parsed.doc.delete('tools');
    const yaml = stringifyDocument(parsed.doc);

    // The comment attached to the kept `name` field survives.
    expect(yaml).toContain('# important: keep this note');
    expect(yaml).toContain('name: commented-agent');
    // The stripped field is gone.
    expect(yaml).not.toContain('tools');
  });
});

describe('transformAgentContent preserveComments (extra)', () => {
  it('keeps a comment on a retained field while stripping other fields', () => {
    const content = [
      '---',
      '# keep: this comment',
      'name: my-agent',
      'tools: Read, Write',
      '---',
      'Agent body',
    ].join('\n');

    // preserveComments=true routes through the Document-based path.
    const result = transformAgentContent(content, 'opencode', undefined, true);

    expect(result).toContain('# keep: this comment');
    expect(result).toContain('name: my-agent');
    expect(result).not.toContain('tools');
    expect(result).toContain('Agent body');
  });
});

describe('transformAgentContent (extra)', () => {
  it("returns content unchanged for the 'agents' target (empty strip fields)", () => {
    const content = [
      '---',
      'name: my-agent',
      'description: Does things',
      'tools: Read, Write',
      '---',
      'Agent body',
    ].join('\n');

    const result = transformAgentContent(content, 'agents');

    expect(result).toBe(content);
  });
});