import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { runCli } from '@/cli/run-cli.js';
import type { CommandResult } from '@/types/index.js';

let originalCwd: string;
let tempDir: string;

beforeEach(() => {
  originalCwd = process.cwd();
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'run-cli-test-'));
});

afterEach(() => {
  process.chdir(originalCwd);
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('runCli', () => {
  it('returns success for --version', async () => {
    const result = await runCli(['--version']);
    expect(result).toEqual({ success: true, exitCode: 0 });
  });

  it('returns success for -V', async () => {
    const result = await runCli(['-V']);
    expect(result).toEqual({ success: true, exitCode: 0 });
  });

  it('returns success for --help', async () => {
    const result = await runCli(['--help']);
    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
  });

  it('returns failure when no command is provided', async () => {
    const result = await runCli([]);
    expect(result.success).toBe(false);
    expect(result.exitCode).toBe(1);
  });

  it('returns failure for an unknown command', async () => {
    const result = await runCli(['bogus']);
    expect(result.success).toBe(false);
    expect(result.exitCode).toBe(1);
  });

  it('returns a CommandResult for a valid command with no config', async () => {
    process.chdir(tempDir);
    const result: CommandResult = await runCli(['validate']);
    expect(typeof result.success).toBe('boolean');
    expect(typeof result.exitCode).toBe('number');
  });

  it('returns exitCode 1 for --json with no command', async () => {
    process.chdir(tempDir);
    const result = await runCli(['--json']);
    expect(result.exitCode).toBe(1);
  });
});