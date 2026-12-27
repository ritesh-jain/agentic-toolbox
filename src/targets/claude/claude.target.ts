import type { Target } from '@types';
import { BaseTarget } from '@targets/base-target';

export class ClaudeTarget extends BaseTarget {
  readonly name: Target = 'claude';
  readonly directory = '.claude';
  readonly description = 'Sync to .claude/ directory';
  readonly discoveryMarkers = ['claude.json', '.clauderc'] as const;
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
