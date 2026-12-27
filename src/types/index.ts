export type {
  BaseCommandArgs,
  SyncArgs,
  InitArgs,
  ValidateArgs,
  DiffArgs,
  CliArgs,
  FlagDefinition,
  FlagParseResult,
  FlagStrategy,
  SubcommandDefinition,
  CommandResult,
} from './cli';
export type {
  Config,
  Target,
  TARGET_NAMES,
  ConflictMode,
  SyncConfig,
  TransformConfig,
  PathsConfig,
  LoadedConfig,
} from './config';
export { FILE_EXTENSION } from './constants';
export { ERROR_CODES } from './errors';
export type { ErrorCode, ErrorContext, ValidationErrorDetail } from './errors';
export type { SyncOptions, SyncResult, SyncManifest, FileManifestEntry } from './sync';
export type { TargetDefinition, TargetConfig } from './targets';
