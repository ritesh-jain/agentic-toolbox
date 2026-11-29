// Config schema validation (using Zod-like validation without external dependency)
import { Config, ValidationErrorDetail } from '@types';
import { getTargetNames } from '../../sync/targets/index';

export interface ValidationResult {
  valid: boolean;
  errors: ValidationErrorDetail[];
}

/** Current config schema version. Bump when the config shape changes. */
export const CURRENT_CONFIG_VERSION = 1;

export function validateConfig(config: Config): ValidationResult {
  const errors: ValidationErrorDetail[] = [];

  // Validate config version
  if (config.version !== undefined) {
    if (
      typeof config.version !== 'number' ||
      !Number.isInteger(config.version) ||
      config.version < 1
    ) {
      errors.push({
        field: 'version',
        message: `version must be a positive integer (got: ${String(config.version)})`,
        value: config.version,
      });
    } else if (config.version > CURRENT_CONFIG_VERSION) {
      errors.push({
        field: 'version',
        message: `config version ${config.version} is newer than supported version ${CURRENT_CONFIG_VERSION}; please upgrade agentic-toolbox`,
        value: config.version,
      });
    }
  }

  // Validate targets
  if (config.targets !== undefined) {
    if (!Array.isArray(config.targets)) {
      errors.push({
        field: 'targets',
        message: 'targets must be an array',
        value: config.targets,
      });
    } else {
      const validTargets = getTargetNames();
      for (const target of config.targets) {
        if (!validTargets.includes(target)) {
          errors.push({
            field: 'targets',
            message: `Unknown target: ${target}. Valid targets: ${validTargets.join(', ')}`,
            value: target,
          });
        }
      }
    }
  }

  // Validate sync config
  if (config.sync !== undefined) {
    if (typeof config.sync !== 'object' || config.sync === null) {
      errors.push({
        field: 'sync',
        message: 'sync must be an object',
        value: config.sync,
      });
    } else {
      if (
        config.sync.conflict !== undefined &&
        !['overwrite', 'warn', 'backup'].includes(config.sync.conflict)
      ) {
        errors.push({
          field: 'sync.conflict',
          message: 'sync.conflict must be one of: overwrite, warn, backup',
          value: config.sync.conflict,
        });
      }
      if (config.sync.backup !== undefined && typeof config.sync.backup !== 'boolean') {
        errors.push({
          field: 'sync.backup',
          message: 'sync.backup must be a boolean',
          value: config.sync.backup,
        });
      }
    }
  }

  // Validate transform config
  if (config.transform !== undefined) {
    if (typeof config.transform !== 'object' || config.transform === null) {
      errors.push({
        field: 'transform',
        message: 'transform must be an object',
        value: config.transform,
      });
    } else {
      if (
        config.transform.preserveComments !== undefined &&
        typeof config.transform.preserveComments !== 'boolean'
      ) {
        errors.push({
          field: 'transform.preserveComments',
          message: 'transform.preserveComments must be a boolean',
          value: config.transform.preserveComments,
        });
      }
    }
  }

  // Validate paths config
  if (config.paths !== undefined) {
    if (typeof config.paths !== 'object' || config.paths === null) {
      errors.push({
        field: 'paths',
        message: 'paths must be an object',
        value: config.paths,
      });
    } else {
      if (config.paths.agents !== undefined && typeof config.paths.agents !== 'string') {
        errors.push({
          field: 'paths.agents',
          message: 'paths.agents must be a string',
          value: config.paths.agents,
        });
      }
      if (config.paths.skills !== undefined && typeof config.paths.skills !== 'string') {
        errors.push({
          field: 'paths.skills',
          message: 'paths.skills must be a string',
          value: config.paths.skills,
        });
      }
      if (config.paths.manifest !== undefined && typeof config.paths.manifest !== 'string') {
        errors.push({
          field: 'paths.manifest',
          message: 'paths.manifest must be a string',
          value: config.paths.manifest,
        });
      }
    }
  }

  // Validate agents/skills selection (arrays of strings)
  for (const field of ['agents', 'skills'] as const) {
    const value = config[field];
    if (value !== undefined) {
      if (!Array.isArray(value) || value.some((v) => typeof v !== 'string')) {
        errors.push({
          field,
          message: `${field} must be an array of strings`,
          value,
        });
      }
    }
  }

  // Check for unknown fields
  const knownFields = ['version', 'targets', 'agents', 'skills', 'sync', 'transform', 'paths'];
  for (const key of Object.keys(config)) {
    if (!knownFields.includes(key)) {
      errors.push({
        field: key,
        message: `Unknown config field: ${key}`,
        value: config[key as keyof Config],
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function createDefaultConfig(): Config {
  return {
    version: CURRENT_CONFIG_VERSION,
    targets: ['agents'],
    agents: [],
    skills: [],
    sync: {
      backup: true,
      conflict: 'warn',
    },
    transform: {
      preserveComments: false,
    },
    paths: {
      agents: 'agents',
      skills: 'skills',
      manifest: '.agentic-toolbox',
    },
  };
}

/**
 * Migration hook for future config schema versions. The schema is currently at
 * version 1 and no migrations are required, so this is an identity function.
 * As the schema evolves, add upgrade steps here (keyed by the config's
 * `version`) that transform an older config into the current shape, returning a
 * config at `CURRENT_CONFIG_VERSION`.
 */
export function migrateConfig(config: Config): Config {
  return config;
}
