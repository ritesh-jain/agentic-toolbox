// YAML frontmatter parser using yaml package
import { parse, parseDocument, stringify } from 'yaml';
import type { Document } from 'yaml';
import { ParseError, ParseErrorCode } from '@/utils/errors/classes.js';

import type { FrontmatterData, ParsedContent } from '@/types/index.js';

const FRONTMATTER_REGEX = /^(---\n)([\s\S]*?)(\n---)/;

export interface ParsedDocument {
  doc: Document;
  body: string;
  hasFrontmatter: boolean;
}

type LinePosition = { line: number; col: number };

// Extract the first line/column position from a `yaml` YAMLParseError (which
// exposes a `linePos` array). Returns undefined when position info is absent.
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

export function parseFrontmatter(content: string): ParsedContent {
  const match = content.match(FRONTMATTER_REGEX);
  if (!match) {
    return {
      frontmatter: {},
      body: content,
      hasFrontmatter: false,
    };
  }

  const [, opening, frontmatter, closing] = match;
  let parsed: FrontmatterData;

  try {
    parsed = parse(frontmatter) as FrontmatterData;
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

  // Find the body (everything after the closing ---)
  const bodyStart = match.index! + match[0].length;
  const body = content.slice(bodyStart).trimStart();

  return {
    frontmatter: parsed || {},
    body,
    hasFrontmatter: true,
  };
}

export function stringifyFrontmatter(frontmatter: FrontmatterData): string {
  try {
    return stringify(frontmatter);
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

export function extractFrontmatterDelimiters(content: string): { opening: string; closing: string } | null {
  const match = content.match(FRONTMATTER_REGEX);
  if (!match) {
    return null;
  }
  return {
    opening: match[1],
    closing: match[3],
  };
}

// Parse frontmatter into a `yaml` Document so comments/formatting survive.
// Used by the preserveComments transform path.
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

  // Find the body (everything after the closing ---)
  const bodyStart = match.index! + match[0].length;
  const body = content.slice(bodyStart).trimStart();

  return {
    doc,
    body,
    hasFrontmatter: true,
  };
}

// Serialize a `yaml` Document back to a string, preserving comments/formatting.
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