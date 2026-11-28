import { describe, it, expect } from 'vitest';

import { ERROR_CODES, type ErrorCode } from './codes.js';

describe('ERROR_CODES', () => {
  it('is a non-empty object', () => {
    expect(typeof ERROR_CODES).toBe('object');
    expect(Object.keys(ERROR_CODES).length).toBeGreaterThan(0);
  });

  it('maps every key to a string equal to the key name', () => {
    for (const [key, value] of Object.entries(ERROR_CODES)) {
      expect(typeof value).toBe('string');
      expect(value).toBe(key);
    }
  });

  it('exposes the well-known codes', () => {
    expect(ERROR_CODES.CONFIG_NOT_FOUND).toBe('CONFIG_NOT_FOUND');
    expect(ERROR_CODES.SYNC_TARGET_FAILED).toBe('SYNC_TARGET_FAILED');
    expect(ERROR_CODES.TRANSFORM_PARSE_FAILED).toBe('TRANSFORM_PARSE_FAILED');
    expect(ERROR_CODES.YAML_PARSE_FAILED).toBe('YAML_PARSE_FAILED');
    expect(ERROR_CODES.FS_READ_FAILED).toBe('FS_READ_FAILED');
    expect(ERROR_CODES.CLI_INVALID_ARGS).toBe('CLI_INVALID_ARGS');
    expect(ERROR_CODES.CLI_UNKNOWN_COMMAND).toBe('CLI_UNKNOWN_COMMAND');
    expect(ERROR_CODES.VALIDATION_FAILED).toBe('VALIDATION_FAILED');
  });

  it('ErrorCode type accepts a known code value', () => {
    const code: ErrorCode = ERROR_CODES.VALIDATION_FAILED;
    expect(code).toBe('VALIDATION_FAILED');
  });
});