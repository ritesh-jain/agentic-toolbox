// Main transform function - composes the transform pipeline stages
import { Target, TransformOptions, ParsedContent, TransformPipeline, getStripFields } from '@types';
import { defaultTransformPipeline } from '@core/transform/pipeline';
import {
  parseFrontmatterDocument,
  stringifyDocument,
  extractFrontmatterDelimiters,
} from '@core/transform/parser';

export function transformAgentContent(
  content: string,
  target: Target,
  pipeline: TransformPipeline = defaultTransformPipeline,
  preserveComments = false,
): string {
  const options: TransformOptions = {
    target,
    stripFields: getStripFields(target),
    preserveComments,
  };

  if (preserveComments) {
    return transformWithComments(content, options.stripFields);
  }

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

// Comment-preserving transform path. Operates on a `yaml` Document so that
// comments and formatting survive the strip operation.
function transformWithComments(content: string, stripFields: string[]): string {
  const parsed = parseFrontmatterDocument(content);

  if (!parsed.hasFrontmatter || stripFields.length === 0) {
    return content;
  }

  const delimiters = extractFrontmatterDelimiters(content);
  if (!delimiters) {
    return content;
  }

  for (const field of stripFields) {
    parsed.doc.delete(field);
  }

  const frontmatterYaml = stringifyDocument(parsed.doc);
  // Keep the closing delimiter on its own line and separate it from the body
  // (parsed.body is trimStart()'d), mirroring reassembleContent().
  const closing = delimiters.closing.replace(/^\n+/, '');
  return `${delimiters.opening}${frontmatterYaml}${closing}\n\n${parsed.body}`;
}
