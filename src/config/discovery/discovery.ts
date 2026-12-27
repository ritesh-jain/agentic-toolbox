// Auto-discovery driven by each target's discovery markers.
import { existsSync } from 'fs';
import { join } from 'path';
import type { Config, Target } from '@types';
import { getTarget, getTargetNames } from '@targets';

export function discoverConfig(projectRoot: string): Config {
  for (const name of getTargetNames()) {
    const markers = getTarget(name).discoveryMarkers;
    if (markers.some((marker) => existsSync(join(projectRoot, marker)))) {
      return { targets: [name] };
    }
  }

  // Default to standard agents
  return { targets: ['agents'] };
}

export function getDiscoveredTargets(projectRoot: string): Target[] {
  const config = discoverConfig(projectRoot);
  return config.targets ?? [];
}
