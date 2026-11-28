// Default transform pipeline - wires the existing transform functions together
import { parseFrontmatter } from '../parser/parser.js';
import { stripFields } from '../stripper/stripper.js';
import { reassembleContent } from '../reassembler/reassembler.js';
import type { TransformPipeline } from '@/types/index.js';

export const defaultTransformPipeline: TransformPipeline = {
  parse: parseFrontmatter,
  strip: stripFields,
  reassemble: reassembleContent,
};