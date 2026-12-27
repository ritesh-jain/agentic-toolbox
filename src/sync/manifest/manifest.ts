// Sync manifest — a durable, per-target record of the files the tool manages.
//
// Manifests live in a dedicated directory (default `.agentic-toolbox/`, relative
// to the project root) with one file per target (`<target>.json`). This keeps
// the project root clean and prevents one target's sync from clobbering another's
// record. The manifest is written after each successful sync and read by
// `doctor` to report what the last sync managed.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'fs';
import { join, relative } from 'path';
import { createHash } from 'crypto';
import type { SyncManifest, FileManifestEntry, Target } from '@types';

/** Compute the manifest file path for a target inside the manifest directory. */
export function getManifestPath(manifestDir: string, target: Target): string {
  return join(manifestDir, `${target}.json`);
}

/** Load a target's manifest, or `null` if it does not exist / is unreadable. */
export function loadManifest(manifestDir: string, target: Target): SyncManifest | null {
  const manifestPath = getManifestPath(manifestDir, target);
  if (!existsSync(manifestPath)) {
    return null;
  }
  try {
    return JSON.parse(readFileSync(manifestPath, 'utf8')) as SyncManifest;
  } catch {
    return null;
  }
}

/** Persist a target's manifest (creating the manifest directory if needed). */
export function saveManifest(manifestDir: string, target: Target, manifest: SyncManifest): void {
  mkdirSync(manifestDir, { recursive: true });
  writeFileSync(getManifestPath(manifestDir, target), JSON.stringify(manifest, null, 2));
}

/** A fresh, empty manifest. */
export function createManifest(): SyncManifest {
  return { version: 1, files: {} };
}

/** Short (16-char) content hash for change detection. */
export function computeFileHash(filePath: string): string {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex').substring(0, 16);
}

/** Build a manifest entry describing a file on disk. */
export function createFileEntry(
  filePath: string,
  targetDir: string,
  target: Target,
): FileManifestEntry {
  const stats = statSync(filePath);
  return {
    hash: computeFileHash(filePath),
    size: stats.size,
    mtime: stats.mtimeMs,
    target,
  };
}

/** Whether a file's current hash differs from the recorded entry (missing = changed). */
export function hasFileChanged(
  manifest: SyncManifest,
  filePath: string,
  targetDir: string,
  target: Target,
): boolean {
  const entry = manifest.files[relative(targetDir, filePath)];
  if (!entry) {
    return true;
  }
  return createFileEntry(filePath, targetDir, target).hash !== entry.hash;
}

/**
 * Return a new manifest with `syncedFiles` (paths relative to `targetDir`)
 * refreshed: entries are added/updated for files that exist and removed for
 * files that no longer do.
 */
export function updateManifestForSync(
  manifest: SyncManifest,
  targetDir: string,
  target: Target,
  syncedFiles: string[],
): SyncManifest {
  const files = { ...manifest.files };
  for (const file of syncedFiles) {
    const filePath = join(targetDir, file);
    // Only regular files are hashed into the manifest; directories (e.g. skill
    // dirs recorded as `skills/<name>/`) are skipped rather than read as files.
    if (existsSync(filePath) && statSync(filePath).isFile()) {
      files[file] = createFileEntry(filePath, targetDir, target);
    } else {
      delete files[file];
    }
  }
  return { ...manifest, files };
}
