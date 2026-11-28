import { describe, it, expect } from 'vitest';
import { parseFrontmatter, parseFrontmatterDocument, extractFrontmatterDelimiters, stringifyFrontmatter } from './parser.js';
import { ParseError } from '@/utils/errors/classes.js';

describe('parser extra branches', () => {
  it('no frontmatter', () => {
    expect(parseFrontmatter('plain body').hasFrontmatter).toBe(false);
  });
  it('invalid YAML throws ParseError', () => {
    expect(() => parseFrontmatter('---\nname: [x\n---\nbody')).toThrow(ParseError);
  });
  it('empty frontmatter block -> {}', () => {
    expect(parseFrontmatter('---\n\n---\nbody').frontmatter).toEqual({});
  });
  it('parseFrontmatterDocument no frontmatter', () => {
    expect(parseFrontmatterDocument('plain').hasFrontmatter).toBe(false);
  });
  it('parseFrontmatterDocument doc.errors throws', () => {
    expect(() => parseFrontmatterDocument('---\nname: [x\n---\nb')).toThrow(ParseError);
  });
  it('extractFrontmatterDelimiters null + present', () => {
    expect(extractFrontmatterDelimiters('none')).toBeNull();
    expect(extractFrontmatterDelimiters('---\na: 1\n---\nb')).toEqual({ opening: '---\n', closing: '\n---' });
  });
  it('stringifyFrontmatter nested', () => {
    expect(stringifyFrontmatter({ a: { b: [1, 2] } })).toContain('b:');
  });
});