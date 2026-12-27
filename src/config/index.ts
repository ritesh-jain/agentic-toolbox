export { discoverConfig, getDiscoveredTargets } from './discovery';
export { loadConfig } from './loader';
export {
  CURRENT_CONFIG_VERSION,
  validateConfig,
  createDefaultConfig,
  migrateConfig,
} from './schema';
export type { ValidationResult } from './schema';
