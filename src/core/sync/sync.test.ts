import { describe, it, expect, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { getTargetConfig, getTargetNames } from '@/core/sync/targets/index.js';
import { getStripFields } from '@/types/index.js';
import { mergeAgents, mergeSkills } from '@/core/sync/merger.js';
import {
  createManifest,
  createFileEntry,
  computeFileHash,
  hasFileChanged,
  updateManifestForSync,
} from '@/core/sync/manifest.js';
import type { LoadedConfig, Target } from '@/types/index.js';

// Track temp directories so every test can clean up deterministically.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentic-toolbox-test-'));
  tempDirs.push(dir);
  return dir;
}

function makeConfig(): LoadedConfig {
  return { targets: ['agents'], resolvedTargets: ['agents'] };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('target configs', () => {
  it("returns the opencode target config with directory and transform flags", () => {
    const config = getTargetConfig('opencode');

    expect(config.name).toBe('opencode');
    expect(config.directory).toBe('.opencode');
    expect(config.transformAgents).toBe(true);
    expect(config.stripFields).toContain('tools');
    expect(config.stripFields).toContain('disallowedTools');
  });

  it("returns the claude target config", () => {
    const config = getTargetConfig('claude');

    expect(config.name).toBe('claude');
    expect(config.directory).toBe('.claude');
    expect(config.transformAgents).toBe(true);
  });

  it("returns the agents target config without transformation", () => {
    const config = getTargetConfig('agents');

    expect(config.name).toBe('agents');
    expect(config.directory).toBe('.agents');
    expect(config.transformAgents).toBe(false);
    expect(config.stripFields).toEqual([]);
  });

  it('lists all known target names', () => {
    const names = getTargetNames();

    expect(names).toEqual(['opencode', 'claude', 'agents']);
  });

  it("exposes 'tools' and 'disallowedTools' in the opencode strip fields", () => {
    const fields = getStripFields('opencode');

    expect(fields).toContain('tools');
    expect(fields).toContain('disallowedTools');
  });

  it('returns an empty strip field list for the agents target', () => {
    expect(getStripFields('agents')).toEqual([]);
  });
});

describe('mergeAgents', () => {
  it('copies toolkit and project agents with project taking precedence', async () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = makeTempDir();

    // Toolkit provides a shared file and a toolkit-only file.
    const toolkitAgentsDir = path.join(toolkitDir, 'agents');
    fs.mkdirSync(toolkitAgentsDir, { recursive: true });
    fs.writeFileSync(path.join(toolkitAgentsDir, 'overlap.md'), 'toolkit-overlap');
    fs.writeFileSync(path.join(toolkitAgentsDir, 'toolkit-only.md'), 'toolkit-only');

    // Project provides an overlapping file (different content) and a project-only file.
    fs.writeFileSync(path.join(projectDir, 'overlap.md'), 'project-overlap');
    fs.writeFileSync(path.join(projectDir, 'project-only.md'), 'project-only');

    // Destination agents directory must exist for copyFileSync.
    fs.mkdirSync(path.join(targetDir, 'agents'), { recursive: true });

    const result = await mergeAgents(targetDir, toolkitDir, projectDir, makeConfig());

    // Overlapping file is recorded as overwritten; unique files as added.
    expect(result.overwritten).toContain('overlap.md');
    expect(result.added).toContain('toolkit-only.md');
    expect(result.added).toContain('project-only.md');
    expect(result.skipped).toEqual([]);

    // Project content wins for the overlapping file.
    const destOverlap = path.join(targetDir, 'agents', 'overlap.md');
    expect(fs.readFileSync(destOverlap, 'utf8')).toBe('project-overlap');

    // Unique files are copied from their respective sources.
    expect(fs.readFileSync(path.join(targetDir, 'agents', 'toolkit-only.md'), 'utf8')).toBe(
      'toolkit-only'
    );
    expect(fs.readFileSync(path.join(targetDir, 'agents', 'project-only.md'), 'utf8')).toBe(
      'project-only'
    );
  });

  it('returns an empty result when neither source exists', async () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    // A path that does not exist, so the early-return guard is exercised.
    const projectDir = path.join(makeTempDir(), 'missing');

    const result = await mergeAgents(targetDir, toolkitDir, projectDir, makeConfig());

    expect(result).toEqual({ overwritten: [], added: [], skipped: [] });
  });
});

