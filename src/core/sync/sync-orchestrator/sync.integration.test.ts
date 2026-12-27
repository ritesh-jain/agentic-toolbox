// Integration test: real sync cycle into a throwaway temp working directory.
// All writes happen under a fresh fs.mkdtempSync(os.tmpdir()) cwd; the repo is never touched.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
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
import { syncToTargets } from '@core/sync';
import { getToolkitDir } from '@utils';

/** Minimal config that targets only the standard `.agents` output. */
function makeConfig(): LoadedConfig {
  return {
    targets: ['agents'],
    resolvedTargets: ['agents'],
    agents: ['project-agent', 'dry-run-agent', 'sample-agent', 'conflict-agent'],
    skills: [],
    paths: { agents: 'agents', skills: 'skills' },
  };
}

/** List `.md` files (filenames only) in a directory, or [] when it is absent. */
function listMarkdown(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }
  return readdirSync(dir).filter((f) => f.endsWith('.md'));
}

describe('sync integration (real cycle in temp cwd)', () => {
  let originalCwd: string;
  let tempDir: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = mkdtempSync(join(tmpdir(), 'agentic-toolbox-sync-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    // Restore cwd first so rmSync never runs against a deleted working directory.
    process.chdir(originalCwd);
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('creates the .agents target with agents/ and skills/ subdirs and copies toolkit agents', async () => {
    const toolkitAgentsDir = join(getToolkitDir(), 'agents');
    const expectedAgentFiles = listMarkdown(toolkitAgentsDir);

    const results = await syncToTargets({ config: makeConfig(), dryRun: false, verbose: false });

    expect(results).toHaveLength(1);
    expect(results[0]?.success).toBe(true);

    const targetDir = join(process.cwd(), '.agents');
    expect(existsSync(targetDir)).toBe(true);
    expect(existsSync(join(targetDir, 'agents'))).toBe(true);
    expect(existsSync(join(targetDir, 'skills'))).toBe(true);

    // Only assert copied toolkit files when the toolkit agents dir is present.
    if (expectedAgentFiles.length > 0) {
      const synced = listMarkdown(join(targetDir, 'agents'));
      expect(synced.length).toBeGreaterThanOrEqual(1);
      for (const file of expectedAgentFiles) {
        expect(synced).toContain(file);
      }
    }
  });

  it('lets a project agent override a toolkit agent of the same name', async () => {
    const toolkitAgentsDir = join(getToolkitDir(), 'agents');
    const toolkitFiles = listMarkdown(toolkitAgentsDir);
    // Prefer a real toolkit filename so this is a genuine override; fall back gracefully.
    const overrideName = toolkitFiles[0] ?? 'sample-agent.md';

    const projectAgentsDir = join(process.cwd(), 'agents');
    mkdirSync(projectAgentsDir, { recursive: true });
    const projectContent = `# Project Override\n\nProject content wins for ${overrideName}.\n`;
    writeFileSync(join(projectAgentsDir, overrideName), projectContent, 'utf8');

    const results = await syncToTargets({ config: makeConfig(), dryRun: false, verbose: false });

    expect(results[0]?.success).toBe(true);

    const syncedPath = join(process.cwd(), '.agents', 'agents', overrideName);
    expect(existsSync(syncedPath)).toBe(true);
    // `agents` target does not transform content, so the project version must win verbatim.
    expect(readFileSync(syncedPath, 'utf8')).toBe(projectContent);
  });

  it('does not write anything on a dry run but still reports filesSynced', async () => {
    // Seed a project agent so filesSynced is guaranteed to be populated.
    const projectAgentsDir = join(process.cwd(), 'agents');
    mkdirSync(projectAgentsDir, { recursive: true });
    writeFileSync(join(projectAgentsDir, 'dry-run-agent.md'), '# Dry Run\n', 'utf8');

    const results = await syncToTargets({ config: makeConfig(), dryRun: true, verbose: false });

    expect(results).toHaveLength(1);
    expect(results[0]?.success).toBe(true);
    expect(results[0]?.filesSynced?.length ?? 0).toBeGreaterThan(0);

    // No target directory should have been created by a dry run.
    expect(existsSync(join(process.cwd(), '.agents'))).toBe(false);
  });
});
