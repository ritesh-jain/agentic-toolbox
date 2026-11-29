import { describe, it, expect } from 'vitest';
import { Writable } from 'node:stream';
import { ConsoleLogger, createLogger } from './console';

interface Capture {
  stream: NodeJS.WritableStream;
  read: () => string;
}

// In-memory writable stream that captures everything written to it.
function createCapture(): Capture {
  let data = '';
  const stream = new Writable({
    write(chunk: unknown, _encoding, callback) {
      data += String(chunk);
      callback();
    },
  });
  return {
    stream,
    read: () => {
      const out = data;
      data = '';
      return out;
    },
  };
}

// In-memory writable stream that also reports isTTY = true, enabling the
// colored output path.
function createTtyCapture(): Capture {
  let data = '';
  const stream = new Writable({
    write(chunk: unknown, _encoding, callback) {
      data += String(chunk);
      callback();
    },
  });
  (stream as { isTTY?: boolean }).isTTY = true;
  return {
    stream,
    read: () => {
      const out = data;
      data = '';
      return out;
    },
  };
}

function createHarness(): {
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

describe('ConsoleLogger extra coverage', () => {
  it('defaults to info level and disables color when the stream has no isTTY', () => {
    const out = createCapture();
    const err = createCapture();
    const logger = new ConsoleLogger({
      stream: out.stream,
      errorStream: err.stream,
    });

    // Level defaults to info: debug suppressed, info passes.
    logger.debug('hidden');
    logger.info('shown');

    const output = out.read();
    expect(output).not.toContain('hidden');
    expect(output).toContain('shown');
    // No ANSI codes when useColor is false (non-TTY stream).
    expect(output).not.toContain('\u001b[');
  });

  it('setColor(true) enables ANSI colors for a TTY stream; setColor(false) disables them', () => {
    const out = createTtyCapture();
    const err = createCapture();
    const logger = new ConsoleLogger({
      stream: out.stream,
      errorStream: err.stream,
      useColor: false,
    });

    logger.setColor(true);
    logger.info('colored');

    expect(out.read()).toContain('\u001b[');

    // Switch colors off again and confirm plain prefix is used.
    out.read();
    logger.setColor(false);
    logger.info('plain');

    const plain = out.read();
    expect(plain).not.toContain('\u001b[');
    expect(plain).toContain('[INFO]');
  });

  it('setStream / setErrorStream update the target streams; getters return them', () => {
    const { logger } = createHarness();
    const newOut = createCapture();
    const newErr = createCapture();

    logger.setStream?.(newOut.stream);
    logger.setErrorStream?.(newErr.stream);

    expect(logger.getStream()).toBe(newOut.stream);
    expect(logger.getErrorStream()).toBe(newErr.stream);

    logger.info('routed');
    logger.error('routed error');

    expect(newOut.read()).toContain('routed');
    expect(newErr.read()).toContain('routed error');
  });

  it('setJson(true) emits JSON lines for info/warn/error with level/runId/message', () => {
    const { logger, out, err } = createHarness();

    logger.setJson?.(true);
    logger.info('json info');
    logger.warn('json warn');
    logger.error('json error');

    const infoEntry = JSON.parse(out.read().trim()) as Record<string, unknown>;
    expect(infoEntry.level).toBe('info');
    expect(infoEntry.runId).toBe('');
    expect(infoEntry.message).toBe('json info');

    const errLines = err
      .read()
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(errLines).toHaveLength(2);
    expect(errLines[0]?.level).toBe('warn');
    expect(errLines[0]?.message).toBe('json warn');
    expect(errLines[1]?.level).toBe('error');
    expect(errLines[1]?.message).toBe('json error');
  });

  it('setJson(true) includes an args array when arguments are provided', () => {
    const { logger, out } = createHarness();

    logger.setJson?.(true);
    logger.info('with args', 'a', 42, true);

    const entry = JSON.parse(out.read().trim()) as Record<string, unknown>;
    expect(entry.args).toEqual(['a', '42', 'true']);
  });

  it('setRunId is reflected in JSON output', () => {
    const { logger, out } = createHarness();

    logger.setJson?.(true);
    logger.setRunId?.('abc123');
    logger.info('tagged');

    const entry = JSON.parse(out.read().trim()) as Record<string, unknown>;
    expect(entry.runId).toBe('abc123');
  });

  it('shouldLog filters by level (debug suppressed at info, success passes at info)', () => {
    const { logger, out } = createHarness();

    // Default level is info.
    logger.debug('debug hidden');
    logger.success('success shown');

    const output = out.read();
    expect(output).not.toContain('debug hidden');
    expect(output).toContain('success shown');
    expect(output).toContain('[OK]');
  });

  it('colorize produces ANSI codes when useColor is true via a TTY stream', () => {
    const out = createTtyCapture();
    const err = createCapture();
    const logger = new ConsoleLogger({
      stream: out.stream,
      errorStream: err.stream,
      useColor: false,
    });

    logger.setColor(true);
    logger.info('info colored');

    const output = out.read();
    // Blue info prefix: \x1b[34m[INFO]\x1b[0m
    expect(output).toContain('\u001b[34m');
    expect(output).toContain('\u001b[0m');
    expect(output).toContain('info colored');
  });

  it('createLogger() factory returns a ConsoleLogger', () => {
    const out = createCapture();
    const err = createCapture();
    const logger = createLogger({
      stream: out.stream,
      errorStream: err.stream,
      useColor: false,
    });

    expect(logger).toBeInstanceOf(ConsoleLogger);

    logger.info('from factory');
    expect(out.read()).toContain('from factory');
  });
});
