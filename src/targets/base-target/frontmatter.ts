// Document-based YAML frontmatter utilities shared by BaseTarget.
// Operates on a `yaml` Document so comments and scalar styles can be preserved
// or surgically stripped without re-serializing through a plain JS map.
import { parseDocument, visit } from 'yaml';
import type { Document } from 'yaml';
import { ParseError, ParseErrorCode } from '@utils';

const FRONTMATTER_REGEX = /^(---\n)([\s\S]*?)(\n---)/;

export interface ParsedDocument {
  doc: Document;
  body: string;
  hasFrontmatter: boolean;
}

export interface FrontmatterDelimiters {
  opening: string;
  closing: string;
}

type LinePosition = { line: number; col: number };

function getYamlPosition(error: unknown): LinePosition | undefined {
  if (typeof error !== 'object' || error === null || !('linePos' in error)) {
    return undefined;
  }
  const linePos = (error as { linePos?: unknown }).linePos;
  if (!Array.isArray(linePos) || linePos.length === 0) {
    return undefined;
  }
  const first: unknown = linePos[0];
  if (
    typeof first === 'object' &&
    first !== null &&
    'line' in first &&
    'col' in first &&
    typeof first.line === 'number' &&
    typeof first.col === 'number'
  ) {
    return { line: first.line, col: first.col };
  }
  return undefined;
}

export function extractFrontmatterDelimiters(content: string): FrontmatterDelimiters | null {
  const match = content.match(FRONTMATTER_REGEX);
  if (!match) {
    return null;
  }
  return {
    opening: match[1],
    closing: match[3],
  };
}

export function parseFrontmatterDocument(content: string): ParsedDocument {
  const match = content.match(FRONTMATTER_REGEX);
  if (!match) {
    return {
      doc: parseDocument(''),
      body: content,
      hasFrontmatter: false,
    };
  }

  const [, , frontmatter] = match;

  let doc: Document;
  try {
    doc = parseDocument(frontmatter);
  } catch (error) {
    const position = getYamlPosition(error);
    const message = position
      ? `Failed to parse YAML frontmatter at line ${position.line}, column ${position.col}`
      : 'Failed to parse YAML frontmatter';
    throw new ParseError({
      code: ParseErrorCode.YAML_PARSE_FAILED,
      message,
      details: { originalError: error instanceof Error ? error.message : String(error) },
    });
  }

  if (doc.errors.length > 0) {
    const position = getYamlPosition(doc.errors[0]);
    const message = position
      ? `Failed to parse YAML frontmatter at line ${position.line}, column ${position.col}`
      : 'Failed to parse YAML frontmatter';
    throw new ParseError({
      code: ParseErrorCode.YAML_PARSE_FAILED,
      message,
      details: {
        originalError:
          doc.errors[0] instanceof Error ? doc.errors[0].message : String(doc.errors[0]),
      },
    });
  }

  const bodyStart = match.index! + match[0].length;
  const body = content.slice(bodyStart).trimStart();

  return {
    doc,
    body,
    hasFrontmatter: true,
  };
}

export function stringifyDocument(doc: Document): string {
  try {
    return doc.toString();
  } catch (error) {
    const position = getYamlPosition(error);
    const message = position
      ? `Failed to stringify YAML frontmatter at line ${position.line}, column ${position.col}`
      : 'Failed to stringify YAML frontmatter';
    throw new ParseError({
      code: ParseErrorCode.YAML_STRINGIFY_FAILED,
      message,
      details: { originalError: error instanceof Error ? error.message : String(error) },
    });
  }
}

export function stripComments(doc: Document): void {
  doc.comment = null;
  doc.commentBefore = null;
  const stripVisitor = {
    Node(_key: number | 'key' | 'value' | null, node: unknown) {
      const n = node as {
        comment?: string | null;
        commentBefore?: string | null;
        spaceBefore?: boolean;
      };
      n.comment = null;
      n.commentBefore = null;
      n.spaceBefore = false;
    },
  };
  visit(doc, stripVisitor);
}

export function reassembleFrontmatter(
  doc: Document,
  delimiters: FrontmatterDelimiters,
  body: string,
): string {
  const frontmatterYaml = stringifyDocument(doc);
  const closing = delimiters.closing.replace(/^\n+/, '');
  return `${delimiters.opening}${frontmatterYaml}${closing}\n\n${body}`;
}
