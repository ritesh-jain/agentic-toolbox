import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import {
  getManifestPath,
  createManifest,
  saveManifest,
  loadManifest,
  computeFileHash,
  createFileEntry,
  hasFileChanged,
  updateManifestForSync,
} from '@/core/sync/index.js';
import type { SyncManifest } from '@/types/index.js';

let targetDir: string;

beforeEach(() => {
  targetDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atx-manifest-'));
});

afterEach(() => {
  fs.rmSync(targetDir, { recursive: true, force: true });
});

function writeFile(name: string, content: string): string {
  const filePath = path.join(targetDir, name);
  fs.writeFileSync(filePath, content);
  return filePath;
}

describe('manifest (manifest.ts)', () => {
  it('getManifestPath joins the manifest filename', () => {
    expect(getManifestPath(targetDir, 'agents')).toBe(path.join(targetDir, 'agents.json'));
  });

  it('createManifest returns version 1 with empty files', () => {
    const manifest = createManifest();

    expect(manifest.version).toBe(1);
    expect(manifest.files).toEqual({});
  });

  it('saveManifest then loadManifest round-trips a manifest', () => {
    const manifest = createManifest();
    manifest.files['a.md'] = {
      hash: 'abc',
      size: 1,
      mtime: 2,
      target: 'agents',
    };

    saveManifest(targetDir, 'agents', manifest);
    const loaded = loadManifest(targetDir, 'agents');

    expect(loaded).toEqual(manifest);
  });

  it('loadManifest returns null when no manifest exists', () => {
    expect(loadManifest(targetDir, 'agents')).toBeNull();
  });

  it('loadManifest returns null when manifest content is corrupt', () => {
    fs.writeFileSync(getManifestPath(targetDir, 'agents'), '{ not json');

    expect(loadManifest(targetDir, 'agents')).toBeNull();
  });

  it('computeFileHash returns a 16-char hex string and is stable', () => {
    const filePath = writeFile('file.md', 'hello world');

    const hash = computeFileHash(filePath);

    expect(hash).toMatch(/^[0-9a-f]{16}$/);
    expect(computeFileHash(filePath)).toBe(hash);
  });

  it('computeFileHash differs for different content', () => {
    const a = writeFile('a.md', 'one');
    const b = writeFile('b.md', 'two');

    expect(computeFileHash(a)).not.toBe(computeFileHash(b));
  });

  it('createFileEntry captures hash, size, mtime and target', () => {
    const filePath = writeFile('entry.md', 'some content');

    const entry = createFileEntry(filePath, targetDir, 'opencode');

    expect(entry.hash).toMatch(/^[0-9a-f]{16}$/);
    expect(entry.size).toBe(Buffer.byteLength('some content'));
    expect(typeof entry.mtime).toBe('number');
    expect(entry.target).toBe('opencode');
  });

  it('hasFileChanged returns true for a new file', () => {
    const filePath = writeFile('new.md', 'content');
    const manifest = createManifest();

    expect(hasFileChanged(manifest, filePath, targetDir, 'agents')).toBe(true);
  });

  it('hasFileChanged returns false when hash matches an existing entry', () => {
    const filePath = writeFile('same.md', 'stable');
    const manifest = createManifest();
    manifest.files['same.md'] = createFileEntry(filePath, targetDir, 'agents');

    expect(hasFileChanged(manifest, filePath, targetDir, 'agents')).toBe(false);
  });

  it('hasFileChanged returns true when file content changes', () => {
    const filePath = writeFile('change.md', 'original');
    const manifest: SyncManifest = {
      version: 1,
      files: {
        'change.md': { hash: 'deadbeefdeadbeef', size: 1, mtime: 0, target: 'agents' },
      },
    };

    expect(hasFileChanged(manifest, filePath, targetDir, 'agents')).toBe(true);
  });

  it('updateManifestForSync adds an entry for a synced file', () => {
    writeFile('added.md', 'body');
    const manifest = createManifest();

    const updated = updateManifestForSync(manifest, targetDir, 'claude', ['added.md']);

    expect(updated.files['added.md']).toBeDefined();
    expect(updated.files['added.md'].target).toBe('claude');
    // Original manifest is not mutated.
    expect(manifest.files['added.md']).toBeUndefined();
  });

  it('updateManifestForSync removes an entry for a missing synced file', () => {
    const filePath = writeFile('gone.md', 'body');
    const manifest = createManifest();
    manifest.files['gone.md'] = createFileEntry(filePath, targetDir, 'agents');

    fs.rmSync(filePath);
    const updated = updateManifestForSync(manifest, targetDir, 'agents', ['gone.md']);

    expect(updated.files['gone.md']).toBeUndefined();
  });
});