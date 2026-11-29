// Default transform pipeline - wires the existing transform functions together
import { parseFrontmatter } from '../parser/parser';
import { stripFields } from '../stripper/stripper';
import { reassembleContent } from '../reassembler/reassembler';
import type { TransformPipeline } from '@types';

export const defaultTransformPipeline: TransformPipeline = {
  parse: parseFrontmatter,
  strip: stripFields,
  reassemble: reassembleContent,
};
