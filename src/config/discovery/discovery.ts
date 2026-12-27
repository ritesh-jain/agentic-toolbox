// Auto-discovery logic
import { existsSync } from 'fs';
import { join } from 'path';
import { Config, Target } from '@types';

export function discoverConfig(projectRoot: string): Config {
  // Check for OpenCode config
  if (existsSync(join(projectRoot, 'opencode.json'))) {
    return { targets: ['opencode'] };
  }

  // Check for Claude config
  if (existsSync(join(projectRoot, 'claude.json')) || existsSync(join(projectRoot, '.clauderc'))) {
    return { targets: ['claude'] };
  }

  // Default to standard agents
  return { targets: ['agents'] };
}

export function getDiscoveredTargets(projectRoot: string): Target[] {
  const config = discoverConfig(projectRoot);
  return config.targets ?? [];
}
