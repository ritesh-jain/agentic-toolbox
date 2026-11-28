import { describe, it, expect, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { mergeAgents, mergeSkills } from '@/core/sync/merger.js';
import type { LoadedConfig } from '@/types/index.js';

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

const config: LoadedConfig = { resolvedTargets: ['agents'] };

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('mergeAgents (merger.ts)', () => {
  it('returns empty result when neither dir exists', async () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = path.join(targetDir, 'does-not-exist');

    const result = await mergeAgents(targetDir, toolkitDir, projectDir, config);

    expect(result).toEqual({ overwritten: [], added: [], skipped: [] });
  });

  it('copies toolkit-only agent as added', async () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = makeTempDir();
    writeFile(path.join(toolkitDir, 'agents'), 'toolkit.md', 'toolkit content');
    fs.mkdirSync(path.join(targetDir, 'agents'), { recursive: true });

    const result = await mergeAgents(targetDir, toolkitDir, projectDir, config);

    expect(result.added).toEqual(['toolkit.md']);
    expect(result.overwritten).toEqual([]);
    const dest = path.join(targetDir, 'agents', 'toolkit.md');
    expect(fs.readFileSync(dest, 'utf8')).toBe('toolkit content');
  });

  it('copies a project-only agent as added', async () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = makeTempDir();
    writeFile(projectDir, 'project.md', 'project content');
    fs.mkdirSync(path.join(targetDir, 'agents'), { recursive: true });

    const result = await mergeAgents(targetDir, toolkitDir, projectDir, config);

    expect(result.added).toEqual(['project.md']);
    const dest = path.join(targetDir, 'agents', 'project.md');
    expect(fs.readFileSync(dest, 'utf8')).toBe('project content');
  });

  it('project file overrides toolkit file (project-overrides-toolkit) and is marked overwritten', async () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = makeTempDir();
    writeFile(path.join(toolkitDir, 'agents'), 'shared.md', 'toolkit version');
    writeFile(projectDir, 'shared.md', 'project version');
    fs.mkdirSync(path.join(targetDir, 'agents'), { recursive: true });

    const result = await mergeAgents(targetDir, toolkitDir, projectDir, config);

    expect(result.overwritten).toEqual(['shared.md']);
    expect(result.added).toEqual([]);
    const dest = path.join(targetDir, 'agents', 'shared.md');
    expect(fs.readFileSync(dest, 'utf8')).toBe('project version');
  });

  it('ignores non-.md files', async () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = makeTempDir();
    writeFile(path.join(toolkitDir, 'agents'), 'notes.txt', 'ignore me');

    const result = await mergeAgents(targetDir, toolkitDir, projectDir, config);

    expect(result.added).toEqual([]);
    expect(fs.existsSync(path.join(targetDir, 'agents', 'notes.txt'))).toBe(false);
  });
});

describe('mergeSkills (merger.ts)', () => {
  it('returns empty result when neither dir exists', async () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = path.join(targetDir, 'nope');

    const result = await mergeSkills(targetDir, toolkitDir, projectDir);

    expect(result).toEqual({ overwritten: [], added: [], skipped: [] });
  });

  it('copies toolkit skills and records them as added', async () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = makeTempDir();
    writeFile(path.join(toolkitDir, 'skills'), 'toolkit-skill.md', 'toolkit skill');

    const result = await mergeSkills(targetDir, toolkitDir, projectDir);

    expect(result.added).toEqual(['skills/ (toolkit)']);
    expect(fs.readFileSync(path.join(targetDir, 'skills', 'toolkit-skill.md'), 'utf8')).toBe(
      'toolkit skill',
    );
  });

  it('project skills overwrite toolkit skills', async () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = makeTempDir();
    writeFile(path.join(toolkitDir, 'skills'), 'shared.md', 'toolkit version');
    writeFile(projectDir, 'shared.md', 'project version');

    const result = await mergeSkills(targetDir, toolkitDir, projectDir);

    expect(result.overwritten).toEqual(['skills/ (project)']);
    const dest = path.join(targetDir, 'skills', 'shared.md');
    expect(fs.readFileSync(dest, 'utf8')).toBe('project version');
  });
});