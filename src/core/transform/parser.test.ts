// Frontmatter parser tests (consolidated).
import { describe, it, expect } from 'vitest';
import { parseDocument } from 'yaml';
import {
  parseFrontmatter,
  stringifyFrontmatter,
  extractFrontmatterDelimiters,
  parseFrontmatterDocument,
  stringifyDocument,
} from './parser.js';
import { ParseError } from '@/utils/errors/classes.js';
import type { FrontmatterData } from '@/types/index.js';

describe('parseFrontmatter', () => {
  it('parses valid frontmatter + trims body', () => {
    const r = parseFrontmatter('---\nname: a\n---\n\n   body');
    expect(r.hasFrontmatter).toBe(true);
    expect(r.frontmatter).toEqual({ name: 'a' });
    expect(r.body).toBe('body');
  });
  it('no frontmatter', () => {
    expect(parseFrontmatter('plain').hasFrontmatter).toBe(false);
  });
  it('invalid YAML throws ParseError', () => {
    expect(() => parseFrontmatter('---\nname: [x\n---\nb')).toThrow(ParseError);
  });
  it('empty frontmatter block -> {}', () => {
    expect(parseFrontmatter('---\n\n---\nbody').frontmatter).toEqual({});
  });
  it('frontmatter present but empty body', () => {
    const r = parseFrontmatter('---\nname: x\n---\n');
    expect(r.hasFrontmatter).toBe(true);
    expect(r.body).toBe('');
  });
});

describe('stringifyFrontmatter', () => {
  it('serialises nested objects/arrays', () => {
    const y = stringifyFrontmatter({ name: 'n', metadata: { tags: ['a', 'b'] } } as FrontmatterData);
    expect(y).toContain('name: n');
    expect(y).toContain('tags:');
  });
});

describe('extractFrontmatterDelimiters', () => {
  it('null when absent', () => {
    expect(extractFrontmatterDelimiters('none')).toBeNull();
  });
  it('present', () => {
    expect(extractFrontmatterDelimiters('---\na: 1\n---\nb')).toEqual({ opening: '---\n', closing: '\n---' });
  });
});

describe('parseFrontmatterDocument', () => {
  it('no frontmatter', () => {
    expect(parseFrontmatterDocument('plain').hasFrontmatter).toBe(false);
  });
  it('doc.errors throws', () => {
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