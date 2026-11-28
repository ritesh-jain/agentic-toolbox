import { describe, it, expect } from 'vitest';

import {
  TARGET_CONFIGS,
  getTargetConfig,
  getTargetNames,
  getAllTargetConfigs,
} from '@/core/sync/targets/config/target-configs.js';
import { getTargetDefinition, TARGET_DEFINITIONS } from '@/types/index.js';

describe('target-configs.ts', () => {
  it('TARGET_CONFIGS mirrors TARGET_DEFINITIONS', () => {
    expect(TARGET_CONFIGS).toBe(TARGET_DEFINITIONS);
  });

  it('getTargetConfig returns the definition for a target', () => {
    expect(getTargetConfig('opencode')).toEqual(getTargetDefinition('opencode'));
    expect(getTargetConfig('opencode').directory).toBe('.opencode');
  });

  it('getTargetConfig returns distinct directories per target', () => {
    expect(getTargetConfig('claude').directory).toBe('.claude');
    expect(getTargetConfig('agents').directory).toBe('.agents');
  });

  it('getTargetNames returns all target names', () => {
    const names = getTargetNames();

    expect(names).toEqual(['opencode', 'claude', 'agents']);
  });

  it('getAllTargetConfigs returns a config for each target', () => {
    const configs = getAllTargetConfigs();

    expect(configs).toHaveLength(3);
    expect(configs.map(c => c.name)).toEqual(['opencode', 'claude', 'agents']);
  });

  it('opencode target has strip fields and agents target does not', () => {
    expect(getTargetConfig('opencode').stripFields.length).toBeGreaterThan(0);
    expect(getTargetConfig('agents').stripFields).toEqual([]);
  });
});