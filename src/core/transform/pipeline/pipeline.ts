// Default transform pipeline - wires the existing transform functions together
import { parseFrontmatter } from '@core/transform/parser';
import { stripFields } from '@core/transform/stripper';
import { reassembleContent } from '@core/transform/reassembler';
import type { TransformPipeline } from '@types';

export const defaultTransformPipeline: TransformPipeline = {
  parse: parseFrontmatter,
  strip: stripFields,
  reassemble: reassembleContent,
};
