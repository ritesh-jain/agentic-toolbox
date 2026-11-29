import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { initCommand } from './init';
import { DEFAULT_CONFIG_NAME } from '@utils';
import type { InitArgs } from '@types';

let originalCwd: string;
let tempDir: string;
beforeEach(() => {
  originalCwd = process.cwd();
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atx-init-extra-'));
  process.chdir(tempDir);
});
afterEach(() => {
  process.chdir(originalCwd);
  fs.rmSync(tempDir, { recursive: true, force: true });
});
const cp = (): string => path.join(tempDir, DEFAULT_CONFIG_NAME);

describe('initCommand extra branches', () => {
  it('verbose + noColor together', async () => {
    const r = await initCommand({
      targets: ['opencode'],
      verbose: true,
      noColor: true,
    } satisfies InitArgs);
    expect(r.success).toBe(true);
    expect(fs.existsSync(cp())).toBe(true);
  });

  it('empty targets array falls back to [agents]', async () => {
    const r = await initCommand({ targets: [] } satisfies InitArgs);
    expect(r.success).toBe(true);
    expect((JSON.parse(fs.readFileSync(cp(), 'utf8')) as { targets: string[] }).targets).toEqual([
      'agents',
    ]);
  });

  it('force overwrites existing', async () => {
    fs.writeFileSync(cp(), JSON.stringify({ targets: ['agents'] }));
    const r = await initCommand({ targets: ['claude'], force: true } satisfies InitArgs);
    expect(r.success).toBe(true);
    expect((JSON.parse(fs.readFileSync(cp(), 'utf8')) as { targets: string[] }).targets).toEqual([
      'claude',
    ]);
  });
});
