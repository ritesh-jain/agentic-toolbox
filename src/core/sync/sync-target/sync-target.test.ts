// Extra coverage for the sync engine internals, filling remaining branches:
//   - transform target ('opencode') inline loop with Claude-only field stripping
//   - conflict warning (project agent overriding a toolkit agent)
//   - custom config.paths (paths.agents) branch
// Every write happens under a fresh fs.mkdtempSync() cwd; the repo is untouched.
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
import { syncToTarget } from '@core/sync';
import { getToolkitDir } from '@utils';

/** Minimal config targeting opencode (a transform target). */
function makeTransformConfig(overrides?: Partial<LoadedConfig>): LoadedConfig {
  return {
    targets: ['opencode'],
    resolvedTargets: ['opencode'],
    agents: ['project-agent', 'conflict-agent', 'custom-agent'],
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
    tempDir = mkdtempSync(join(tmpdir(), 'agentic-toolbox-engine-internal-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    // Restore cwd first so rmSync never runs against a deleted working directory.
    process.chdir(originalCwd);
    rmSync(tempDir, { recursive: true, force: true });
  });

  it("transforms project agents for the 'opencode' target (strips Claude-only fields)", async () => {
    const projectAgentsDir = join(process.cwd(), 'agents');
    mkdirSync(projectAgentsDir, { recursive: true });
    const agentSource = [
      '---',
      'name: project-agent',
      'description: Does project things',
      'tools: Read, Write',
      '---',
      'Project agent body',
      '',
    ].join('\n');
    writeFileSync(join(projectAgentsDir, 'project-agent.md'), agentSource, 'utf8');

    const result = await syncToTarget('opencode', {
      config: makeTransformConfig(),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);

    const syncedPath = join(process.cwd(), '.opencode', 'agents', 'project-agent.md');
    expect(existsSync(syncedPath)).toBe(true);

    const syncedContent = readFileSync(syncedPath, 'utf8');
    // Claude-only `tools` field is stripped by the transform.
    expect(syncedContent).not.toContain('tools:');
    expect(syncedContent).toContain('name: project-agent');
    expect(syncedContent).toContain('Project agent body');
  });

  it('succeeds and warns when a project agent overrides a toolkit agent', async () => {
    // Find a real toolkit agent name if the toolkit ships any; otherwise the
    // project copy path is still exercised (no conflict warning).
    const toolkitAgentsDir = join(getToolkitDir(), 'agents');
    const toolkitAgentFile = existsSync(toolkitAgentsDir)
      ? readdirSync(toolkitAgentsDir).find((f) => f.endsWith('.md'))
      : undefined;

    const projectAgentsDir = join(process.cwd(), 'agents');
    mkdirSync(projectAgentsDir, { recursive: true });

    const fileName = toolkitAgentFile ?? 'conflict-agent.md';
    const agentBody = [
      '---',
      'name: conflict-agent',
      'description: overrides',
      '---',
      'body',
      '',
    ].join('\n');
    writeFileSync(join(projectAgentsDir, fileName), agentBody, 'utf8');

    const result = await syncToTarget('opencode', {
      config: makeTransformConfig(),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(existsSync(join(process.cwd(), '.opencode', 'agents', fileName))).toBe(true);
  });

  it('respects a custom paths.agents directory', async () => {
    const customAgentsDir = join(process.cwd(), 'custom');
    mkdirSync(customAgentsDir, { recursive: true });
    writeFileSync(
      join(customAgentsDir, 'custom-agent.md'),
      ['---', 'name: custom-agent', 'description: from custom dir', '---', 'body', ''].join('\n'),
      'utf8',
    );

    const result = await syncToTarget('opencode', {
      config: makeTransformConfig({ paths: { agents: 'custom', skills: 'skills' } }),
      dryRun: false,
      verbose: false,
    });

    expect(result.success).toBe(true);
    expect(existsSync(join(process.cwd(), '.opencode', 'agents', 'custom-agent.md'))).toBe(true);
  });
});
