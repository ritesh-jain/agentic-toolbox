// Target type contracts. Runtime target registry, metadata, validation, and
// transforms live in src/targets (tier above utils, below config/sync/cli).
import type { Target } from './config';

export interface TargetDefinition {
  name: Target;
  value: Target;
  description: string;
  directory: string;
}

export type TargetConfig = TargetDefinition;
