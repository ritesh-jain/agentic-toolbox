// Extra coverage for the parser helpers, filling remaining lines/branches.
// Complements transform.test.ts / transform-extra.test.ts (which already cover
// invalid YAML, stringify round-trip, and delimiter presence). No writes here.
import { describe, it, expect } from 'vitest';
import { parseDocument } from 'yaml';
import {
  parseFrontmatter,
  stringifyFrontmatter,
  extractFrontmatterDelimiters,
  parseFrontmatterDocument,
  stringifyDocument,
} from '@/core/transform/parser.js';
import type { FrontmatterData } from '@/types/index.js';

describe('parseFrontmatter (extra)', () => {
  it('returns an empty body when frontmatter is present but there is no body', () => {
    const content = '---\nname: no-body-agent\n---\n';

    const result = parseFrontmatter(content);

    expect(result.hasFrontmatter).toBe(true);
    expect(result.frontmatter).toEqual({ name: 'no-body-agent' });
    expect(result.body).toBe('');
  });

  it('handles content that is only the empty frontmatter block', () => {
    // '---\n\n---\n' -> empty frontmatter between delimiters; parse() yields null.
    const result = parseFrontmatter('---\n\n---\n');

    expect(result.hasFrontmatter).toBe(true);
    // Empty frontmatter parses to null and is normalised to an empty object.
    expect(result.frontmatter).toEqual({});
    expect(result.body).toBe('');
  });
});

describe('stringifyFrontmatter (extra)', () => {
  it('serialises nested objects and arrays', () => {
    const frontmatter: FrontmatterData = {
      name: 'nested-agent',
      metadata: { audience: 'devs', tags: ['a', 'b'] },
      items: [1, 2, 3],
    };

    const yaml = stringifyFrontmatter(frontmatter);

    expect(yaml).toContain('name: nested-agent');
    expect(yaml).toContain('audience: devs');
    expect(yaml).toContain('tags:');
    expect(yaml).toContain('items:');
  });
});

describe('extractFrontmatterDelimiters (extra)', () => {
  it('extracts delimiters when frontmatter has multiple keys', () => {
    const content = '---\nname: multi-agent\ndescription: does many things\nmode: subagent\n---\nbody';

    expect(extractFrontmatterDelimiters(content)).toEqual({
      opening: '---\n',
      closing: '\n---',
    });
  });
});

describe('parseFrontmatterDocument (extra)', () => {
  it('reports no frontmatter and returns a document for plain content', () => {
    const content = 'plain body, no frontmatter at all';

    const result = parseFrontmatterDocument(content);

    expect(result.hasFrontmatter).toBe(false);
    expect(result.body).toBe(content);
    // A document is still produced (empty) so callers can stringify safely.
    expect(typeof result.doc.toString).toBe('function');
  });
});

describe('stringifyDocument (extra)', () => {
  it('serialises a simple document back to YAML text', () => {
    const doc = parseDocument('name: simple-agent\ndescription: a simple one');

    const yaml = stringifyDocument(doc);

    expect(yaml).toContain('name: simple-agent');
    expect(yaml).toContain('description: a simple one');
  });
});