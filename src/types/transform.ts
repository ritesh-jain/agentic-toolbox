// Transform types
import type { Target } from './config';

export interface StripFields {
  opencode: string[];
  claude: string[];
}

export interface TransformOptions {
  target: Target;
  stripFields: string[];
  preserveComments?: boolean;
}

export interface FrontmatterData {
  [key: string]: unknown;
}

export interface ParsedContent {
  frontmatter: FrontmatterData;
  body: string;
  hasFrontmatter: boolean;
}

export interface TransformPipeline {
  parse: (content: string) => ParsedContent;
  strip: (frontmatter: FrontmatterData, fields: string[]) => FrontmatterData;
  reassemble: (parsed: ParsedContent, originalContent: string) => string;
}
