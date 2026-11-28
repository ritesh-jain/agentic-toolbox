import { describe, it, expect } from 'vitest';

import {
  AgenticToolboxError,
  ConfigError,
  SyncError,
  TransformError,
  ParseError,
  FsError,
  CliError,
  ValidationError,
} from './classes.js';
import { ERROR_CODES } from '@/types/index.js';

describe('AgenticToolboxError', () => {
  it('is an Error with the message from the context', () => {
    const err = new AgenticToolboxError({
      code: ERROR_CODES.CONFIG_NOT_FOUND,
      message: 'boom',
    });

    expect(err).toBeInstanceOf(Error);
    expect(err.message).toBe('boom');
    expect(err.name).toBe('AgenticToolboxError');
  });

  it('exposes code, context, path and target', () => {
    const err = new AgenticToolboxError({
      code: ERROR_CODES.SYNC_FILE_READ_FAILED,
      message: 'read failed',
      details: { file: 'a.md' },
      path: '/tmp/a.md',
      target: 'opencode',
    });

    expect(err.code).toBe(ERROR_CODES.SYNC_FILE_READ_FAILED);
    expect(err.context).toEqual({ file: 'a.md' });
    expect(err.path).toBe('/tmp/a.md');
    expect(err.target).toBe('opencode');
  });

  it('defaults context to an empty object when details are omitted', () => {
    const err = new AgenticToolboxError({
      code: ERROR_CODES.CLI_INVALID_ARGS,
      message: 'no details',
    });

    expect(err.context).toEqual({});
    expect(err.path).toBeUndefined();
    expect(err.target).toBeUndefined();
  });

  it('serializes to JSON with all fields', () => {
    const err = new AgenticToolboxError({
      code: ERROR_CODES.VALIDATION_FAILED,
      message: 'invalid',
      details: { field: 'x' },
      path: '/p',
      target: 'claude',
    });

    const json = err.toJSON() as Record<string, unknown>;
    expect(json.name).toBe('AgenticToolboxError');
    expect(json.message).toBe('invalid');
    expect(json.code).toBe(ERROR_CODES.VALIDATION_FAILED);
    expect(json.context).toEqual({ field: 'x' });
    expect(json.path).toBe('/p');
    expect(json.target).toBe('claude');
    expect(typeof json.stack).toBe('string');
  });
});

describe('error subclasses', () => {
  const cases: Array<[string, new (ctx: ConstructorParameters<typeof AgenticToolboxError>[0]) => AgenticToolboxError]> = [
    ['ConfigError', ConfigError],
    ['SyncError', SyncError],
    ['TransformError', TransformError],
    ['ParseError', ParseError],
    ['FsError', FsError],
    ['CliError', CliError],
    ['ValidationError', ValidationError],
  ];

  it.each(cases)('%s sets its own name and inherits base behaviour', (name, Ctor) => {
    const err = new Ctor({
      code: ERROR_CODES.VALIDATION_FAILED,
      message: 'msg',
      details: { k: 1 },
      path: '/x',
      target: 'agents',
    });

    expect(err).toBeInstanceOf(AgenticToolboxError);
    expect(err.name).toBe(name);
    expect(err.message).toBe('msg');
    expect(err.code).toBe(ERROR_CODES.VALIDATION_FAILED);
    expect(err.context).toEqual({ k: 1 });
    expect(err.path).toBe('/x');
    expect(err.target).toBe('agents');
  });
});