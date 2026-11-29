import { describe, it, expect, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { mergeAgents, mergeSkills, createSelector, type MergeContext } from '@/core/sync/index.js';
import type { ConflictMode } from '@/types/index.js';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atx-merger-'));
  tempDirs.push(dir);
  return dir;
}

function writeFile(dir: string, name: string, content: string): void {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), content);
}

/** Write a skill directory (with a SKILL.md) under `dir`. */
function writeSkill(dir: string, name: string, content = name): void {
  const skillDir = path.join(dir, name);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), content, 'utf8');
}

interface CtxOptions {
  targetDir: string;
  toolkitDir: string;
  projectDir: string;
  agents?: string[];
  skills?: string[];
  conflict?: ConflictMode;
  targetLabel?: string;
}

/** Build a MergeContext with a selector derived from the given selection. */
function makeContext(opts: CtxOptions): MergeContext {
  return {
    targetDir: opts.targetDir,
    targetLabel: opts.targetLabel ?? '.agents',
    toolkitDir: opts.toolkitDir,
    projectDir: opts.projectDir,
    selector: createSelector({
      resolvedTargets: ['agents'],
      agents: opts.agents ?? [],
      skills: opts.skills ?? [],
    }),
    conflict: opts.conflict ?? 'warn',
    verbose: false,
  };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('mergeAgents (merger.ts)', () => {
  it('returns empty result when neither dir exists', () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = path.join(targetDir, 'does-not-exist');

    const result = mergeAgents(makeContext({ targetDir, toolkitDir, projectDir }));

    expect(result).toEqual({ overwritten: [], added: [], skipped: [] });
  });

  it('copies toolkit-only agent as added', () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = makeTempDir();
    writeFile(path.join(toolkitDir, 'agents'), 'toolkit.md', 'toolkit content');

    const result = mergeAgents(
      makeContext({ targetDir, toolkitDir, projectDir, agents: ['toolkit'] }),
    );

    expect(result.added).toEqual(['toolkit.md']);
    expect(result.overwritten).toEqual([]);
    const dest = path.join(targetDir, 'agents', 'toolkit.md');
    expect(fs.readFileSync(dest, 'utf8')).toBe('toolkit content');
  });

  it('copies a project-only agent as added', () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = makeTempDir();
    writeFile(projectDir, 'project.md', 'project content');

    const result = mergeAgents(
      makeContext({ targetDir, toolkitDir, projectDir, agents: ['project'] }),
    );

    expect(result.added).toEqual(['project.md']);
    const dest = path.join(targetDir, 'agents', 'project.md');
    expect(fs.readFileSync(dest, 'utf8')).toBe('project content');
  });

  it('project file overrides toolkit file (project-overrides-toolkit) and is marked overwritten', () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = makeTempDir();
    writeFile(path.join(toolkitDir, 'agents'), 'shared.md', 'toolkit version');
    writeFile(projectDir, 'shared.md', 'project version');

    const result = mergeAgents(
      makeContext({ targetDir, toolkitDir, projectDir, agents: ['shared'], conflict: 'overwrite' }),
    );

    // Toolkit copy is added first, then the project copy overwrites it.
    expect(result.overwritten).toEqual(['shared.md']);
    expect(result.added).toEqual(['shared.md']);
    expect(result.skipped).toEqual([]);
    const dest = path.join(targetDir, 'agents', 'shared.md');
    expect(fs.readFileSync(dest, 'utf8')).toBe('project version');
  });

  it('ignores non-.md files', () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = makeTempDir();
    writeFile(path.join(toolkitDir, 'agents'), 'notes.txt', 'ignore me');

    const result = mergeAgents(
      makeContext({ targetDir, toolkitDir, projectDir, agents: ['notes'] }),
    );

    expect(result.added).toEqual([]);
    expect(fs.existsSync(path.join(targetDir, 'agents', 'notes.txt'))).toBe(false);
  });
});

describe('mergeSkills (merger.ts)', () => {
  it('returns empty result when neither dir exists', () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = path.join(targetDir, 'nope');

    const result = mergeSkills(makeContext({ targetDir, toolkitDir, projectDir }));

    expect(result).toEqual({ overwritten: [], added: [], skipped: [] });
  });

  it('copies toolkit skills and records them as added', () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = makeTempDir();
    writeSkill(path.join(toolkitDir, 'skills'), 'toolkit-skill', 'toolkit skill');

    const result = mergeSkills(
      makeContext({ targetDir, toolkitDir, projectDir, skills: ['toolkit-skill'] }),
    );

    expect(result.added).toEqual(['toolkit-skill']);
    expect(
      fs.readFileSync(path.join(targetDir, 'skills', 'toolkit-skill', 'SKILL.md'), 'utf8'),
    ).toBe('toolkit skill');
  });

  it('project skills overwrite toolkit skills', () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = makeTempDir();
    writeSkill(path.join(toolkitDir, 'skills'), 'shared', 'toolkit version');
    writeSkill(projectDir, 'shared', 'project version');

    const result = mergeSkills(
      makeContext({ targetDir, toolkitDir, projectDir, skills: ['shared'], conflict: 'overwrite' }),
    );

    expect(result.overwritten).toEqual(['shared']);
    expect(result.skipped).toEqual([]);
    const dest = path.join(targetDir, 'skills', 'shared', 'SKILL.md');
    expect(fs.readFileSync(dest, 'utf8')).toBe('project version');
  });
});