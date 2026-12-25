import type { Target } from '@types';
import { BaseTarget } from '@core/sync/targets/base-target';

export class ClaudeTarget extends BaseTarget {
  readonly name: Target = 'claude';
  readonly directory = '.claude';
  readonly includeFields = [
    'name',
    'description',
    'model',
    'color',
    'tools',
    'disallowedTools',
    'permissionMode',
    'maxTurns',
    'skills',
    'mcpServers',
    'hooks',
    'memory',
    'background',
    'effort',
    'isolation',
    'initialPrompt',
  ] as const;
}
