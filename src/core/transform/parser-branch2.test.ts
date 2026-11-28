// Branch-coverage tests (round 2) for the YAML frontmatter parser.
// Complements parser-branch.test.ts / parser-extra.test.ts by exercising the
// remaining line/branch combinations:
//   - parseFrontmatter: frontmatter present but an empty body
//   - parseFrontmatter: content that is only the delimiter pair
//   - stringifyFrontmatter: error path (best-effort; skipped if yaml tolerates)
//   - extractFrontmatterDelimiters: frontmatter with multiple keys
//   - parseFrontmatterDocument: valid document with nested structures
//   - stringifyDocument: round-trip of a nested document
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

describe('parseFrontmatter (branch2)', () => {
  it('returns an empty body when frontmatter is present but the body is empty', () => {
    const content = '---\nname: empty-body-agent\n---\n';

    const result = parseFrontmatter(content);

    expect(result.hasFrontmatter).toBe(true);
    expect(result.frontmatter).toEqual({ name: 'empty-body-agent' });
    expect(result.body).toBe('');
  });

  it('handles content that is only the delimiter pair with nothing between', () => {
    // '---\n\n---' -> empty frontmatter block; parse() yields null -> {}.
    const result = parseFrontmatter('---\n\n---');

    expect(result.hasFrontmatter).toBe(true);
    expect(result.frontmatter).toEqual({});
    expect(result.body).toBe('');
  });
});

describe('stringifyFrontmatter (branch2)', () => {
  it('wraps a stringify failure in a ParseError (skipped if yaml tolerates the value)', () => {
    // A value whose toJSON throws forces yaml.stringify to throw, exercising the
    // catch branch. If a given yaml version tolerates it, the call returns a
    // string and the assertions simply do not run (branch may be unreachable).
    const throwing = {
      toJSON(): never {
        throw new Error('boom');
      },
    };

    try {
      const out = stringifyFrontmatter(throwing as unknown as FrontmatterData);
      // Tolerated: nothing to assert beyond it being a string.
      expect(typeof out).toBe('string');
    } catch (error) {
      expect(error).toBeInstanceOf(ParseError);
      const parseError = error as ParseError;
      expect(parseError.code).toBe(ParseErrorCode.YAML_STRINGIFY_FAILED);
      expect(parseError.message).toMatch(/Failed to stringify YAML frontmatter/);
    }
  });
});

describe('extractFrontmatterDelimiters (branch2)', () => {
  it('extracts delimiters when the frontmatter has multiple keys', () => {
    const content =
      '---\nname: multi-key-agent\ndescription: several keys here\nmode: subagent\n---\nbody';

    expect(extractFrontmatterDelimiters(content)).toEqual({
      opening: '---\n',
      closing: '\n---',
    });
  });
});

describe('parseFrontmatterDocument (branch2)', () => {
  it('parses a valid document with nested structures and trims the body', () => {
    const content =
      '---\nname: nested-doc-agent\nmetadata:\n  audience: devs\n  tags:\n    - a\n    - b\n---\n\n   nested body';

    const result = parseFrontmatterDocument(content);

    expect(result.hasFrontmatter).toBe(true);
    expect(result.body).toBe('nested body');
    expect(result.doc.toJS()).toEqual({
      name: 'nested-doc-agent',
      metadata: { audience: 'devs', tags: ['a', 'b'] },
    });
  });
});

describe('stringifyDocument (branch2)', () => {
  it('round-trips a nested document back to YAML text', () => {
    const doc = parseDocument(
      'name: nested-roundtrip\nmetadata:\n  audience: devs\n  tags:\n    - a\n    - b'
    );

    const yaml = stringifyDocument(doc);

    expect(yaml).toContain('name: nested-roundtrip');
    expect(yaml).toContain('audience: devs');
    expect(yaml).toContain('tags:');
    // Reparsing the output yields the same logical structure.
    expect(parseDocument(yaml).toJS()).toEqual({
      name: 'nested-roundtrip',
      metadata: { audience: 'devs', tags: ['a', 'b'] },
    });
  });
});