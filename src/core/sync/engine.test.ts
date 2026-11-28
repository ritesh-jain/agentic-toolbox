// Extra coverage for the sync engine and manifest helpers.
// Targets branches not exercised by sync.test.ts / sync.integration.test.ts:
//   - syncToTarget (singular) returning a single SyncResult
//   - engine-internal: backup, incremental manifest, conflict warning, dry run
//   - manifest: getManifestPath + hasFileChanged on a modified file
// Every write happens under a fresh fs.mkdtempSync() cwd; the repo is never touched.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { LoadedConfig } from '@/types/index.js';
import { syncToTarget } from '@/core/sync/engine.js';
import {
  getManifestPath,
  hasFileChanged,
  updateManifestForSync,
  createManifest,
} from '@/core/sync/manifest.js';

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
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentic-toolbox-extra-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    // Restore cwd first so rmSync never runs against a deleted working directory.
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('syncToTarget syncs a single target and returns one SyncResult', async () => {
    const result = await syncToTarget('agents', {
      config: makeConfig(),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.target).toBe('agents');

    const targetDir = path.join(process.cwd(), '.agents');
    expect(fs.existsSync(path.join(targetDir, 'agents'))).toBe(true);
    expect(fs.existsSync(path.join(targetDir, 'skills'))).toBe(true);
  });

  it('creates a timestamped backup directory when backup is enabled', async () => {
    // The target must already exist for the backup branch to run.
    const targetDir = path.join(process.cwd(), '.agents');
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(path.join(targetDir, 'pre-existing.txt'), 'old', 'utf8');

    const result = await syncToTarget('agents', {
      config: makeConfig({ sync: { backup: true } }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);

    const entries = fs.readdirSync(process.cwd());
    const backupDir = entries.find((e) => e.startsWith('.agents.bak-'));
    expect(backupDir).toBeDefined();
    // The backup preserves the pre-existing file.
    expect(fs.existsSync(path.join(process.cwd(), backupDir as string, 'pre-existing.txt'))).toBe(
      true
    );
  });

  it('writes a manifest on incremental sync and succeeds on a second run', async () => {
    // Seed a project agent so there is at least one file to track.
    const projectAgentsDir = path.join(process.cwd(), 'agents');
    fs.mkdirSync(projectAgentsDir, { recursive: true });
    fs.writeFileSync(path.join(projectAgentsDir, 'inc-agent.md'), '# Inc\n', 'utf8');

    const config = makeConfig({ sync: { incremental: true } });

    const first = await syncToTarget('agents', { config, dryRun: false, verbose: false });
    expect(first.success).toBe(true);

    const manifestPath = getManifestPath(path.join(process.cwd(), '.agents'));
    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(path.basename(manifestPath)).toBe('.agentic-toolbox-manifest.json');

    // Second incremental run over unchanged files still succeeds and keeps the manifest.
    const second = await syncToTarget('agents', { config, dryRun: false, verbose: false });
    expect(second.success).toBe(true);
    expect(fs.existsSync(manifestPath)).toBe(true);
  });

  it('succeeds when a project agent would override a toolkit agent', async () => {
    // Toolkit agents dir is absent under vitest, so this exercises the project
    // copy path; we only assert the sync still succeeds.
    const projectAgentsDir = path.join(process.cwd(), 'agents');
    fs.mkdirSync(projectAgentsDir, { recursive: true });
    fs.writeFileSync(path.join(projectAgentsDir, 'override-agent.md'), '# Override\n', 'utf8');

    const result = await syncToTarget('agents', {
      config: makeConfig(),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    const synced = path.join(process.cwd(), '.agents', 'agents', 'override-agent.md');
    expect(fs.existsSync(synced)).toBe(true);
  });

  it('reports success on a dry run and writes nothing to disk', async () => {
    const projectAgentsDir = path.join(process.cwd(), 'agents');
    fs.mkdirSync(projectAgentsDir, { recursive: true });
    fs.writeFileSync(path.join(projectAgentsDir, 'dry-agent.md'), '# Dry\n', 'utf8');

    const result = await syncToTarget('agents', {
      config: makeConfig(),
      dryRun: true,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced?.length ?? 0).toBeGreaterThan(0);
    // No target directory should be created by a dry run.
    expect(fs.existsSync(path.join(process.cwd(), '.agents'))).toBe(false);
  });
});

describe('manifest extra helpers', () => {
  let originalCwd: string;
  let tempDir: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentic-toolbox-manifest-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('builds the manifest path from the target directory', () => {
    const targetDir = path.join(process.cwd(), '.agents');
    const manifestPath = getManifestPath(targetDir);

    expect(manifestPath).toBe(path.join(targetDir, '.agentic-toolbox-manifest.json'));
  });

  it('reports a file as changed when its content differs from the recorded hash', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentic-toolbox-hash-'));
    try {
      const filePath = path.join(dir, 'agent.md');
      fs.writeFileSync(filePath, 'original', 'utf8');

      const manifest = updateManifestForSync(createManifest(), dir, 'agents', ['agent.md']);
      expect(hasFileChanged(manifest, filePath, dir, 'agents')).toBe(false);

      // Mutate content so the recomputed hash no longer matches.
      fs.writeFileSync(filePath, 'changed', 'utf8');
      expect(hasFileChanged(manifest, filePath, dir, 'agents')).toBe(true);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});