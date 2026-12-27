// Tests for the Document-based YAML frontmatter utilities absorbed into
// src/targets/base-target/frontmatter.ts.
import { describe, it, expect } from 'vitest';
import { parseDocument } from 'yaml';
import {
  extractFrontmatterDelimiters,
  parseFrontmatterDocument,
  stringifyDocument,
  stripComments,
  reassembleFrontmatter,
} from './frontmatter';
import { ParseError } from '@utils';

describe('extractFrontmatterDelimiters', () => {
  it('null when absent', () => {
    expect(extractFrontmatterDelimiters('none')).toBeNull();
  });
  it('present', () => {
    expect(extractFrontmatterDelimiters('---\na: 1\n---\nb')).toEqual({
      opening: '---\n',
      closing: '\n---',
    });
  });
});

describe('parseFrontmatterDocument', () => {
  it('no frontmatter', () => {
    expect(parseFrontmatterDocument('plain').hasFrontmatter).toBe(false);
  });
  it('doc.errors throws ParseError', () => {
    expect(() => parseFrontmatterDocument('---\nname: [x\n---\nb')).toThrow(ParseError);
  });
  it('valid nested doc', () => {
    const r = parseFrontmatterDocument('---\nname: n\nmetadata:\n  a: 1\n---\n\n  body');
    expect(r.hasFrontmatter).toBe(true);
    expect(r.body).toBe('body');
    expect(r.doc.toJS()).toEqual({ name: 'n', metadata: { a: 1 } });
  });
});

describe('stringifyDocument', () => {
  it('round-trips a nested document', () => {
    const doc = parseDocument('name: n\nmetadata:\n  a: 1');
    const y = stringifyDocument(doc);
    expect(y).toContain('name: n');
    expect(parseDocument(y).toJS()).toEqual({ name: 'n', metadata: { a: 1 } });
  });
});

describe('stripComments', () => {
  it('removes doc-level, inline, and nested comments while keeping values/styles', () => {
    const doc = parseDocument('# header\nname: "quoted" # inline\nmeta:\n  # nested\n  a: 1\n');
    stripComments(doc);
    const out = doc.toString();
    expect(out).not.toContain('#');
    expect(out).toContain('name: "quoted"');
    expect(out).toContain('a: 1');
    expect(doc.toJS()).toEqual({ name: 'quoted', meta: { a: 1 } });
  });
});

describe('reassembleFrontmatter', () => {
  it('keeps the closing delimiter on its own line followed by a blank line', () => {
    const content = '---\nname: a\n---\n# Heading\n\nBody';
    const parsed = parseFrontmatterDocument(content);
    const delimiters = extractFrontmatterDelimiters(content)!;
    const out = reassembleFrontmatter(parsed.doc, delimiters, parsed.body);
    const lines = out.split('\n');
    const closingIdx = lines.lastIndexOf('---');
    expect(lines[closingIdx + 1]).toBe('');
    expect(lines[closingIdx + 2]).toBe('# Heading');
  });
});
