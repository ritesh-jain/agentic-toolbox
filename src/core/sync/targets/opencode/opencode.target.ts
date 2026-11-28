import type { Target } from '@/types/index.js';
import { BaseTarget } from '../base-target.js';

export class OpenCodeTarget extends BaseTarget {
  readonly name: Target = 'opencode';
  readonly directory = '.opencode';
  readonly includeFields = [
    'name', 'description', 'mode', 'model', 'color', 'temperature', 'steps',
    'disable', 'prompt', 'hidden', 'top_p', 'permission', 'reasoningEffort',
    'textVerbosity',
  ] as const;
}