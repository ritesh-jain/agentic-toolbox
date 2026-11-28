// Main transform function - composes the transform pipeline stages
import { Target, TransformOptions, ParsedContent, TransformPipeline, getStripFields } from '@/types/index.js';
import { defaultTransformPipeline } from './pipeline.js';

export function transformAgentContent(
  content: string,
  target: Target,
  pipeline: TransformPipeline = defaultTransformPipeline
): string {
  const options: TransformOptions = {
    target,
    stripFields: getStripFields(target),
    preserveComments: false,
  };

  const parsed = pipeline.parse(content);

  if (!parsed.hasFrontmatter || options.stripFields.length === 0) {
    return content;
  }

  const strippedFrontmatter = pipeline.strip(parsed.frontmatter, options.stripFields);
  const transformed: ParsedContent = {
    ...parsed,
    frontmatter: strippedFrontmatter,
  };

  return pipeline.reassemble(transformed, content);
}