import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { initCommand } from './init.js';
import { DEFAULT_CONFIG_NAME } from '@/utils/fs/paths.js';
import type { InitArgs } from '@/types/index.js';

let originalCwd: string;
let tempDir: string;
beforeEach(() => {
  originalCwd = process.cwd();
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atx-init-'));
  process.chdir(tempDir);
});
afterEach(() => {
  process.chdir(originalCwd);
  fs.rmSync(tempDir, { recursive: true, force: true });
});

const configPath = (): string => path.join(tempDir, DEFAULT_CONFIG_NAME);
const writeConfig = (c: string): void => fs.writeFileSync(configPath(), c, 'utf8');

describe('initCommand', () => {
  it('writes a config with provided targets (prompts skipped)', async () => {
    const r = await initCommand({ targets: ['opencode', 'claude'] } satisfies InitArgs);
    expect(r.success).toBe(true);
    const w = JSON.parse(fs.readFileSync(configPath(), 'utf8')) as { targets: string[]; agents: string[]; skills: string[] };
    expect(w.targets).toEqual(['opencode', 'claude']);
    expect(w.agents).toEqual([]);
    expect(w.skills).toEqual([]);
  });

  it('defaults to [agents] for an empty targets array', async () => {
    const r = await initCommand({ targets: [] } satisfies InitArgs);
    expect(r.success).toBe(true);
    const w = JSON.parse(fs.readFileSync(configPath(), 'utf8')) as { targets: string[] };
    expect(w.targets).toEqual(['agents']);
  });

  it('errors when config exists without force', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }));
    const r = await initCommand({ targets: ['agents'] } satisfies InitArgs);
    expect(r.success).toBe(false);
    expect(r.exitCode).toBe(1);
  });

  it('overwrites with force', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }));
    const r = await initCommand({ targets: ['claude'], force: true } satisfies InitArgs);
    expect(r.success).toBe(true);
    const w = JSON.parse(fs.readFileSync(configPath(), 'utf8')) as { targets: string[] };
    expect(w.targets).toEqual(['claude']);
  });

  it('applies verbose and noColor flags', async () => {
    expect((await initCommand({ targets: ['opencode'], verbose: true, noColor: true } satisfies InitArgs)).success).toBe(true);
  });
});