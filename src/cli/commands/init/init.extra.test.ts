import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { initCommand } from './init';
import { DEFAULT_CONFIG_NAME } from '@utils';
import type { InitArgs } from '@types';

let originalCwd: string;
let tempDir: string;
beforeEach(() => {
  originalCwd = process.cwd();
  tempDir = mkdtempSync(join(tmpdir(), 'atx-init-extra-'));
  process.chdir(tempDir);
});
afterEach(() => {
  process.chdir(originalCwd);
  rmSync(tempDir, { recursive: true, force: true });
});
const cp = (): string => join(tempDir, DEFAULT_CONFIG_NAME);

describe('initCommand extra branches', () => {
  it('verbose + noColor together', async () => {
    const r = await initCommand({
      targets: ['opencode'],
      verbose: true,
      noColor: true,
    } satisfies InitArgs);
    expect(r.success).toBe(true);
    expect(existsSync(cp())).toBe(true);
  });

  it('empty targets array falls back to [agents]', async () => {
    const r = await initCommand({ targets: [] } satisfies InitArgs);
    expect(r.success).toBe(true);
    expect((JSON.parse(readFileSync(cp(), 'utf8')) as { targets: string[] }).targets).toEqual([
      'agents',
    ]);
  });

  it('force overwrites existing', async () => {
    writeFileSync(cp(), JSON.stringify({ targets: ['agents'] }));
    const r = await initCommand({ targets: ['claude'], force: true } satisfies InitArgs);
    expect(r.success).toBe(true);
    expect((JSON.parse(readFileSync(cp(), 'utf8')) as { targets: string[] }).targets).toEqual([
      'claude',
    ]);
  });
});
