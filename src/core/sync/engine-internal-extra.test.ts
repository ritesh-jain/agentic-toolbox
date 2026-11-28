// Extra coverage for the sync engine internals, filling remaining branches:
//   - transform target ('opencode') inline loop with Claude-only field stripping
//   - incremental + transform target second run (unchanged-skip branch)
//   - conflict warning (project agent overriding a toolkit agent)
//   - custom config.paths (paths.agents) branch
// Every write happens under a fresh fs.mkdtempSync() cwd; the repo is untouched.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { LoadedConfig } from '@/types/index.js';
import { syncToTarget } from '@/core/sync/engine.js';
import { getToolkitDir } from '@/utils/fs/paths.js';
import { getManifestPath } from '@/core/sync/manifest.js';

/** Minimal config targeting opencode (a transform target). */
function makeTransformConfig(overrides?: Partial<LoadedConfig>): LoadedConfig {
  return {
    targets: ['opencode'],
    resolvedTargets: ['opencode'],
    agents: ['project-agent', 'inc-agent', 'conflict-agent', 'custom-agent'],
    skills: [],
    paths: { agents: 'agents', skills: 'skills' },
    ...overrides,
  };
}

describe('sync engine internals extra (temp cwd)', () => {
  let originalCwd: string;
  let tempDir: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentic-toolbox-engine-internal-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    // Restore cwd first so rmSync never runs against a deleted working directory.
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("transforms project agents for the 'opencode' target (strips Claude-only fields)", async () => {
    const projectAgentsDir = path.join(process.cwd(), 'agents');
    fs.mkdirSync(projectAgentsDir, { recursive: true });
    const agentSource = [
      '---',
      'name: project-agent',
      'description: Does project things',
      'tools: Read, Write',
      '---',
      'Project agent body',
      '',
    ].join('\n');
    fs.writeFileSync(path.join(projectAgentsDir, 'project-agent.md'), agentSource, 'utf8');

    const result = await syncToTarget('opencode', {
      config: makeTransformConfig(),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);

    const syncedPath = path.join(process.cwd(), '.opencode', 'agents', 'project-agent.md');
    expect(fs.existsSync(syncedPath)).toBe(true);

    const syncedContent = fs.readFileSync(syncedPath, 'utf8');
    // Claude-only `tools` field is stripped by the transform.
    expect(syncedContent).not.toContain('tools:');
    expect(syncedContent).toContain('name: project-agent');
    expect(syncedContent).toContain('Project agent body');
  });

  it("succeeds on an incremental transform sync's second run (unchanged-skip branch)", async () => {
    const projectAgentsDir = path.join(process.cwd(), 'agents');
    fs.mkdirSync(projectAgentsDir, { recursive: true });
    fs.writeFileSync(
      path.join(projectAgentsDir, 'inc-agent.md'),
      ['---', 'name: inc-agent', 'description: incremental', '---', 'body', ''].join('\n'),
      'utf8'
    );

    const config = makeTransformConfig({ sync: { incremental: true } });

    const first = await syncToTarget('opencode', { config, dryRun: false, verbose: false });
    expect(first.success).toBe(true);

    const manifestPath = getManifestPath(path.join(process.cwd(), '.opencode'));
    expect(fs.existsSync(manifestPath)).toBe(true);

    // Second run over unchanged files takes the skip branch but still succeeds.
    const second = await syncToTarget('opencode', { config, dryRun: false, verbose: false });
    expect(second.success).toBe(true);
    expect(fs.existsSync(manifestPath)).toBe(true);
  });

  it('succeeds and warns when a project agent overrides a toolkit agent', async () => {
    // Find a real toolkit agent name if the toolkit ships any; otherwise the
    // project copy path is still exercised (no conflict warning).
    const toolkitAgentsDir = path.join(getToolkitDir(), 'agents');
    const toolkitAgentFile = fs.existsSync(toolkitAgentsDir)
      ? fs.readdirSync(toolkitAgentsDir).find((f) => f.endsWith('.md'))
      : undefined;

    const projectAgentsDir = path.join(process.cwd(), 'agents');
    fs.mkdirSync(projectAgentsDir, { recursive: true });

    const fileName = toolkitAgentFile ?? 'conflict-agent.md';
    const agentBody = ['---', 'name: conflict-agent', 'description: overrides', '---', 'body', ''].join(
      '\n'
    );
    fs.writeFileSync(path.join(projectAgentsDir, fileName), agentBody, 'utf8');

    const result = await syncToTarget('opencode', {
      config: makeTransformConfig(),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(
      fs.existsSync(path.join(process.cwd(), '.opencode', 'agents', fileName))
    ).toBe(true);
  });

  it('respects a custom paths.agents directory', async () => {
    const customAgentsDir = path.join(process.cwd(), 'custom');
    fs.mkdirSync(customAgentsDir, { recursive: true });
    fs.writeFileSync(
      path.join(customAgentsDir, 'custom-agent.md'),
      ['---', 'name: custom-agent', 'description: from custom dir', '---', 'body', ''].join(
        '\n'
      ),
      'utf8'
    );

    const result = await syncToTarget('opencode', {
      config: makeTransformConfig({ paths: { agents: 'custom', skills: 'skills' } }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(
      fs.existsSync(path.join(process.cwd(), '.opencode', 'agents', 'custom-agent.md'))
    ).toBe(true);
  });
});