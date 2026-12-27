// Abstract base class for platform targets. Subclasses declare identity,
// destination layout, discovery markers, and a whitelist of supported
// frontmatter fields; the base implements the common transform pipeline.
import type { Target } from '@types';
import {
  extractFrontmatterDelimiters,
  parseFrontmatterDocument,
  reassembleFrontmatter,
  stripComments,
} from './frontmatter';

export interface TargetTransformOptions {
  /** Keep YAML comments and blank lines. Default: false (comments stripped). */
  preserveComments?: boolean;
}

export abstract class BaseTarget {
  abstract readonly name: Target;
  abstract readonly directory: string;
  abstract readonly description: string;
  /** Whitelist of frontmatter fields this platform supports. Empty = keep all. */
  abstract readonly includeFields: readonly string[];

  /** Destination subdirectories inside `directory`. Targets may override. */
  readonly agentsDir = 'agents';
  readonly skillsDir = 'skills';

  /** Project-root files that trigger auto-discovery of this target. */
  readonly discoveryMarkers: readonly string[] = [];

  get value(): Target {
    return this.name;
  }

  /** True when this target transforms agent frontmatter (non-empty whitelist). */
  get transforms(): boolean {
    return this.includeFields.length > 0;
  }

  /**
   * Single Document-based transform path: parse → whitelist filter →
   * conditional comment stripping → reassemble. Always keeps the closing
   * delimiter on its own line followed by a blank line before the body.
   *
   * Shared by `sync` and `diff`, so preview always equals what is written.
   */
  transform(content: string, options: TargetTransformOptions = {}): string {
    if (!this.transforms) return content;
    const parsed = parseFrontmatterDocument(content);
    if (!parsed.hasFrontmatter) return content;
    const delimiters = extractFrontmatterDelimiters(content);
    if (!delimiters) return content;

    const keep = new Set<string>(this.includeFields);
    for (const key of Object.keys(parsed.doc.toJS() as Record<string, unknown>)) {
      if (!keep.has(key)) parsed.doc.delete(key);
    }
    if (!options.preserveComments) stripComments(parsed.doc);

    return reassembleFrontmatter(parsed.doc, delimiters, parsed.body);
  }
}
