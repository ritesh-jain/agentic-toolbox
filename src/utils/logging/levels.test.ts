import { describe, it, expect } from 'vitest';

import type { LogLevel, LoggerOptions, Logger } from './levels.js';

describe('logging levels (type smoke)', () => {
  it('enumerates the supported LogLevel values', () => {
    const levels: LogLevel[] = ['debug', 'info', 'warn', 'error', 'success'];
    expect(levels).toHaveLength(5);
    expect(levels).toContain('debug');
    expect(levels).toContain('success');
  });

  it('constructs a LoggerOptions object', () => {
    const options: LoggerOptions = { level: 'debug', useColor: false };
    expect(options.level).toBe('debug');
    expect(options.useColor).toBe(false);
  });

  it('LoggerOptions can be empty', () => {
    const options: LoggerOptions = {};
    expect(options.level).toBeUndefined();
    expect(options.stream).toBeUndefined();
  });

  it('a Logger implementation satisfies the interface', () => {
    const logger: Logger = {
      setLevel: () => undefined,
      setColor: () => undefined,
      debug: () => undefined,
      info: () => undefined,
      warn: () => undefined,
      error: () => undefined,
      success: () => undefined,
      raw: () => undefined,
    };

    expect(typeof logger.raw).toBe('function');
    expect(typeof logger.setLevel).toBe('function');
  });
});