// Structured error classes
import { ERROR_CODES, ErrorCode, ErrorContext } from '@/types/index.js';

export class AgenticToolboxError extends Error {
  public readonly code: ErrorCode;
  public readonly context: Record<string, unknown>;
  public readonly path?: string;
  public readonly target?: string;

  constructor(context: ErrorContext) {
    super(context.message);
    this.name = this.constructor.name;
    this.code = context.code;
    this.context = context.details || {};
    this.path = context.path;
    this.target = context.target;

    // Maintains proper stack trace in V8 environments
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  toJSON(): object {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      context: this.context,
      path: this.path,
      target: this.target,
      stack: this.stack,
    };
  }
}

export class ConfigError extends AgenticToolboxError {
  constructor(context: ErrorContext) {
    super(context);
    this.name = 'ConfigError';
  }
}

export class SyncError extends AgenticToolboxError {
  constructor(context: ErrorContext) {
    super(context);
    this.name = 'SyncError';
  }
}

export class TransformError extends AgenticToolboxError {
  constructor(context: ErrorContext) {
    super(context);
    this.name = 'TransformError';
  }
}

export class ParseError extends AgenticToolboxError {
  constructor(context: ErrorContext) {
    super(context);
    this.name = 'ParseError';
  }
}

export class FsError extends AgenticToolboxError {
  constructor(context: ErrorContext) {
    super(context);
    this.name = 'FsError';
  }
}

export class CliError extends AgenticToolboxError {
  constructor(context: ErrorContext) {
    super(context);
    this.name = 'CliError';
  }
}

export class ValidationError extends AgenticToolboxError {
  constructor(context: ErrorContext) {
    super(context);
    this.name = 'ValidationError';
  }
}

// Error code groups - values sourced from the canonical ERROR_CODES
export const ConfigErrorCode = {
  CONFIG_NOT_FOUND: ERROR_CODES.CONFIG_NOT_FOUND,
  CONFIG_INVALID_JSON: ERROR_CODES.CONFIG_INVALID_JSON,
  CONFIG_VALIDATION_FAILED: ERROR_CODES.CONFIG_VALIDATION_FAILED,
  CONFIG_UNKNOWN_TARGET: ERROR_CODES.CONFIG_UNKNOWN_TARGET,
  CONFIG_UNKNOWN_FIELD: ERROR_CODES.CONFIG_UNKNOWN_FIELD,
} as const;
export type ConfigErrorCode = (typeof ConfigErrorCode)[keyof typeof ConfigErrorCode];

export const SyncErrorCode = {
  SYNC_TARGET_FAILED: ERROR_CODES.SYNC_TARGET_FAILED,
  SYNC_DIRECTORY_CLEANUP_FAILED: ERROR_CODES.SYNC_DIRECTORY_CLEANUP_FAILED,
  SYNC_FILE_READ_FAILED: ERROR_CODES.SYNC_FILE_READ_FAILED,
  SYNC_FILE_WRITE_FAILED: ERROR_CODES.SYNC_FILE_WRITE_FAILED,
  SYNC_FILE_COPY_FAILED: ERROR_CODES.SYNC_FILE_COPY_FAILED,
  SYNC_MERGE_FAILED: ERROR_CODES.SYNC_MERGE_FAILED,
} as const;
export type SyncErrorCode = (typeof SyncErrorCode)[keyof typeof SyncErrorCode];

export const TransformErrorCode = {
  TRANSFORM_PARSE_FAILED: ERROR_CODES.TRANSFORM_PARSE_FAILED,
  TRANSFORM_STRIP_FAILED: ERROR_CODES.TRANSFORM_STRIP_FAILED,
  TRANSFORM_REASSEMBLE_FAILED: ERROR_CODES.TRANSFORM_REASSEMBLE_FAILED,
} as const;
export type TransformErrorCode = (typeof TransformErrorCode)[keyof typeof TransformErrorCode];

export const ParseErrorCode = {
  YAML_PARSE_FAILED: ERROR_CODES.YAML_PARSE_FAILED,
  YAML_STRINGIFY_FAILED: ERROR_CODES.YAML_STRINGIFY_FAILED,
} as const;
export type ParseErrorCode = (typeof ParseErrorCode)[keyof typeof ParseErrorCode];

export const FsErrorCode = {
  FS_READ_FAILED: ERROR_CODES.FS_READ_FAILED,
  FS_WRITE_FAILED: ERROR_CODES.FS_WRITE_FAILED,
  FS_COPY_FAILED: ERROR_CODES.FS_COPY_FAILED,
  FS_REMOVE_FAILED: ERROR_CODES.FS_REMOVE_FAILED,
  FS_PATH_RESOLUTION_FAILED: ERROR_CODES.FS_PATH_RESOLUTION_FAILED,
} as const;
export type FsErrorCode = (typeof FsErrorCode)[keyof typeof FsErrorCode];

export const CliErrorCode = {
  CLI_INVALID_ARGS: ERROR_CODES.CLI_INVALID_ARGS,
  CLI_UNKNOWN_COMMAND: ERROR_CODES.CLI_UNKNOWN_COMMAND,
} as const;
export type CliErrorCode = (typeof CliErrorCode)[keyof typeof CliErrorCode];

export const ValidationErrorCode = {
  VALIDATION_FAILED: ERROR_CODES.VALIDATION_FAILED,
} as const;
export type ValidationErrorCode = (typeof ValidationErrorCode)[keyof typeof ValidationErrorCode];