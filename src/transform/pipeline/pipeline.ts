// Default transform pipeline - wires the existing transform functions together
import { parseFrontmatter } from '@transform/parser';
import { stripFields } from '@transform/stripper';
import { reassembleContent } from '@transform/reassembler';
import type { TransformPipeline } from '@types';

export const defaultTransformPipeline: TransformPipeline = {
  parse: parseFrontmatter,
  strip: stripFields,
  reassemble: reassembleContent,
};
