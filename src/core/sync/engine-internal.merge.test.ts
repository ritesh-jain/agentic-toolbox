// Branch-coverage tests (round 3) for the sync engine internals
// (engine-internal.ts). Complements engine-internal-branch.test.ts,
// engine-internal-branch2.test.ts and engine-internal-extra.test.ts by
// exercising the conditional branches those files leave untouched:
//   - incremental + transform target: second run hits the unchanged-skip branch
//     and still persists the manifest
//   - backup true (pre-existing target -> .bak-<ts>) AND backup false (no backup,
//     stale target cleaned)
//   - conflict warning path (project agent overriding a toolkit agent)
//   - custom config.paths.agents directory
//   - empty selection (agents:[] skills:[]) -> filesSynced []
//   - non-transform 'agents' target filtered copy (subset selection)
//   - dryRun: preview lists files but writes/deletes nothing (no target dir)
//   - skills sync subset selection (skillWanted true/false branches)
//   - error path: an unwritable target shape makes the impl return success:false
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

/** Write a minimal skill directory (with a SKILL.md) under `dir`. */
function writeSkill(dir: string, name: string): string {
  const skillDir = path.join(dir, name);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), `# ${name}\n`, 'utf8');
  return skillDir;
}

describe('sync engine internals branch coverage round 3 (temp cwd)', () => {
  let originalCwd: string;
  let tempDir: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentic-toolbox-engine-internal-branch3-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    // Restore cwd first so rmSync never runs against a deleted working directory.
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('incremental + transform target: second run skips unchanged file and saves the manifest', async () => {
    writeAgent(path.join(process.cwd(), 'agents'), 'inc3-agent');

    const config = makeConfig({
      agents: ['inc3-agent'],
      sync: { incremental: true },
    });

    const targetDir = path.join(process.cwd(), '.opencode');
    const manifestPath = getManifestPath(targetDir);

    const first = await syncToTarget('opencode', { config, dryRun: false, verbose: false });
    expect(first.success).toBe(true);
    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(path.join(targetDir, 'agents', 'inc3-agent.md'))).toBe(true);

    const second = await syncToTarget('opencode', { config, dryRun: false, verbose: false });
    expect(second.success).toBe(true);
    // The unchanged-skip branch still records the file in filesSynced.
    expect(second.filesSynced).toContain('agents/inc3-agent.md');
    // Manifest is re-persisted after the second run.
    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(path.join(targetDir, 'agents', 'inc3-agent.md'))).toBe(true);
  });

  it('creates a timestamped backup when sync.backup is true and the target exists', async () => {
    const targetDir = path.join(process.cwd(), '.opencode');
    fs.mkdirSync(path.join(targetDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(targetDir, 'agents', 'stale3.md'), 'old', 'utf8');

    writeAgent(path.join(process.cwd(), 'agents'), 'bk3-agent');

    const config = makeConfig({
      agents: ['bk3-agent'],
      sync: { backup: true },
    });

    const result = await syncToTarget('opencode', { config, dryRun: false, verbose: false });
    expect(result.success).toBe(true);

    const backupDir = fs
      .readdirSync(process.cwd())
      .find((entry) => entry.startsWith('.opencode.bak-'));
    expect(backupDir).toBeDefined();
    expect(fs.existsSync(path.join(process.cwd(), backupDir as string))).toBe(true);
    expect(fs.existsSync(path.join(targetDir, 'agents', 'bk3-agent.md'))).toBe(true);
  });

  it('does not create a backup when sync.backup is false (stale target is cleaned)', async () => {
    const targetDir = path.join(process.cwd(), '.opencode');
    fs.mkdirSync(path.join(targetDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(targetDir, 'agents', 'stale3.md'), 'old', 'utf8');

    writeAgent(path.join(process.cwd(), 'agents'), 'nobk3-agent');

    const config = makeConfig({
      agents: ['nobk3-agent'],
      sync: { backup: false },
    });

    const result = await syncToTarget('opencode', { config, dryRun: false, verbose: false });
    expect(result.success).toBe(true);

    // No .bak-<ts> directory should exist.
    const backupDir = fs
      .readdirSync(process.cwd())
      .find((entry) => entry.startsWith('.opencode.bak-'));
    expect(backupDir).toBeUndefined();

    // Full (non-incremental) mode wiped the stale file and wrote the selected one.
    expect(fs.existsSync(path.join(targetDir, 'agents', 'stale3.md'))).toBe(false);
    expect(fs.existsSync(path.join(targetDir, 'agents', 'nobk3-agent.md'))).toBe(true);
  });

  it('succeeds on the project-agent override path (conflict warning branch)', async () => {
    // Reuse a real toolkit agent name when present to exercise the warn branch;
    // otherwise the project copy path is still exercised and must succeed.
    const toolkitAgentsDir = path.join(getToolkitDir(), 'agents');
    const toolkitAgentFile = fs.existsSync(toolkitAgentsDir)
      ? fs.readdirSync(toolkitAgentsDir).find((f) => f.endsWith('.md'))
      : undefined;

    const fileName = toolkitAgentFile ?? 'conflict3-agent.md';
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
    writeAgent(path.join(process.cwd(), 'custom3'), 'custom3-agent');

    const result = await syncToTarget('opencode', {
      config: makeConfig({
        agents: ['custom3-agent'],
        paths: { agents: 'custom3', skills: 'skills' },
      }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(
      fs.existsSync(path.join(process.cwd(), '.opencode', 'agents', 'custom3-agent.md'))
    ).toBe(true);
  });

  it('syncs nothing for an empty selection (agents:[] skills:[])', async () => {
    writeAgent(path.join(process.cwd(), 'agents'), 'ignored3-agent');

    const result = await syncToTarget('opencode', {
      config: makeConfig({ agents: [], skills: [] }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toEqual([]);
    expect(
      fs.existsSync(path.join(process.cwd(), '.opencode', 'agents', 'ignored3-agent.md'))
    ).toBe(false);
  });

  it("non-transform 'agents' target copies only the selected subset", async () => {
    const projectAgentsDir = path.join(process.cwd(), 'agents');
    writeAgent(projectAgentsDir, 'keep3-agent');
    writeAgent(projectAgentsDir, 'drop3-agent');

    const result = await syncToTarget('agents', {
      config: makeConfig({
        targets: ['agents'],
        resolvedTargets: ['agents'],
        agents: ['keep3-agent'],
      }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toEqual(['agents/keep3-agent.md']);

    const outDir = path.join(process.cwd(), '.agents', 'agents');
    expect(fs.existsSync(path.join(outDir, 'keep3-agent.md'))).toBe(true);
    expect(fs.existsSync(path.join(outDir, 'drop3-agent.md'))).toBe(false);
  });

  it('dryRun lists would-be-synced files but writes/deletes nothing', async () => {
    writeAgent(path.join(process.cwd(), 'agents'), 'dry3-agent');

    const targetDir = path.join(process.cwd(), '.opencode');

    const result = await syncToTarget('opencode', {
      config: makeConfig({ agents: ['dry3-agent'] }),
      dryRun: true,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.message).toMatch(/Dry run complete/);
    expect(result.filesSynced).toContain('agents/dry3-agent.md');
    // No target directory, no manifest, nothing written.
    expect(fs.existsSync(targetDir)).toBe(false);
  });

  it('copies only the selected skill dirs (skillWanted true/false branches)', async () => {
    const projectSkillsDir = path.join(process.cwd(), 'skills');
    writeSkill(projectSkillsDir, 'alpha3-skill');
    writeSkill(projectSkillsDir, 'beta3-skill');

    const result = await syncToTarget('opencode', {
      config: makeConfig({
        agents: [],
        skills: ['alpha3-skill'],
      }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toEqual(['skills/alpha3-skill/']);

    const outSkillsDir = path.join(process.cwd(), '.opencode', 'skills');
    expect(fs.existsSync(path.join(outSkillsDir, 'alpha3-skill', 'SKILL.md'))).toBe(true);
    expect(fs.existsSync(path.join(outSkillsDir, 'beta3-skill'))).toBe(false);
  });

  it('returns success:false when the target cannot be created (error path)', async () => {
    // Make the target path a regular file. With incremental mode the destructive
    // cleanup is skipped, so createTargetDirectories() hits an ENOTDIR/EXISTS
    // condition and the impl resolves to a failed SyncResult rather than throwing.
    const targetDir = path.join(process.cwd(), '.opencode');
    fs.writeFileSync(targetDir, 'not a directory', 'utf8');

    writeAgent(path.join(process.cwd(), 'agents'), 'err3-agent');

    const result = await syncToTarget('opencode', {
      config: makeConfig({
        agents: ['err3-agent'],
        sync: { incremental: true },
      }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Failed to sync/);
    expect(result.error).toBeInstanceOf(Error);
  });
});