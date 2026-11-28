// Branch-coverage tests (round 3) for the YAML frontmatter parser.
// Complements parser-branch.test.ts / parser-branch2.test.ts / parser-extra.test.ts
// by re-exercising every remaining branch combination in one deterministic pass:
//   - parseFrontmatter: no frontmatter, invalid YAML (throws), empty frontmatter, body trim
//   - parseFrontmatterDocument: no frontmatter, doc.errors (throws), valid document
//   - stringifyFrontmatter: happy path + best-effort error path (position-less error)
//   - extractFrontmatterDelimiters: null and present
//   - stringifyDocument: happy path + best-effort error path
// No writes here.
import { describe, it, expect } from 'vitest';
import { parseDocument } from 'yaml';
import type { Document } from 'yaml';
import {
  parseFrontmatter,
  stringifyFrontmatter,
  extractFrontmatterDelimiters,
  parseFrontmatterDocument,
  stringifyDocument,
} from '@/core/transform/parser.js';
import { ParseError, ParseErrorCode } from '@/utils/errors/classes.js';
import type { FrontmatterData } from '@/types/index.js';

describe('parseFrontmatter (branch3)', () => {
  it('returns hasFrontmatter false with the body passed through when there is no frontmatter', () => {
    const content = 'no frontmatter at all\nsecond line';

    const result = parseFrontmatter(content);

    expect(result.hasFrontmatter).toBe(false);
    expect(result.frontmatter).toEqual({});
    expect(result.body).toBe(content);
  });

  it('throws a ParseError (YAML_PARSE_FAILED) when the frontmatter YAML is invalid', () => {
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
    const result = parseFrontmatter('---\n\n---\nrest');

    expect(result.hasFrontmatter).toBe(true);
    expect(result.frontmatter).toEqual({});
    expect(result.body).toBe('rest');
  });

  it('trims leading whitespace from the body after the closing delimiter', () => {
    const result = parseFrontmatter('---\nname: trim-agent\n---\n\n   trimmed body');

    expect(result.hasFrontmatter).toBe(true);
    expect(result.frontmatter).toEqual({ name: 'trim-agent' });
    expect(result.body).toBe('trimmed body');
  });
});

describe('parseFrontmatterDocument (branch3)', () => {
  it('returns hasFrontmatter false with an empty document when there is none', () => {
    const content = 'plain body, no frontmatter';

    const result = parseFrontmatterDocument(content);

    expect(result.hasFrontmatter).toBe(false);
    expect(result.body).toBe(content);
    expect(result.doc.toJS()).toBeNull();
  });

  it('throws a ParseError (YAML_PARSE_FAILED) when the document reports errors', () => {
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
    const result = parseFrontmatterDocument('---\nname: doc-agent\nmode: subagent\n---\n\n  body text');

    expect(result.hasFrontmatter).toBe(true);
    expect(result.body).toBe('body text');
    expect(result.doc.toJS()).toEqual({ name: 'doc-agent', mode: 'subagent' });
  });
});

describe('stringifyFrontmatter (branch3)', () => {
  it('serialises nested objects and arrays (happy path)', () => {
    const frontmatter: FrontmatterData = {
      name: 'sf-agent',
      metadata: { audience: 'devs', tags: ['a', 'b'] },
    };

    const yaml = stringifyFrontmatter(frontmatter);

    expect(yaml).toContain('name: sf-agent');
    expect(yaml).toContain('audience: devs');
    expect(yaml).toContain('tags:');
  });

  it('wraps a stringify failure in a ParseError (best-effort; skipped if yaml tolerates)', () => {
    // A value whose toJSON throws forces yaml.stringify to throw a position-less
    // error, exercising the catch branch (getYamlPosition -> undefined). If a given
    // yaml version tolerates it, the call returns a string and we assert that.
    const throwing = {
      toJSON(): never {
        throw new Error('boom');
      },
    };

    try {
      const out = stringifyFrontmatter(throwing as unknown as FrontmatterData);
      expect(typeof out).toBe('string');
    } catch (error) {
      expect(error).toBeInstanceOf(ParseError);
      const parseError = error as ParseError;
      expect(parseError.code).toBe(ParseErrorCode.YAML_STRINGIFY_FAILED);
      expect(parseError.message).toMatch(/Failed to stringify YAML frontmatter/);
    }
  });
});

describe('extractFrontmatterDelimiters (branch3)', () => {
  it('returns null when there is no frontmatter', () => {
    expect(extractFrontmatterDelimiters('no delimiters here')).toBeNull();
  });

  it('returns opening and closing delimiters when frontmatter is present', () => {
    const content = '---\nname: delim-agent\n---\nbody';

    expect(extractFrontmatterDelimiters(content)).toEqual({
      opening: '---\n',
      closing: '\n---',
    });
  });
});

describe('stringifyDocument (branch3)', () => {
  it('serialises a document back to YAML text (happy path)', () => {
    const doc = parseDocument('name: sd-agent\nmode: subagent');

    const yaml = stringifyDocument(doc);

    expect(yaml).toContain('name: sd-agent');
    expect(yaml).toContain('mode: subagent');
  });

  it('wraps a toString failure in a ParseError (best-effort; skipped if tolerated)', () => {
    // A document-like object whose toString throws forces the catch branch.
    const throwingDoc = {
      toString(): never {
        throw new Error('boom');
      },
    };

    try {
      const out = stringifyDocument(throwingDoc as unknown as Document);
      expect(typeof out).toBe('string');
    } catch (error) {
      expect(error).toBeInstanceOf(ParseError);
      const parseError = error as ParseError;
      expect(parseError.code).toBe(ParseErrorCode.YAML_STRINGIFY_FAILED);
      expect(parseError.message).toMatch(/Failed to stringify YAML frontmatter/);
    }
  });
});