import { describe, it, expect } from 'vitest';

import { transformAgentContent } from '@/core/transform/transform-agent/transform-agent.js';
import { defaultTransformPipeline } from '@/core/transform/pipeline/pipeline.js';
import { parseFrontmatter } from '@/core/transform/parser/parser.js';
import type { FrontmatterData, TransformPipeline } from '@/types/index.js';

describe('transformAgentContent (transform-agent.ts)', () => {
  const content = [
    '---',
    'name: my-agent',
    'description: Does things',
    'tools: Read, Write',
    '---',
    'Agent body',
  ].join('\n');

  it("strips Claude-only fields for the 'opencode' target and keeps the rest", () => {
    const result = transformAgentContent(content, 'opencode');
    const parsed = parseFrontmatter(result);

    expect(parsed.frontmatter).not.toHaveProperty('tools');
    expect(parsed.frontmatter).toMatchObject({
      name: 'my-agent',
      description: 'Does things',
    });
    expect(parsed.body).toBe('Agent body');
  });

  it("returns content unchanged for the 'agents' target (no strip fields)", () => {
    const result = transformAgentContent(content, 'agents');

    expect(result).toBe(content);
  });

  it('returns content unchanged when there is no frontmatter', () => {
    const plain = 'just body text';

    const result = transformAgentContent(plain, 'opencode');

    expect(result).toBe(plain);
  });

  it('preserveComments=true keeps comments while stripping fields', () => {
    const src = [
      '---',
      '# keep: this',
      'name: my-agent',
      'tools: Read, Write',
      '---',
      'Agent body',
    ].join('\n');

    const result = transformAgentContent(src, 'opencode', defaultTransformPipeline, true);

    expect(result).toContain('# keep: this');
    expect(result).toContain('name: my-agent');
    expect(result).not.toContain('tools');
    expect(result).toContain('Agent body');
  });

  it('preserveComments=true returns content unchanged when there is no frontmatter', () => {
    const plain = 'no frontmatter here';

    const result = transformAgentContent(plain, 'opencode', defaultTransformPipeline, true);

    expect(result).toBe(plain);
  });

  it('accepts a custom pipeline parameter', () => {
    const customPipeline: TransformPipeline = {
      parse: parseFrontmatter,
      strip: (): FrontmatterData => ({ stripped: true }),
      reassemble: (): string => 'CUSTOM',
    };

    const result = transformAgentContent(content, 'opencode', customPipeline);

    expect(result).toBe('CUSTOM');
  });
});