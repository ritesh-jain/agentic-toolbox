import type { Target } from '@/types/index.js';
import { BaseTarget } from '../base-target.js';

// Standard target: no transform (passthrough — keeps all fields).
export class AgentsTarget extends BaseTarget {
  readonly name: Target = 'agents';
  readonly directory = '.agents';
  readonly includeFields = [] as const;
}