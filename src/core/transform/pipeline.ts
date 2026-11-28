// Default transform pipeline - wires the existing transform functions together
import { parseFrontmatter } from './parser.js';
import { stripFields } from './stripper.js';
import { reassembleContent } from './reassembler.js';
import type { TransformPipeline } from '@/types/index.js';

export const defaultTransformPipeline: TransformPipeline = {
  parse: parseFrontmatter,
  strip: stripFields,
  reassemble: reassembleContent,
};