describe('mergeSkills', () => {
  it('merges toolkit and project skills recording added and overwritten entries', async () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    const projectDir = makeTempDir();

    const toolkitSkillsDir = path.join(toolkitDir, 'skills');
    fs.mkdirSync(toolkitSkillsDir, { recursive: true });
    fs.writeFileSync(path.join(toolkitSkillsDir, 'toolkit-skill.md'), 'toolkit-skill');

    // For skills the project directory itself is the source root.
    fs.writeFileSync(path.join(projectDir, 'project-skill.md'), 'project-skill');

    const result = await mergeSkills(targetDir, toolkitDir, projectDir);

    expect(result.added).toContain('skills/ (toolkit)');
    expect(result.overwritten).toContain('skills/ (project)');

    const destSkillsDir = path.join(targetDir, 'skills');
    expect(fs.readFileSync(path.join(destSkillsDir, 'toolkit-skill.md'), 'utf8')).toBe(
      'toolkit-skill'
    );
    expect(fs.readFileSync(path.join(destSkillsDir, 'project-skill.md'), 'utf8')).toBe(
      'project-skill'
    );
  });

  it('returns an empty result when neither source exists', async () => {
    const targetDir = makeTempDir();
    const toolkitDir = makeTempDir();
    // A path that does not exist, so the early-return guard is exercised.
    const projectDir = path.join(makeTempDir(), 'missing');

    const result = await mergeSkills(targetDir, toolkitDir, projectDir);

    expect(result).toEqual({ overwritten: [], added: [], skipped: [] });
  });
});

describe('manifest helpers', () => {
  it('creates an empty versioned manifest', () => {
    const manifest = createManifest();

    expect(manifest.version).toBe(1);
    expect(manifest.files).toEqual({});
  });

  it('computes a deterministic 16-character hex hash', () => {
    const dir = makeTempDir();
    const filePath = path.join(dir, 'file.md');
    fs.writeFileSync(filePath, 'content');

    const hash = computeFileHash(filePath);

    expect(hash).toMatch(/^[0-9a-f]{16}$/);
    // Same content -> same hash.
    expect(computeFileHash(filePath)).toBe(hash);
  });

  it('creates a file entry with hash, size, mtime and target', () => {
    const dir = makeTempDir();
    const filePath = path.join(dir, 'agent.md');
    const content = 'agent body';
    fs.writeFileSync(filePath, content);

    const entry = createFileEntry(filePath, dir, 'agents');

    expect(entry.hash).toBe(computeFileHash(filePath));
    expect(entry.size).toBe(Buffer.byteLength(content));
    expect(entry.target).toBe('agents');
    expect(typeof entry.mtime).toBe('number');
  });

  it('reports a new file as changed', () => {
    const dir = makeTempDir();
    const filePath = path.join(dir, 'agent.md');
    fs.writeFileSync(filePath, 'body');

    const manifest = createManifest();

    expect(hasFileChanged(manifest, filePath, dir, 'agents')).toBe(true);
  });

  it('reports an unchanged file as not changed after it is recorded', () => {
    const dir = makeTempDir();
    const filePath = path.join(dir, 'agent.md');
    fs.writeFileSync(filePath, 'body');

    const manifest = updateManifestForSync(createManifest(), dir, 'agents', ['agent.md']);

    expect(hasFileChanged(manifest, filePath, dir, 'agents')).toBe(false);
  });

  it('adds and removes entries via updateManifestForSync', () => {
    const dir = makeTempDir();
    const filePath = path.join(dir, 'agent.md');
    fs.writeFileSync(filePath, 'body');

    // Add: existing file is recorded.
    const withEntry = updateManifestForSync(createManifest(), dir, 'agents', ['agent.md']);
    expect(withEntry.files['agent.md']).toBeDefined();
    expect(withEntry.files['agent.md'].target).toBe('agents');

    // Remove: the file no longer exists on disk, so its entry is dropped.
    fs.rmSync(filePath);
    const withoutEntry = updateManifestForSync(withEntry, dir, 'agents', ['agent.md']);
    expect(withoutEntry.files['agent.md']).toBeUndefined();
  });

  it('does not mutate the original manifest when updating', () => {
    const dir = makeTempDir();
    const filePath = path.join(dir, 'agent.md');
    fs.writeFileSync(filePath, 'body');

    const original = createManifest();
    updateManifestForSync(original, dir, 'agents', ['agent.md']);

    expect(original.files).toEqual({});
  });

  it('uses the provided target when recording entries', () => {
    const dir = makeTempDir();
    const filePath = path.join(dir, 'agent.md');
    fs.writeFileSync(filePath, 'body');

    const manifest = updateManifestForSync(createManifest(), dir, 'claude', ['agent.md']);

    const target: Target = manifest.files['agent.md'].target;
    expect(target).toBe('claude');
  });
});