// Target registry: maps a target name to its BaseTarget instance.
import type { Target } from '@types';
import type { BaseTarget } from './base-target';
import { OpenCodeTarget } from './opencode/opencode.target';
import { ClaudeTarget } from './claude/claude.target';
import { AgentsTarget } from './agents/agents.target';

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

export function getTargetNames(): Target[] {
  return Object.keys(INSTANCES) as Target[];
}

export { getTargetConfig, TARGET_CONFIGS, getAllTargetConfigs } from './config/target-configs';
