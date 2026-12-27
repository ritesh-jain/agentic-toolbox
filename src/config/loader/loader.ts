// Config loader
import { existsSync, readFileSync } from 'fs';
import { Config, LoadedConfig, Target } from '@types';
import { validateTargets } from '@targets';
import { sanitizeConfigPath, getParentProjectRoot, ConfigError, ConfigErrorCode } from '@utils';
import { discoverConfig } from '@config/discovery';
import { validateConfig } from '@config/schema';

export function loadConfig(customConfigPath?: string): LoadedConfig {
  const parentProjectRoot = getParentProjectRoot();
  const configPath = sanitizeConfigPath(customConfigPath, parentProjectRoot);

  let config: Config;

  if (existsSync(configPath)) {
    try {
      const fileContent = readFileSync(configPath, 'utf8');
      const parsedConfig = JSON.parse(fileContent) as Config;
      config = parsedConfig;
    } catch (error) {
      throw new ConfigError({
        code: ConfigErrorCode.CONFIG_INVALID_JSON,
        message: `Failed to parse config file: ${configPath}`,
        details: {
          path: configPath,
          originalError: error instanceof Error ? error.message : String(error),
        },
        path: configPath,
      });
    }
  } else {
    // Auto-discovery fallback
    config = discoverConfig(parentProjectRoot);
  }

  // Validate config
  const validation = validateConfig(config);
  if (!validation.valid) {
    throw new ConfigError({
      code: ConfigErrorCode.CONFIG_VALIDATION_FAILED,
      message: 'Config validation failed',
      details: { errors: validation.errors },
    });
  }

  // Resolve targets
  const resolvedTargets = resolveTargets(config.targets);

  // TD4: Defensive target validation before returning. validateConfig already
  // flags unknown targets, but re-validate here so any non-string/unknown target
  // that bypasses the schema throws a structured ConfigError (CONFIG_UNKNOWN_TARGET)
  // before the config is used for filesystem operations.
  try {
    validateTargets(resolvedTargets);
  } catch (error) {
    throw new ConfigError({
      code: ConfigErrorCode.CONFIG_UNKNOWN_TARGET,
      message: error instanceof Error ? error.message : `Invalid target in config`,
      details: {
        targets: resolvedTargets,
        originalError: error instanceof Error ? error.message : String(error),
      },
      path: configPath,
    });
  }

  return {
    ...config,
    resolvedTargets,
  };
}

function resolveTargets(targets?: Target[]): Target[] {
  if (!targets || targets.length === 0) {
    return ['agents'];
  }
  return targets;
}
