import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { initCommand } from './init';
import { DEFAULT_CONFIG_NAME } from '@utils';
import type { InitArgs } from '@types';

const promptState = vi.hoisted(() => ({ mode: 'targets' }));
vi.mock('@inquirer/prompts', () => ({
  checkbox: async (opts: { message: string }) => {
    if (promptState.mode === 'cancel') {
      const e = new Error('cancelled');
      e.name = 'ExitPromptError';
      throw e;
    }
    if (opts.message.includes('agents')) return ['agent-creator'];
    if (opts.message.includes('skills')) return ['skill-creator'];
    return ['opencode'];
  },
  select: async () => 'warn',
}));

let originalCwd: string;
let tempDir: string;
beforeEach(() => {
  originalCwd = process.cwd();
  tempDir = mkdtempSync(join(tmpdir(), 'atx-init-'));
  process.chdir(tempDir);
});
afterEach(() => {
  process.chdir(originalCwd);
  rmSync(tempDir, { recursive: true, force: true });
});

const configPath = (): string => join(tempDir, DEFAULT_CONFIG_NAME);
const writeConfig = (c: string): void => writeFileSync(configPath(), c, 'utf8');

describe('initCommand', () => {
  it('writes a config with provided targets (prompts skipped)', async () => {
    const r = await initCommand({ targets: ['opencode', 'claude'] } satisfies InitArgs);
    expect(r.success).toBe(true);
    const w = JSON.parse(readFileSync(configPath(), 'utf8')) as {
      targets: string[];
      agents: string[];
      skills: string[];
    };
    expect(w.targets).toEqual(['opencode', 'claude']);
    expect(w.agents).toEqual([]);
    expect(w.skills).toEqual([]);
  });

  it('defaults to [agents] for an empty targets array', async () => {
    const r = await initCommand({ targets: [] } satisfies InitArgs);
    expect(r.success).toBe(true);
    const w = JSON.parse(readFileSync(configPath(), 'utf8')) as { targets: string[] };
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
    const w = JSON.parse(readFileSync(configPath(), 'utf8')) as { targets: string[] };
    expect(w.targets).toEqual(['claude']);
  });

  it('applies verbose and noColor flags', async () => {
    expect(
      (
        await initCommand({
          targets: ['opencode'],
          verbose: true,
          noColor: true,
        } satisfies InitArgs)
      ).success,
    ).toBe(true);
  });

  it('interactive: prompts for targets, agents, skills (no args.targets)', async () => {
    promptState.mode = 'targets';
    const r = await initCommand({} satisfies InitArgs);
    expect(r.success).toBe(true);
    const w = JSON.parse(readFileSync(configPath(), 'utf8')) as {
      targets: string[];
      agents: string[];
      skills: string[];
    };
    expect(w.targets).toEqual(['opencode']);
    expect(w.agents).toEqual(['agent-creator']);
    expect(w.skills).toEqual(['skill-creator']);
  });

  it('interactive cancel (ExitPromptError) returns success:false exit 0', async () => {
    promptState.mode = 'cancel';
    const r = await initCommand({} satisfies InitArgs);
    expect(r.success).toBe(false);
    expect(r.exitCode).toBe(0);
  });
});
