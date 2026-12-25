import type { Target } from '@types';
import { BaseTarget } from '@core/sync/targets/base-target';

// Standard target: no transform (passthrough — keeps all fields).
export class AgentsTarget extends BaseTarget {
  readonly name: Target = 'agents';
  readonly directory = '.agents';
  readonly includeFields = [] as const;
}
