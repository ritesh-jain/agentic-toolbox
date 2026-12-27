// Edge-case branches for the frontmatter parser.
import { describe, it, expect } from 'vitest';
import {
  parseFrontmatter,
  parseFrontmatterDocument,
  extractFrontmatterDelimiters,
  stringifyFrontmatter,
} from './parser';
import { ParseError } from '@utils';

describe('parser edge cases', () => {
  it('no frontmatter', () => expect(parseFrontmatter('plain').hasFrontmatter).toBe(false));
  it('invalid YAML throws', () =>
    expect(() => parseFrontmatter('---\nname: [x\n---\nb')).toThrow(ParseError));
  it('empty block -> {}', () => expect(parseFrontmatter('---\n\n---\nb').frontmatter).toEqual({}));
  it('body trimmed', () => expect(parseFrontmatter('---\na: 1\n---\n\n  x').body).toBe('x'));
  it('doc no frontmatter', () =>
    expect(parseFrontmatterDocument('plain').hasFrontmatter).toBe(false));
  it('doc.errors throws', () =>
    expect(() => parseFrontmatterDocument('---\na: [x\n---\nb')).toThrow(ParseError));
  it('delimiters null', () => expect(extractFrontmatterDelimiters('none')).toBeNull());
  it('delimiters present', () =>
    expect(extractFrontmatterDelimiters('---\na: 1\n---\nb')).toEqual({
      opening: '---\n',
      closing: '\n---',
    }));
  it('stringify nested', () => expect(stringifyFrontmatter({ a: { b: [1, 2] } })).toContain('b:'));
  it('delimiters multi-key', () =>
    expect(extractFrontmatterDelimiters('---\na: 1\nb: 2\n---\nx')).toEqual({
      opening: '---\n',
      closing: '\n---',
    }));
  it('doc valid nested', () => {
    const r = parseFrontmatterDocument('---\na: 1\n---\n\n  b');
    expect(r.hasFrontmatter).toBe(true);
    expect(r.body).toBe('b');
  });
});
