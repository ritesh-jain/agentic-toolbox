// Type-surface smoke test for levels.ts (pure types; no runtime logic).
import { describe, it, expect } from 'vitest';
import type { LogLevel, LoggerOptions, Logger } from './levels';

describe('logging levels (types)', () => {
  it('enumerates the LogLevel values', () => {
    const levels: LogLevel[] = ['debug', 'info', 'warn', 'error', 'success'];
    expect(levels).toHaveLength(5);
  });

  it('constructs LoggerOptions', () => {
    const options: LoggerOptions = { level: 'debug', useColor: false };
    expect(options.level).toBe('debug');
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
    expect(typeof logger.info).toBe('function');
  });
});
