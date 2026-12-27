// Target registry: maps a target name to its BaseTarget instance.
// Also re-exports the platform target classes and config helpers explicitly.
import type { Target } from '@types';
import type { BaseTarget } from './base-target';
import { OpenCodeTarget } from './opencode';
import { ClaudeTarget } from './claude';
import { AgentsTarget } from './agents';

const INSTANCES: Record<Target, BaseTarget> = {
  opencode: new OpenCodeTarget(),
  claude: new ClaudeTarget(),
  agents: new AgentsTarget(),
};

export function getTarget(name: Target): BaseTarget {
  const t = INSTANCES[name];
  if (!t) throw new Error(`Unknown target: ${name}`);
  return t;
}

export { BaseTarget } from './base-target';
export { OpenCodeTarget } from './opencode';
export { ClaudeTarget } from './claude';
export { AgentsTarget } from './agents';
export { getTargetConfig, TARGET_CONFIGS } from './config';
export { getAllTargetConfigs, getTargetNames } from './config';
