// Performance baseline for the sync engine (M3).
//
// Measures a representative sync workload end-to-end via the public
// `syncToTarget` API: a temp cwd is populated with project agents + skills,
// then synced to a target directory.
//
// Vitest 5 exposes `bench` as a test-context fixture (not a top-level export),
// so benchmarks are registered inside a test via `it('...', ({ bench }) => ...)`.
// Each registration carries its own `beforeEach`/`afterEach` (tinybench hooks
// that run OUTSIDE the timed region), giving every iteration a fresh temp cwd.
// The config uses `conflict: 'overwrite'`, which wipes the target dir before
// every run, so repeated iterations are deterministic (no "already exists —
// skipped" short-circuits skewing the numbers).
//
// Run with: `npm run bench`
import { describe, it, type BenchRegistration } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { LoadedConfig, Target } from '@/types/index.js';
import { syncToTarget } from '@/core/sync/index.js';

/** Build a realistic agent file (frontmatter includes fields opencode/claude strip). */
function agentSource(name: string): string {
  return [
    '---',
    `name: ${name}`,
    `description: Benchmark agent ${name} used to exercise the sync engine`,
    'tools: Read, Write, Bash',
    'permissionMode: default',
    'maxTurns: 10',
    '---',
    `# ${name}`,
    '',
    'This is the body of the benchmark agent. It exists so the transform and',
    'copy paths have real content to read, transform, and write to disk.',
    '',
  ].join('\n');
}

/** Build a realistic skill directory with a SKILL.md. */
function skillSource(name: string): string {
  return [
    '---',
    `name: ${name}`,
    `description: Benchmark skill ${name} used to exercise the sync engine`,
    'license: MIT',
    '---',
    '',
    `# ${name}`,
    '',
    'Skill body content for the benchmark workload.',
    '',
  ].join('\n');
}

/** Materialize `agentCount` agents + `skillCount` skills under a temp cwd. */
function writeWorkload(root: string, agentCount: number, skillCount: number): void {
  const agentsDir = path.join(root, 'agents');
  fs.mkdirSync(agentsDir, { recursive: true });
  for (let i = 1; i <= agentCount; i++) {
    const name = `agent-${i}`;
    fs.writeFileSync(path.join(agentsDir, `${name}.md`), agentSource(name), 'utf8');
  }

  const skillsDir = path.join(root, 'skills');
  for (let i = 1; i <= skillCount; i++) {
    const name = `skill-${i}`;
    const dir = path.join(skillsDir, name);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'SKILL.md'), skillSource(name), 'utf8');
  }
}

/** Minimal LoadedConfig selecting the first `agentCount`/`skillCount` names. */
function makeConfig(target: Target, agentCount: number, skillCount: number): LoadedConfig {
  const agents = Array.from({ length: agentCount }, (_, i) => `agent-${i + 1}`);
  const skills = Array.from({ length: skillCount }, (_, i) => `skill-${i + 1}`);
  return {
    targets: [target],
    resolvedTargets: [target],
    agents,
    skills,
    paths: { agents: 'agents', skills: 'skills' },
    // Overwrite => prepareTarget() wipes the target dir each run => deterministic.
    sync: { conflict: 'overwrite' },
  };
}

describe('sync engine performance (temp cwd)', () => {
  it('benchmarks representative sync workloads', async ({ bench }) => {
    // Register a benchmark with an isolated, deterministic temp cwd per iteration.
    const register = (
      name: string,
      target: Target,
      agentCount: number,
      skillCount: number
    ): BenchRegistration<string> => {
      let originalCwd = process.cwd();
      let tempDir = '';

      return bench(
        name,
        {
          beforeEach: () => {
            originalCwd = process.cwd();
            tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentic-toolbox-bench-'));
            process.chdir(tempDir);
            writeWorkload(tempDir, agentCount, skillCount);
          },
          afterEach: () => {
            // Restore cwd first so rmSync never runs against a deleted directory.
            process.chdir(originalCwd);
            fs.rmSync(tempDir, { recursive: true, force: true });
          },
        },
        async () => {
          const config = makeConfig(target, agentCount, skillCount);
          await syncToTarget(target, { config, dryRun: false, verbose: false });
        }
      );
    };

    // `bench.compare()` runs every registration and prints a comparison table.
    await bench.compare(
      register('small set (5 agents + 1 skill) → opencode (transform)', 'opencode', 5, 1),
      register('large set (20 agents + 5 skills) → agents (passthrough)', 'agents', 20, 5),
      register('large set (20 agents + 5 skills) → opencode (transform)', 'opencode', 20, 5)
    );
  });
});