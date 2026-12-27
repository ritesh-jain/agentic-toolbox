// Target registry: single source of truth for target identity, metadata,
// field whitelists, layout, discovery, validation, and the OOP transform.
// Derived from `INSTANCES`, which is checked against the `Target` union at
// compile time (`satisfies Record<Target, BaseTarget>`).
import type { Target, TargetConfig } from '@types';
import { ConfigError, ERROR_CODES } from '@utils';
import type { BaseTarget } from './base-target';
import { OpenCodeTarget } from './opencode';
import { ClaudeTarget } from './claude';
import { AgentsTarget } from './agents';

export const INSTANCES = {
  opencode: new OpenCodeTarget(),
  claude: new ClaudeTarget(),
  agents: new AgentsTarget(),
} satisfies Record<Target, BaseTarget>;

export function getTarget(name: Target): BaseTarget {
  const instance: BaseTarget | undefined = INSTANCES[name];
  if (!instance) {
    throw new ConfigError({
      code: ERROR_CODES.CONFIG_UNKNOWN_TARGET,
      message: `Unknown target: ${name}`,
      target: name,
    });
  }
  return instance;
}

export function getTargetNames(): Target[] {
  return Object.keys(INSTANCES) as Target[];
}

export function getTargetConfig(target: Target): TargetConfig {
  const instance = getTarget(target);
  return {
    name: instance.name,
    value: instance.value,
    description: instance.description,
    directory: instance.directory,
  };
}

export function getAllTargetConfigs(): TargetConfig[] {
  return getTargetNames().map(getTargetConfig);
}

export const TARGET_CONFIGS: Record<Target, TargetConfig> = Object.fromEntries(
  getTargetNames().map((name) => [name, getTargetConfig(name)]),
) as Record<Target, TargetConfig>;

export const TARGET_OPTIONS = getAllTargetConfigs().map((t) => ({
  name: t.name,
  value: t.value,
  description: t.description,
}));

export function isValidTarget(target: string): target is Target {
  return (
    typeof target === 'string' && Object.prototype.hasOwnProperty.call(INSTANCES, target.trim())
  );
}

export function validateTarget(target: string): Target {
  const trimmed = typeof target === 'string' ? target.trim() : '';
  if (!isValidTarget(trimmed)) {
    throw new ConfigError({
      code: ERROR_CODES.CONFIG_UNKNOWN_TARGET,
      message: `Invalid target: "${target}". Expected one of: ${getTargetNames().join(', ')}`,
    });
  }
  return trimmed;
}

export function validateTargets(targets: string[]): Target[] {
  if (!Array.isArray(targets)) {
    throw new ConfigError({
      code: ERROR_CODES.CONFIG_VALIDATION_FAILED,
      message: 'Targets must be an array of strings',
    });
  }
  return targets.map((t) => validateTarget(t));
}

export { BaseTarget } from './base-target';
export type { TargetTransformOptions } from './base-target';
export { OpenCodeTarget } from './opencode';
export { ClaudeTarget } from './claude';
export { AgentsTarget } from './agents';
