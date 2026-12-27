// Branch-coverage tests (round 4) for the sync engine internals
// (engine-internal.ts). Unlike the earlier branch/extra suites — which run with
// the real toolkit dir absent under vitest — this file mocks
// `@/utils/fs/paths.js` so `getToolkitDir()` returns a *temp* toolkit directory
// that actually contains `agents/` and `skills/`. That unlocks the
// toolkit-present code paths (toolkit agent/skill copy loops and their
// "not found" else-branches via a second mock that points at a missing dir).
//
// Covered here (temp cwd + temp toolkit):
//   - toolkit agent copied (transform target)
//   - project agent overrides toolkit agent (conflict warn)
//   - toolkit skill copied
//   - project skill overrides toolkit skill (conflict warn)
//   - empty selection (agents:[] skills:[]) -> filesSynced []
//   - backup true -> timestamped backups/<ts> directory
//   - custom config.paths.agents directory
//   - dryRun previews toolkit + project files but writes/deletes nothing
//   - toolkit dir missing -> "not found" else-branches (transform + non-transform)
//   - non-transform 'agents' target filtered copy + project-not-found branches
//   - error path: unwritable target shape resolves to success:false
//
// Every write happens under a fresh fs.mkdtempSync() cwd; the repo is untouched.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import type { LoadedConfig } from '@types';
import { syncToTarget } from '@core/sync';

// Mutable holder read by the mocked getToolkitDir(). Declared via vi.hoisted so
// it exists before the hoisted vi.mock factory runs.
const toolkitState = vi.hoisted(() => ({ dir: '' }));

vi.mock('@utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils')>();
  return {
    ...actual,
    getToolkitDir: () => toolkitState.dir,
  };
});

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
  mkdirSync(dir, { recursive: true });
  const filePath = join(dir, `${name}.md`);
  const content = ['---', `name: ${name}`, 'description: test agent', '---', body, ''].join('\n');
  writeFileSync(filePath, content, 'utf8');
  return filePath;
}

/** Write a minimal skill directory (with a SKILL.md) under `dir`. */
function writeSkill(dir: string, name: string): string {
  const skillDir = join(dir, name);
  mkdirSync(skillDir, { recursive: true });
  writeFileSync(join(skillDir, 'SKILL.md'), `# ${name}\n`, 'utf8');
  return skillDir;
}

