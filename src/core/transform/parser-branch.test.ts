// Branch-coverage tests for the YAML frontmatter parser.
// Covers every branch of parseFrontmatter, parseFrontmatterDocument,
// stringifyFrontmatter, extractFrontmatterDelimiters and stringifyDocument.
// No writes here.
import { describe, it, expect } from 'vitest';
import { parseDocument } from 'yaml';
import {
  parseFrontmatter,
  stringifyFrontmatter,
  extractFrontmatterDelimiters,
  parseFrontmatterDocument,
  stringifyDocument,
} from '@/core/transform/parser.js';
import { ParseError, ParseErrorCode } from '@/utils/errors/classes.js';
import type { FrontmatterData } from '@/types/index.js';

describe('parseFrontmatter', () => {
  it('returns hasFrontmatter false and passes body through when there is no frontmatter', () => {
    const content = 'just a body\nwith two lines';

    const result = parseFrontmatter(content);

    expect(result.hasFrontmatter).toBe(false);
    expect(result.frontmatter).toEqual({});
    expect(result.body).toBe(content);
  });

  it('throws a ParseError with YAML_PARSE_FAILED when the YAML is invalid', () => {
    const content = '---\nname: [unterminated\n---\nbody';

    try {
      parseFrontmatter(content);
      throw new Error('expected parseFrontmatter to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(ParseError);
      const parseError = error as ParseError;
      expect(parseError.code).toBe(ParseErrorCode.YAML_PARSE_FAILED);
      expect(parseError.message).toMatch(/Failed to parse YAML frontmatter/);
    }
  });

  it('normalises an empty frontmatter block to an empty object', () => {
    const content = '---\n\n---\nbody';

    const result = parseFrontmatter(content);

    expect(result.hasFrontmatter).toBe(true);
    expect(result.frontmatter).toEqual({});
    expect(result.body).toBe('body');
  });

  it('parses frontmatter and trims leading whitespace from the body', () => {
    const content = '---\nname: parsed-agent\n---\n\n   body text';

    const result = parseFrontmatter(content);

    expect(result.hasFrontmatter).toBe(true);
    expect(result.frontmatter).toEqual({ name: 'parsed-agent' });
    expect(result.body).toBe('body text');
  });
});

describe('parseFrontmatterDocument', () => {
  it('reports hasFrontmatter false and returns an empty document when there is none', () => {
    const content = 'plain body without frontmatter';

    const result = parseFrontmatterDocument(content);

    expect(result.hasFrontmatter).toBe(false);
    expect(result.body).toBe(content);
    expect(typeof result.doc.toString).toBe('function');
  });

  it('throws a ParseError when the document reports errors', () => {
    const content = '---\nname: [unterminated\n---\nbody';

    try {
      parseFrontmatterDocument(content);
      throw new Error('expected parseFrontmatterDocument to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(ParseError);
      const parseError = error as ParseError;
      expect(parseError.code).toBe(ParseErrorCode.YAML_PARSE_FAILED);
      expect(parseError.message).toMatch(/Failed to parse YAML frontmatter/);
    }
  });

  it('parses a valid document and trims the body', () => {
    const content = '---\nname: doc-agent\n---\n\nbody here';

    const result = parseFrontmatterDocument(content);

    expect(result.hasFrontmatter).toBe(true);
    expect(result.body).toBe('body here');
    expect(result.doc.toJS()).toEqual({ name: 'doc-agent' });
  });
});

describe('stringifyDocument', () => {
  it('serialises a simple document back to YAML text', () => {
    const doc = parseDocument('name: simple-agent\nmode: subagent');

    const yaml = stringifyDocument(doc);

    expect(yaml).toContain('name: simple-agent');
    expect(yaml).toContain('mode: subagent');
  });
});

describe('extractFrontmatterDelimiters', () => {
  it('returns null when there is no frontmatter', () => {
    expect(extractFrontmatterDelimiters('no frontmatter here')).toBeNull();
  });

  it('returns opening and closing delimiters when frontmatter is present', () => {
    const content = '---\nname: delim-agent\n---\nbody';

    expect(extractFrontmatterDelimiters(content)).toEqual({
      opening: '---\n',
      closing: '\n---',
    });
  });
});

describe('stringifyFrontmatter', () => {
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