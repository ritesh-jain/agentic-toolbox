// Reassemble frontmatter and body into final content
import { ParsedContent } from '@types';
import { stringifyFrontmatter, extractFrontmatterDelimiters } from '@core/transform/parser';

export function reassembleContent(parsed: ParsedContent, originalContent: string): string {
  if (!parsed.hasFrontmatter) {
    return originalContent;
  }

  const delimiters = extractFrontmatterDelimiters(originalContent);
  if (!delimiters) {
    return originalContent;
  }

  const frontmatterYaml = stringifyFrontmatter(parsed.frontmatter);
  // `delimiters.closing` is "\n---" (no trailing newline) and `parsed.body`
  // has been trimStart()'d, so concatenating them directly glues the closing
  // delimiter to the first body line ("---body"). Emit the closing delimiter on
  // its own line, followed by a blank line, then the body.
  const closing = delimiters.closing.replace(/^\n+/, '');
  return `${delimiters.opening}${frontmatterYaml}${closing}\n\n${parsed.body}`;
}
