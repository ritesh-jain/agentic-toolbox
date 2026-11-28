import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { validateCommand } from './validate.js';
import { DEFAULT_CONFIG_NAME } from '@/utils/fs/paths.js';
import { ConfigError, ConfigErrorCode } from '@/utils/errors/classes.js';
import type { ValidateArgs } from '@/types/index.js';

let originalCwd: string;
let tempDir: string;
beforeEach(() => {
  originalCwd = process.cwd();
  tempDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'atx-validate-')));
  process.chdir(tempDir);
});
afterEach(() => {
  process.chdir(originalCwd);
  fs.rmSync(tempDir, { recursive: true, force: true });
});
const writeConfig = (c: string): void => fs.writeFileSync(path.join(tempDir, DEFAULT_CONFIG_NAME), c, 'utf8');

describe('validateCommand', () => {
  it('succeeds for a valid config', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }));
    const r = await validateCommand({} satisfies ValidateArgs);
    expect(r.success).toBe(true);
  });

  it('reports project agent/skill counts', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }));
    fs.mkdirSync(path.join(tempDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'agents', 'a.md'), '# a\n', 'utf8');
    fs.mkdirSync(path.join(tempDir, 'skills', 's'), { recursive: true });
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