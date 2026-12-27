import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { syncCommand } from './sync';
import { DEFAULT_CONFIG_NAME } from '@utils';
import type { SyncArgs } from '@types';

let originalCwd: string;
let tempDir: string;

beforeEach(() => {
  originalCwd = process.cwd();
  tempDir = mkdtempSync(join(tmpdir(), 'atx-sync-'));
  process.chdir(tempDir);
});
afterEach(() => {
  process.chdir(originalCwd);
  rmSync(tempDir, { recursive: true, force: true });
});

function writeConfig(contents: string): void {
  writeFileSync(join(tempDir, DEFAULT_CONFIG_NAME), contents, 'utf8');
}
const defaultConfig = (): void => writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

describe('syncCommand', () => {
  it('runs a real sync and creates target dirs', async () => {
    defaultConfig();
    const r = await syncCommand({} satisfies SyncArgs);
    expect(r.success).toBe(true);
    expect(existsSync(join(tempDir, '.agents', 'agents'))).toBe(true);
    expect(existsSync(join(tempDir, '.agents', 'skills'))).toBe(true);
  });

  it('dry run writes nothing', async () => {
    defaultConfig();
    const r = await syncCommand({ dryRun: true } satisfies SyncArgs);
    expect(r.success).toBe(true);
    expect(existsSync(join(tempDir, '.agents'))).toBe(false);
  });

  it('honors quiet and verbose', async () => {
    defaultConfig();
    expect((await syncCommand({ dryRun: true, quiet: true } satisfies SyncArgs)).success).toBe(
      true,
    );
    expect((await syncCommand({ dryRun: true, verbose: true } satisfies SyncArgs)).success).toBe(
      true,
    );
  });

  it('validates targets provided via args', async () => {
    defaultConfig();
    const r = await syncCommand({ targets: ['opencode'], dryRun: true } satisfies SyncArgs);
    expect(r.success).toBe(true);
  });

  it('returns success:false when config is invalid JSON (catch branch)', async () => {
    writeConfig('{ not valid json');
    const r = await syncCommand({} satisfies SyncArgs);
    expect(r.success).toBe(false);
    expect(r.exitCode).toBe(1);
    expect(r.error).toBeInstanceOf(Error);
  });
});
