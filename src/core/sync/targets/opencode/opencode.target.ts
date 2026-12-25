import type { Target } from '@types';
import { BaseTarget } from '@core/sync/targets/base-target';

export class OpenCodeTarget extends BaseTarget {
  readonly name: Target = 'opencode';
  readonly directory = '.opencode';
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
