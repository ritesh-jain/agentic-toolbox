export {
  discoverConfig,
  getDiscoveredTargets,
  loadConfig,
  CURRENT_CONFIG_VERSION,
  validateConfig,
  createDefaultConfig,
  migrateConfig,
} from './config';
export type { ValidationResult } from './config';
export {
  decideConflict,
  getManifestPath,
  loadManifest,
  saveManifest,
  createManifest,
  computeFileHash,
  createFileEntry,
  hasFileChanged,
  updateManifestForSync,
  mergeAgents,
  mergeSkills,
  createSelector,
  syncToTargets,
  syncToTarget,
  syncTarget,
  BaseTarget,
  AgentsTarget,
  ClaudeTarget,
  TARGET_CONFIGS,
  getTargetConfig,
  getAllTargetConfigs,
  getTargetNames,
  OpenCodeTarget,
} from './sync';
export type { ConflictDecision, MergeResult, MergeContext, Selector } from './sync';
export {
  parseFrontmatter,
  stringifyFrontmatter,
  extractFrontmatterDelimiters,
  parseFrontmatterDocument,
  stringifyDocument,
  defaultTransformPipeline,
  reassembleContent,
  stripFields,
  transformAgentContent,
} from './transform';
export type { ParsedDocument } from './transform';
