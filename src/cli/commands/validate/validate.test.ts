import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { validateCommand } from './validate';
import { DEFAULT_CONFIG_NAME, ConfigError, ConfigErrorCode } from '@utils';
import type { ValidateArgs } from '@types';

let originalCwd: string;
let tempDir: string;
beforeEach(() => {
  originalCwd = process.cwd();
  tempDir = realpathSync(mkdtempSync(join(tmpdir(), 'atx-validate-')));
  process.chdir(tempDir);
});
afterEach(() => {
  process.chdir(originalCwd);
  rmSync(tempDir, { recursive: true, force: true });
});
const writeConfig = (c: string): void =>
  writeFileSync(join(tempDir, DEFAULT_CONFIG_NAME), c, 'utf8');

describe('validateCommand', () => {
  it('succeeds for a valid config', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }));
    const r = await validateCommand({} satisfies ValidateArgs);
    expect(r.success).toBe(true);
  });

  it('reports project agent/skill counts', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }));
    mkdirSync(join(tempDir, 'agents'), { recursive: true });
    writeFileSync(join(tempDir, 'agents', 'a.md'), '# a\n', 'utf8');
    mkdirSync(join(tempDir, 'skills', 's'), { recursive: true });
    expect((await validateCommand({ verbose: true } satisfies ValidateArgs)).success).toBe(true);
  });

  it('fails on invalid JSON with ConfigError', async () => {
    writeConfig('{ not valid json');
    const r = await validateCommand({} satisfies ValidateArgs);
    expect(r.success).toBe(false);
    expect(r.error).toBeInstanceOf(ConfigError);
    expect((r.error as ConfigError).code).toBe(ConfigErrorCode.CONFIG_INVALID_JSON);
  });

  it('fails on unknown target / unknown field', async () => {
    writeConfig(JSON.stringify({ targets: ['nope'] }));
    expect((await validateCommand({} satisfies ValidateArgs)).success).toBe(false);
    writeConfig(JSON.stringify({ targets: ['agents'], bogus: true }));
    expect((await validateCommand({} satisfies ValidateArgs)).success).toBe(false);
  });
});
