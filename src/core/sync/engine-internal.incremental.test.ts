// Branch-coverage tests (round 2) for the sync engine internals
// (engine-internal.ts). Complements engine-internal-branch.test.ts and fills any
// remaining conditional branches:
//   - incremental + transform target: second run hits the unchanged-skip branch
//   - backup branch (sync.backup true with a pre-existing target -> .bak-<ts>)
//   - conflict warning path (project agent overriding a toolkit agent)
//   - custom config.paths.agents directory
//   - empty selection (agents:[] skills:[]) -> nothing synced
//   - non-transform 'agents' target filtered copy (subset selection)
//   - dryRun: preview lists files but writes/deletes nothing
// Every write happens under a fresh fs.mkdtempSync() cwd; the repo is untouched.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { LoadedConfig } from '@/types/index.js';
import { syncToTarget } from '@/core/sync/engine.js';
import { getToolkitDir } from '@/utils/fs/paths.js';
import { getManifestPath } from '@/core/sync/manifest.js';

/** Minimal config; override per-test via the partial. */
function makeConfig(overrides?: Partial<LoadedConfig>): LoadedConfig {
  return {
    targets: ['opencode'],
    resolvedTargets: ['opencode'],
    agents: [],
    skills: [],
    paths: { agents: 'agents', skills: 'skills' },
    ...overrides,
  };
}

/** Write a minimal, valid agent file into `dir` and return its path. */
function writeAgent(dir: string, name: string, body = 'body'): string {
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, `${name}.md`);
  const content = ['---', `name: ${name}`, 'description: test agent', '---', body, ''].join('\n');
  fs.writeFileSync(filePath, content, 'utf8');
  return filePath;
}

describe('sync engine internals branch coverage round 2 (temp cwd)', () => {
  let originalCwd: string;
  let tempDir: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentic-toolbox-engine-internal-branch2-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    // Restore cwd first so rmSync never runs against a deleted working directory.
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('incremental + transform target: second run hits the unchanged-skip branch', async () => {
    writeAgent(path.join(process.cwd(), 'agents'), 'inc2-agent');

    const config = makeConfig({
      agents: ['inc2-agent'],
      sync: { incremental: true },
    });

    const targetDir = path.join(process.cwd(), '.opencode');
    const manifestPath = getManifestPath(targetDir);

    const first = await syncToTarget('opencode', { config, dryRun: false, verbose: false });
    expect(first.success).toBe(true);
    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(path.join(targetDir, 'agents', 'inc2-agent.md'))).toBe(true);

    const second = await syncToTarget('opencode', { config, dryRun: false, verbose: false });
    expect(second.success).toBe(true);
    expect(second.filesSynced).toContain('agents/inc2-agent.md');
    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(path.join(targetDir, 'agents', 'inc2-agent.md'))).toBe(true);
  });

  it('creates a timestamped backup when sync.backup is set and the target exists', async () => {
    const targetDir = path.join(process.cwd(), '.opencode');
    fs.mkdirSync(path.join(targetDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(targetDir, 'agents', 'stale.md'), 'old', 'utf8');

    writeAgent(path.join(process.cwd(), 'agents'), 'bk2-agent');

    const config = makeConfig({
      agents: ['bk2-agent'],
      sync: { backup: true },
    });

    const result = await syncToTarget('opencode', { config, dryRun: false, verbose: false });
    expect(result.success).toBe(true);

    const backupDir = fs
      .readdirSync(process.cwd())
      .find((entry) => entry.startsWith('.opencode.bak-'));
    expect(backupDir).toBeDefined();
    expect(fs.existsSync(path.join(process.cwd(), backupDir as string))).toBe(true);

    expect(fs.existsSync(path.join(targetDir, 'agents', 'bk2-agent.md'))).toBe(true);
  });

  it('succeeds on the project-agent override path (conflict warning branch)', async () => {
    // Toolkit agents dir is absent under vitest, so reuse a real toolkit agent
    // name when available to exercise the warn branch; otherwise the project
    // copy path is still exercised and the sync must succeed.
    const toolkitAgentsDir = path.join(getToolkitDir(), 'agents');
    const toolkitAgentFile = fs.existsSync(toolkitAgentsDir)
      ? fs.readdirSync(toolkitAgentsDir).find((f) => f.endsWith('.md'))
      : undefined;

    const fileName = toolkitAgentFile ?? 'conflict2-agent.md';
    const agentName = fileName.replace(/\.md$/, '');
    writeAgent(path.join(process.cwd(), 'agents'), agentName);

    const result = await syncToTarget('opencode', {
      config: makeConfig({ agents: [agentName] }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toContain(`agents/${fileName}`);
    expect(
      fs.existsSync(path.join(process.cwd(), '.opencode', 'agents', fileName))
    ).toBe(true);
  });

  it('honors a custom config.paths.agents directory', async () => {
    writeAgent(path.join(process.cwd(), 'custom2'), 'custom2-agent');

    const result = await syncToTarget('opencode', {
      config: makeConfig({
        agents: ['custom2-agent'],
        paths: { agents: 'custom2', skills: 'skills' },
      }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(
      fs.existsSync(path.join(process.cwd(), '.opencode', 'agents', 'custom2-agent.md'))
    ).toBe(true);
  });

  it('syncs nothing for an empty selection (agents:[] skills:[])', async () => {
    writeAgent(path.join(process.cwd(), 'agents'), 'ignored2-agent');

    const result = await syncToTarget('opencode', {
      config: makeConfig({ agents: [], skills: [] }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toEqual([]);
    expect(
      fs.existsSync(path.join(process.cwd(), '.opencode', 'agents', 'ignored2-agent.md'))
    ).toBe(false);
  });

  it("non-transform 'agents' target copies only the selected subset", async () => {
    const projectAgentsDir = path.join(process.cwd(), 'agents');
    writeAgent(projectAgentsDir, 'keep2-agent');
    writeAgent(projectAgentsDir, 'drop2-agent');

    const result = await syncToTarget('agents', {
      config: makeConfig({
        targets: ['agents'],
        resolvedTargets: ['agents'],
        agents: ['keep2-agent'],
      }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toEqual(['agents/keep2-agent.md']);

    const outDir = path.join(process.cwd(), '.agents', 'agents');
    expect(fs.existsSync(path.join(outDir, 'keep2-agent.md'))).toBe(true);
    expect(fs.existsSync(path.join(outDir, 'drop2-agent.md'))).toBe(false);
  });

  it('dryRun lists would-be-synced files but writes/deletes nothing', async () => {
    // A project agent exists on disk and is selected, so the dry-run preview
    // should list it without creating the target directory.
    writeAgent(path.join(process.cwd(), 'agents'), 'dry2-agent');

    const targetDir = path.join(process.cwd(), '.opencode');

    const result = await syncToTarget('opencode', {
      config: makeConfig({ agents: ['dry2-agent'] }),
      dryRun: true,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.message).toMatch(/Dry run complete/);
    expect(result.filesSynced).toContain('agents/dry2-agent.md');
    // No target directory, no manifest, nothing written.
    expect(fs.existsSync(targetDir)).toBe(false);
  });
});