import { describe, it, expect } from 'vitest';

import { defaultTransformPipeline } from '@/core/transform/pipeline/pipeline.js';
import { parseFrontmatter, stringifyFrontmatter } from '@/core/transform/parser/parser.js';
import { stripFields } from '@/core/transform/stripper/stripper.js';
import { reassembleContent } from '@/core/transform/reassembler/reassembler.js';

describe('defaultTransformPipeline (pipeline.ts)', () => {
  it('wires parse to parseFrontmatter', () => {
    expect(defaultTransformPipeline.parse).toBe(parseFrontmatter);
  });

  it('wires strip to stripFields', () => {
    expect(defaultTransformPipeline.strip).toBe(stripFields);
  });

  it('wires reassemble to reassembleContent', () => {
    expect(defaultTransformPipeline.reassemble).toBe(reassembleContent);
  });

  it('exposes a working parse stage', () => {
    const parsed = defaultTransformPipeline.parse('---\nname: a\n---\nbody');

    expect(parsed.hasFrontmatter).toBe(true);
    expect(parsed.frontmatter).toEqual({ name: 'a' });
    expect(parsed.body).toBe('body');
  });

  it('exposes a working strip stage', () => {
    const stripped = defaultTransformPipeline.strip({ name: 'a', tools: 'Read' }, ['tools']);

    expect(stripped).toEqual({ name: 'a' });
  });

  it('exposes a working reassemble stage that round-trips', () => {
    const content = '---\nname: a\n---\n\nbody';
    const parsed = defaultTransformPipeline.parse(content);
    const out = defaultTransformPipeline.reassemble(parsed, content);
    const reparsed = defaultTransformPipeline.parse(out);

    expect(reparsed.frontmatter).toEqual({ name: 'a' });
    expect(reparsed.body).toBe('body');
    expect(stringifyFrontmatter({ name: 'a' })).toContain('name: a');
  });
});