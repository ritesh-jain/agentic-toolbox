// Per-file conflict policy — the single source of truth for what happens when a
// destination already exists. Shared by the transform write path (sync-target)
// and the copy/merge path (merger) so the rule lives in exactly one place.
import type { ConflictMode } from '@/types/index.js';
import { exists } from '@/utils/fs/operations.js';
import { logger } from '@/utils/logging/index.js';

/** What to do with a destination after applying the conflict policy. */
export type ConflictDecision = 'write' | 'skip';

/**
 * Decide whether to write a destination under the given conflict policy.
 *
 * - `warn` — skip (with a warning) when the destination already exists.
 * - `overwrite` / `backup` — always write (the caller has already handled the
 *   whole-target backup/cleanup for `backup`).
 *
 * @param conflict  Active conflict mode.
 * @param destPath  Destination path (used only to check existence when needed).
 * @param label     Human label for the warning, e.g. `agent 'foo.md'`.
 */
export function decideConflict(conflict: ConflictMode, destPath: string, label: string): ConflictDecision {
  if (conflict === 'warn' && exists(destPath)) {
    logger.warn(`Conflict: ${label} already exists — skipped (conflict=warn)`);
    return 'skip';
  }
  return 'write';
}