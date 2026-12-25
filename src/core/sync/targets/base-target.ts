// Base class for platform targets. Subclasses declare metadata + a whitelist of
// fields the platform supports; the base implements the transform (keep only
// includeFields, drop everything else). Empty includeFields = passthrough.
import type { Target } from '@types';
import {
  parseFrontmatterDocument,
  stringifyDocument,
  extractFrontmatterDelimiters,
} from '@core/transform/parser/parser';

export abstract class BaseTarget {
  abstract readonly name: Target;
  abstract readonly directory: string;
  /** Whitelist of frontmatter fields this platform supports. Empty = keep all. */
  abstract readonly includeFields: readonly string[];

  /** True when this target transforms agent frontmatter (non-empty whitelist). */
  get transforms(): boolean {
    return this.includeFields.length > 0;
  }

  /** Keep only includeFields; drop all other frontmatter fields. */
  transform(content: string, preserveComments = false): string {
    // The base (passthrough/whitelist) transform does not differentiate on
    // comment preservation; the parameter exists for signature compatibility
    // with subclasses that do. Mark it intentionally unused.
    void preserveComments;
    if (!this.transforms) return content;
    const parsed = parseFrontmatterDocument(content);
    if (!parsed.hasFrontmatter) return content;
    const delimiters = extractFrontmatterDelimiters(content);
    if (!delimiters) return content;
    const keep = new Set<string>(this.includeFields);
    for (const key of Object.keys(parsed.doc.toJS() as Record<string, unknown>)) {
      if (!keep.has(key)) parsed.doc.delete(key);
    }
    // `delimiters.closing` is "\n---" (no trailing newline) and `parsed.body`
    // has been trimStart()'d, so concatenating them directly glues the closing
    // delimiter to the first body line ("---body"). Emit the closing delimiter
    // on its own line, then a blank line, then the body.
    const closing = delimiters.closing.replace(/^\n+/, '');
    return `${delimiters.opening}${stringifyDocument(parsed.doc)}${closing}\n\n${parsed.body}`;
  }
}
