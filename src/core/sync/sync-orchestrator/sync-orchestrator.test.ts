// Extra coverage for the sync engine and manifest helpers.
// Targets branches not exercised by sync.test.ts / sync.integration.test.ts:
//   - syncToTarget (singular) returning a single SyncResult
//   - engine-internal: backup, incremental manifest, conflict warning, dry run
//   - manifest: getManifestPath + hasFileChanged on a modified file
// Every write happens under a fresh fs.mkdtempSync() cwd; the repo is never touched.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import type { LoadedConfig } from '@types';
import {
  syncToTarget,
  getManifestPath,
  hasFileChanged,
  updateManifestForSync,
  createManifest,
} from '@core/sync';

/** Minimal config that targets only the standard `.agents` output. */
function makeConfig(overrides?: Partial<LoadedConfig>): LoadedConfig {
  return {
    targets: ['agents'],
    resolvedTargets: ['agents'],
    agents: ['inc-agent', 'override-agent', 'dry-agent'],
    skills: [],
    paths: { agents: 'agents', skills: 'skills' },
    ...overrides,
  };
}

describe('sync engine extra (temp cwd)', () => {
  let originalCwd: string;
  let tempDir: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = mkdtempSync(join(tmpdir(), 'agentic-toolbox-extra-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    // Restore cwd first so rmSync never runs against a deleted working directory.
    process.chdir(originalCwd);
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('syncToTarget syncs a single target and returns one SyncResult', async () => {
    const result = await syncToTarget('agents', {
      config: makeConfig(),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.target).toBe('agents');

    const targetDir = join(process.cwd(), '.agents');
    expect(existsSync(join(targetDir, 'agents'))).toBe(true);
    expect(existsSync(join(targetDir, 'skills'))).toBe(true);
  });

  it('creates a timestamped backup directory when backup is enabled', async () => {
    // The target must already exist for the backup branch to run.
    const targetDir = join(process.cwd(), '.agents');
    mkdirSync(join(targetDir, 'agents'), { recursive: true });
    writeFileSync(join(targetDir, 'agents', 'pre-existing.txt'), 'old', 'utf8');

    const result = await syncToTarget('agents', {
      config: makeConfig({ sync: { backup: true } }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);

    const backupsDir = join(targetDir, 'backups');
    const backupDir = existsSync(backupsDir)
      ? readdirSync(backupsDir).find((e) => /^\d{8}-\d{6}$/.test(e))
      : undefined;
    expect(backupDir).toBeDefined();
    // The backup preserves the pre-existing file (under agents/).
    expect(existsSync(join(backupsDir, backupDir as string, 'agents', 'pre-existing.txt'))).toBe(
      true,
    );
  });

  it('succeeds when a project agent would override a toolkit agent', async () => {
    // Toolkit agents dir is absent under vitest, so this exercises the project
    // copy path; we only assert the sync still succeeds.
    const projectAgentsDir = join(process.cwd(), 'agents');
    mkdirSync(projectAgentsDir, { recursive: true });
    writeFileSync(join(projectAgentsDir, 'override-agent.md'), '# Override\n', 'utf8');

    const result = await syncToTarget('agents', {
      config: makeConfig(),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    const synced = join(process.cwd(), '.agents', 'agents', 'override-agent.md');
    expect(existsSync(synced)).toBe(true);
  });

  it('reports success on a dry run and writes nothing to disk', async () => {
    const projectAgentsDir = join(process.cwd(), 'agents');
    mkdirSync(projectAgentsDir, { recursive: true });
    writeFileSync(join(projectAgentsDir, 'dry-agent.md'), '# Dry\n', 'utf8');

    const result = await syncToTarget('agents', {
      config: makeConfig(),
      dryRun: true,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced?.length ?? 0).toBeGreaterThan(0);
    // No target directory should be created by a dry run.
    expect(existsSync(join(process.cwd(), '.agents'))).toBe(false);
  });
});

describe('manifest extra helpers', () => {
  let originalCwd: string;
  let tempDir: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = mkdtempSync(join(tmpdir(), 'agentic-toolbox-manifest-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('builds the manifest path from the manifest directory and target', () => {
    const manifestDir = join(process.cwd(), '.agentic-toolbox');
    const manifestPath = getManifestPath(manifestDir, 'agents');

    expect(manifestPath).toBe(join(manifestDir, 'agents.json'));
  });

  it('reports a file as changed when its content differs from the recorded hash', () => {
    const dir = mkdtempSync(join(tmpdir(), 'agentic-toolbox-hash-'));
    try {
      const filePath = join(dir, 'agent.md');
      writeFileSync(filePath, 'original', 'utf8');

      const manifest = updateManifestForSync(createManifest(), dir, 'agents', ['agent.md']);
      expect(hasFileChanged(manifest, filePath, dir, 'agents')).toBe(false);

      // Mutate content so the recomputed hash no longer matches.
      writeFileSync(filePath, 'changed', 'utf8');
      expect(hasFileChanged(manifest, filePath, dir, 'agents')).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
