// Configuration types
export interface Config {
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

export interface SyncConfig {
  incremental?: boolean;
  backup?: boolean;
}

export interface TransformConfig {
  preserveComments?: boolean;
}

export interface PathsConfig {
  agents?: string;
  skills?: string;
}

export interface LoadedConfig extends Config {
  resolvedTargets: Target[];
}