describe('sync engine internals branch coverage round 4 (mocked toolkit dir)', () => {
  let originalCwd: string;
  let tempDir: string;
  let toolkitDir: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = mkdtempSync(join(tmpdir(), 'agentic-toolbox-engine-internal-branch4-'));
    toolkitDir = mkdtempSync(join(tmpdir(), 'agentic-toolbox-toolkit-branch4-'));
    // Toolkit dir that actually has agents/ and skills/ subdirectories.
    mkdirSync(join(toolkitDir, 'agents'), { recursive: true });
    mkdirSync(join(toolkitDir, 'skills'), { recursive: true });
    toolkitState.dir = toolkitDir;
    process.chdir(tempDir);
  });

  afterEach(() => {
    // Restore cwd first so rmSync never runs against a deleted working directory.
    process.chdir(originalCwd);
    rmSync(tempDir, { recursive: true, force: true });
    rmSync(toolkitDir, { recursive: true, force: true });
  });

  it('copies a toolkit agent for a transform target (project agents dir absent)', async () => {
    writeAgent(join(toolkitDir, 'agents'), 'tk-agent');

    const result = await syncToTarget('opencode', {
      config: makeConfig({ agents: ['tk-agent'] }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toContain('agents/tk-agent.md');
    const outPath = join(tempDir, '.opencode', 'agents', 'tk-agent.md');
    expect(existsSync(outPath)).toBe(true);
    expect(readFileSync(outPath, 'utf8')).toContain('name: tk-agent');
  });

  it('warns and lets a project agent override a toolkit agent (conflict branch)', async () => {
    writeAgent(join(toolkitDir, 'agents'), 'shared-agent');
    writeAgent(join(tempDir, 'agents'), 'shared-agent');

    const result = await syncToTarget('opencode', {
      config: makeConfig({ agents: ['shared-agent'] }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toContain('agents/shared-agent.md');
    expect(existsSync(join(tempDir, '.opencode', 'agents', 'shared-agent.md'))).toBe(true);
  });

  it('copies a toolkit skill (project skills dir absent)', async () => {
    writeSkill(join(toolkitDir, 'skills'), 'tk-skill');

    const result = await syncToTarget('opencode', {
      config: makeConfig({ agents: [], skills: ['tk-skill'] }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toEqual(['skills/tk-skill/']);
    expect(existsSync(join(tempDir, '.opencode', 'skills', 'tk-skill', 'SKILL.md'))).toBe(true);
  });

  it('warns and lets a project skill override a toolkit skill (conflict branch)', async () => {
    writeSkill(join(toolkitDir, 'skills'), 'shared-skill');
    writeSkill(join(tempDir, 'skills'), 'shared-skill');

    const result = await syncToTarget('opencode', {
      config: makeConfig({ agents: [], skills: ['shared-skill'] }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toContain('skills/shared-skill/');
    expect(existsSync(join(tempDir, '.opencode', 'skills', 'shared-skill', 'SKILL.md'))).toBe(true);
  });

  it('syncs nothing for an empty selection even when the toolkit has content', async () => {
    writeAgent(join(toolkitDir, 'agents'), 'ignored-agent');
    writeSkill(join(toolkitDir, 'skills'), 'ignored-skill');

    const result = await syncToTarget('opencode', {
      config: makeConfig({ agents: [], skills: [] }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toEqual([]);
    expect(existsSync(join(tempDir, '.opencode', 'agents', 'ignored-agent.md'))).toBe(false);
  });

  it('creates a timestamped backup when sync.backup is true and the target exists', async () => {
    const targetDir = join(tempDir, '.opencode');
    mkdirSync(join(targetDir, 'agents'), { recursive: true });
    writeFileSync(join(targetDir, 'agents', 'stale.md'), 'old', 'utf8');

    writeAgent(join(toolkitDir, 'agents'), 'bk-agent');

    const result = await syncToTarget('opencode', {
      config: makeConfig({ agents: ['bk-agent'], sync: { backup: true } }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    const backupsDir = join(targetDir, 'backups');
    const backupDir = existsSync(backupsDir)
      ? readdirSync(backupsDir).find((entry) => /^\d{8}-\d{6}$/.test(entry))
      : undefined;
    expect(backupDir).toBeDefined();
    expect(existsSync(join(backupsDir, backupDir as string))).toBe(true);
    expect(existsSync(join(targetDir, 'agents', 'bk-agent.md'))).toBe(true);
  });

  it('honors a custom config.paths.agents directory', async () => {
    writeAgent(join(tempDir, 'custom4'), 'custom-agent');

    const result = await syncToTarget('opencode', {
      config: makeConfig({
        agents: ['custom-agent'],
        paths: { agents: 'custom4', skills: 'skills' },
      }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(existsSync(join(tempDir, '.opencode', 'agents', 'custom-agent.md'))).toBe(true);
  });

  it('dryRun previews toolkit + project files but writes/deletes nothing', async () => {
    writeAgent(join(toolkitDir, 'agents'), 'dry-tk-agent');
    writeSkill(join(toolkitDir, 'skills'), 'dry-tk-skill');
    writeAgent(join(tempDir, 'agents'), 'dry-proj-agent');
    writeSkill(join(tempDir, 'skills'), 'dry-proj-skill');

    const targetDir = join(tempDir, '.opencode');

    const result = await syncToTarget('opencode', {
      config: makeConfig({
        agents: ['dry-tk-agent', 'dry-proj-agent'],
        skills: ['dry-tk-skill', 'dry-proj-skill'],
      }),
      dryRun: true,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(result.message).toMatch(/Dry run complete/);
    expect(result.filesSynced).toContain('agents/dry-tk-agent.md');
    expect(result.filesSynced).toContain('agents/dry-proj-agent.md');
    expect(result.filesSynced).toContain('skills/dry-tk-skill/');
    expect(result.filesSynced).toContain('skills/dry-proj-skill/');
    // Nothing written: no target directory.
    expect(existsSync(targetDir)).toBe(false);
  });

  it('transform target with a missing toolkit dir hits the not-found else-branches', async () => {
    // Point getToolkitDir at a directory that does not exist.
    toolkitState.dir = join(tempDir, 'no-such-toolkit');
    writeAgent(join(tempDir, 'agents'), 'proj-only-agent');
    writeSkill(join(tempDir, 'skills'), 'proj-only-skill');

    const result = await syncToTarget('opencode', {
      config: makeConfig({ agents: ['proj-only-agent'], skills: ['proj-only-skill'] }),
      dryRun: false,
      verbose: true,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toContain('agents/proj-only-agent.md');
    expect(result.filesSynced).toContain('skills/proj-only-skill/');
    expect(existsSync(join(tempDir, '.opencode', 'agents', 'proj-only-agent.md'))).toBe(true);
  });

  it("non-transform 'agents' target: toolkit copy, project override conflict, project skills absent", async () => {
    writeAgent(join(toolkitDir, 'agents'), 'shared');
    writeAgent(join(toolkitDir, 'agents'), 'only-toolkit');
    writeAgent(join(tempDir, 'agents'), 'shared');

    const result = await syncToTarget('agents', {
      config: makeConfig({
        targets: ['agents'],
        resolvedTargets: ['agents'],
        agents: ['shared'],
      }),
      dryRun: false,
      verbose: true,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toContain('agents/shared.md');
    const outDir = join(tempDir, '.agents', 'agents');
    expect(existsSync(join(outDir, 'shared.md'))).toBe(true);
    // Unselected toolkit agent is not copied.
    expect(existsSync(join(outDir, 'only-toolkit.md'))).toBe(false);
  });

  it("non-transform 'agents' target with a missing toolkit dir hits the not-found branches", async () => {
    toolkitState.dir = join(tempDir, 'no-such-toolkit');
    writeAgent(join(tempDir, 'agents'), 'proj-agent');

    const result = await syncToTarget('agents', {
      config: makeConfig({
        targets: ['agents'],
        resolvedTargets: ['agents'],
        agents: ['proj-agent'],
      }),
      dryRun: false,
      verbose: true,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toEqual(['agents/proj-agent.md']);
    expect(existsSync(join(tempDir, '.agents', 'agents', 'proj-agent.md'))).toBe(true);
  });

  it("non-transform 'agents' target: project agents + skills dirs absent (not-found logs)", async () => {
    writeAgent(join(toolkitDir, 'agents'), 'tk-only');
    writeSkill(join(toolkitDir, 'skills'), 'tk-only-skill');

    const result = await syncToTarget('agents', {
      config: makeConfig({
        targets: ['agents'],
        resolvedTargets: ['agents'],
        agents: ['tk-only'],
        skills: ['tk-only-skill'],
      }),
      dryRun: false,
      verbose: true,
    });

    expect(result.success).toBe(true);
    expect(result.filesSynced).toEqual(['agents/tk-only.md', 'skills/tk-only-skill/']);
  });

  it('returns success:false when the target cannot be created (error path)', async () => {
    // Make the target path a regular file. With conflict=warn the destructive
    // cleanup is skipped, so createTargetDirectories() hits an ENOTDIR/EXISTS
    // condition and the impl resolves to a failed SyncResult rather than throwing.
    const targetDir = join(tempDir, '.opencode');
    writeFileSync(targetDir, 'not a directory', 'utf8');
    writeAgent(join(toolkitDir, 'agents'), 'err-agent');

    const result = await syncToTarget('opencode', {
      config: makeConfig({ agents: ['err-agent'], sync: { conflict: 'warn' } }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Failed to sync/);
    expect(result.error).toBeInstanceOf(Error);
  });
});
