import { describe, it, expect } from 'vitest';
import { Writable } from 'node:stream';
import { ConsoleLogger } from './console.js';

interface Capture {
  stream: NodeJS.WritableStream;
  read: () => string;
}

// Build an in-memory writable stream that captures everything written to it.
function createCapture(): Capture {
  let data = '';
  const stream = new Writable({
    write(chunk: unknown, _encoding, callback) {
      data += String(chunk);
      callback();
    },
  });
  return { stream, read: () => data };
}

function createLogger(): {
  logger: ConsoleLogger;
  out: Capture;
  err: Capture;
} {
  const out = createCapture();
  const err = createCapture();
  const logger = new ConsoleLogger({
    stream: out.stream,
    errorStream: err.stream,
    useColor: false,
  });
  return { logger, out, err };
}

describe('ConsoleLogger', () => {
  it('writes info() output to the standard stream with an [INFO] prefix', () => {
    const { logger, out, err } = createLogger();

    logger.info('hello world');

    expect(out.read()).toContain('[INFO]');
    expect(out.read()).toContain('hello world');
    expect(err.read()).toBe('');
  });

  it('writes error() output to the error stream with an [ERROR] prefix', () => {
    const { logger, out, err } = createLogger();

    logger.error('something broke');

    expect(err.read()).toContain('[ERROR]');
    expect(err.read()).toContain('something broke');
    expect(out.read()).toBe('');
  });

  it('suppresses info() when the level is set to error', () => {
    const { logger, out, err } = createLogger();

    logger.setLevel('error');
    logger.info('should be hidden');

    expect(out.read()).toBe('');

    logger.error('should be shown');

    expect(err.read()).toContain('should be shown');
  });

  it('raw() writes with no level prefix', () => {
    const { logger, out } = createLogger();

    logger.raw('machine output');

    const output = out.read();
    expect(output).toBe('machine output\n');
    expect(output).not.toContain('[INFO]');
  });
});