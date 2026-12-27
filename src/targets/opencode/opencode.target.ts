import type { Target } from '@types';
import { BaseTarget } from '@targets/base-target';

export class OpenCodeTarget extends BaseTarget {
  readonly name: Target = 'opencode';
  readonly directory = '.opencode';
  readonly description = 'Sync to .opencode/ directory';
  readonly discoveryMarkers = ['opencode.json'] as const;
  readonly includeFields = [
    'name',
    'description',
    'mode',
    'model',
    'color',
    'temperature',
    'steps',
    'disable',
    'prompt',
    'hidden',
    'top_p',
    'permission',
    'reasoningEffort',
    'textVerbosity',
  ] as const;
}
