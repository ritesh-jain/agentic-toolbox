// Standard target: no transform (passthrough — keeps all fields).
import type { Target } from '@types';
import { BaseTarget } from '@targets/base-target';

export class AgentsTarget extends BaseTarget {
  readonly name: Target = 'agents';
  readonly directory = '.agents';
  readonly description = 'Sync to .agents/ directory (standard)';
  readonly includeFields = [] as const;
}
