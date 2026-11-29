// Configuration types
export interface Config {
  /** Config schema version. Optional (legacy configs omit it); defaults to 1. */
  version?: number;
  targets?: Target[];
  /** Agent names to sync (empty/omitted = sync none). */
  agents?: string[];
  /** Skill names to sync (empty/omitted = sync none). */
  skills?: string[];
  sync?: SyncConfig;
  transform?: TransformConfig;
  paths?: PathsConfig;
}

export type Target = 'opencode' | 'claude' | 'agents';

export type ConflictMode = 'overwrite' | 'warn' | 'backup';

export interface SyncConfig {
  backup?: boolean;
  /** What to do when a destination file already exists. Default: warn. */
  conflict?: ConflictMode;
}

export interface TransformConfig {
  preserveComments?: boolean;
}

export interface PathsConfig {
  agents?: string;
  skills?: string;
  /** Directory (relative to project root) for per-target sync manifests. Default: ".agentic-toolbox". */
  manifest?: string;
}

export interface LoadedConfig extends Config {
  resolvedTargets: Target[];
}
