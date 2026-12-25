export { decideConflict } from './conflict';
export type { ConflictDecision } from './conflict';
export {
  getManifestPath,
  loadManifest,
  saveManifest,
  createManifest,
  computeFileHash,
  createFileEntry,
  hasFileChanged,
  updateManifestForSync,
} from './manifest';
export { mergeAgents, mergeSkills } from './merger';
export type { MergeResult, MergeContext } from './merger';
export { createSelector } from './selection';
export type { Selector } from './selection';
export { syncToTargets, syncToTarget } from './sync-orchestrator';
export { syncTarget } from './sync-target';
export {
  BaseTarget,
  AgentsTarget,
  ClaudeTarget,
  TARGET_CONFIGS,
  getTargetConfig,
  getAllTargetConfigs,
  getTargetNames,
  OpenCodeTarget,
} from './targets';
