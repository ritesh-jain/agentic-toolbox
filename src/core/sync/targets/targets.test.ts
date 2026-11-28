// Branch-coverage tests for the target configuration helpers.
// Covers getTargetConfig, getTargetNames, getStripFields, isValidTarget,
// validateTarget, validateTargets and getAllTargetConfigs.
import { describe, it, expect } from 'vitest';
import {
  TARGET_CONFIGS,
  getTargetConfig,
  getTargetNames,
  getAllTargetConfigs,
} from '@/core/sync/targets/config/target-configs.js';
import {
  getStripFields,
  isValidTarget,
  validateTarget,
  validateTargets,
} from '@/types/targets.js';
import type { Target } from '@/types/index.js';

describe('getTargetConfig', () => {
  it('returns the config for each known target', () => {
    expect(getTargetConfig('opencode').directory).toBe('.opencode');
    expect(getTargetConfig('claude').directory).toBe('.claude');
    expect(getTargetConfig('agents').directory).toBe('.agents');
  });

  it('throws when the target is unknown', () => {
    expect(() => getTargetConfig('nope' as Target)).toThrow(/Unknown target: nope/);
  });
});

describe('TARGET_CONFIGS', () => {
  it('exposes a config for every target', () => {
    expect(Object.keys(TARGET_CONFIGS)).toEqual(['opencode', 'claude', 'agents']);
  });
});

describe('getTargetNames', () => {
  it('returns all target names', () => {
    expect(getTargetNames()).toEqual(['opencode', 'claude', 'agents']);
  });
});

describe('getStripFields', () => {
  it('returns the opencode strip fields', () => {
    const fields = getStripFields('opencode');
    expect(fields).toContain('tools');
    expect(fields).toContain('mcpServers');
  });

  it('returns the claude strip fields', () => {
    const fields = getStripFields('claude');
    expect(fields).toContain('permission');
    expect(fields).toContain('reasoningEffort');
  });

  it('returns an empty array for agents', () => {
    expect(getStripFields('agents')).toEqual([]);
  });
});

describe('isValidTarget', () => {
  it('returns true for known targets (including surrounding whitespace)', () => {
    expect(isValidTarget('opencode')).toBe(true);
    expect(isValidTarget('  claude  ')).toBe(true);
    expect(isValidTarget('agents')).toBe(true);
  });

  it('returns false for unknown or non-string values', () => {
    expect(isValidTarget('nope')).toBe(false);
    expect(isValidTarget('')).toBe(false);
    expect(isValidTarget(42 as unknown as string)).toBe(false);
  });
});

describe('validateTarget', () => {
  it('returns the trimmed target when valid', () => {
    expect(validateTarget('  opencode ')).toBe('opencode');
  });

  it('throws when the target is invalid', () => {
    expect(() => validateTarget('nope')).toThrow(/Invalid target: "nope"/);
  });

  it('throws for an empty string', () => {
    expect(() => validateTarget('')).toThrow(/Invalid target/);
  });
});

describe('validateTargets', () => {
  it('validates and returns an array of targets', () => {
    expect(validateTargets(['opencode', ' claude '])).toEqual(['opencode', 'claude']);
  });

  it('throws when an element is invalid', () => {
    expect(() => validateTargets(['opencode', 'nope'])).toThrow(/Invalid target/);
  });

  it('throws when the input is not an array', () => {
    expect(() => validateTargets('opencode' as unknown as string[])).toThrow(
      /Targets must be an array of strings/,
    );
  });
});

describe('getAllTargetConfigs', () => {
  it('returns a config for every target', () => {
    const configs = getAllTargetConfigs();
    expect(configs).toHaveLength(3);
    expect(configs.map(c => c.value)).toEqual(['opencode', 'claude', 'agents']);
  });
});