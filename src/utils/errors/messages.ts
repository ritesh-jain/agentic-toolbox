// Centralized error message builders for consistent formatting across the toolkit.
// Pure constants module: no imports, no side effects.
export const MESSAGES = {
  invalidArgs: (detail: string): string => `Invalid arguments: ${detail}`,
  unknownFlag: (flag: string): string => `Unknown flag: ${flag}`,
  flagRequiresValue: (flag: string): string => `Flag ${flag} requires a value`,
  unsupportedFlagType: (type: string): string => `Unsupported flag type: ${type}`,
  configInvalidJson: (path: string): string => `Failed to parse config file: ${path}`,
  configValidationFailed: 'Config validation failed',
  pathTraversal: (p: string, root: string): string =>
    `Path traversal detected: "${p}" resolves outside project root "${root}"`,
  configMustBeJson: (p: string): string =>
    `Config file must be a JSON file (.json), got: "${p}"`,
} as const;