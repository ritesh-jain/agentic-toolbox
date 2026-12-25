# src/core/sync/manifest — The durable record of what the tool manages

## What this is

After a sync writes files into `.opencode/`, `.claude/`, or `.agents/`, an
important question remains for later: _which of these files did the tool put
there, and have they changed since?_ The manifest answers it. For each target
it keeps a small JSON record (`.agentic-toolbox/<target>.json` at the project
root) listing every managed file with a content hash, size, and mtime.

The manifest is deliberately _not_ used to decide what to sync — sync always
recomputes from masters + selection + conflict policy. Its consumer is
**`doctor`**, which compares the manifest against the live target directories
to report drift (managed files edited/deleted, unmanaged files present). That
separation matters: the manifest is an audit trail, not a cache, so a stale or
missing manifest never corrupts a sync — it just degrades `doctor`'s report.

## Contents

### `manifest.ts`

- **Storage layout** — `getManifestPath(dir, target)` → `<dir>/<target>.json`.
  One file per target, in a dedicated directory (default `.agentic-toolbox/`,
  configurable via `paths.manifest`), so targets never clobber each other's
  records and the project root stays clean.
- **`loadManifest`** — reads + parses a target's manifest, returning `null`
  when the file is absent _or_ unreadable/corrupt. `null` is a normal state
  ("never synced / no record"), not an error — callers treat it as "create fresh."
- **`saveManifest`** — creates the manifest dir if needed and writes pretty
  JSON. Called after each successful target sync.
- **`createManifest`** — a fresh `{ version: 1, files: {} }`.
- **`createFileEntry` / `computeFileHash`** — capture a file's current state:
  a 16-char SHA-256 prefix (cheap change detection), byte size, `mtimeMs`,
  and owning target. Hashing is content-based, so adopting a file and then
  hand-editing it is detectable.
- **`updateManifestForSync(manifest, targetDir, target, syncedFiles)`** — the
  post-sync reconciliation: for each synced path (relative to the target
  dir), add/refresh its entry if the file exists; _delete_ the entry if it
  doesn't (e.g. removed by cleanup). Directory entries like `skills/foo/`
  are skipped rather than hashed — only regular files are recorded.
- **`hasFileChanged`** — compares a file's current hash to its recorded
  entry. ⚠ **Currently production-dead**: nothing outside tests calls it
  (sync doesn't consult the manifest; `doctor` does its own comparison).
  Flagged for removal in the cleanup pass — see Gotchas.

### Tests

`manifest.test.ts` covers path construction, load-null semantics (missing and
corrupt), save/load round-trip, hashing/entry creation, `hasFileChanged`
(ironically well-tested for dead code), and `updateManifestForSync`
add/refresh/remove behavior including the directory-skip rule.

## How it fits together

`syncTarget` ends each successful run with `recordManifest`: load the
target's existing manifest (or create one), fold in `filesSynced` via
`updateManifestForSync`, save. `doctor` loads the same manifests and diffs
them against live directories. The manifest dir itself is resolved through
config `paths.manifest` and sanitized like every other path. Because sync
writes the manifest _after_ the target files, a crash mid-sync leaves the
previous record intact — `doctor` stays conservative rather than wrong.

## Key ideas & gotchas

- **Audit trail, not source of truth.** Deleting `.agentic-toolbox/` never
  breaks sync; the next sync recreates it. But it _does_ blind `doctor`
  (everything looks unmanaged). Don't hand-edit manifests expecting sync to
  obey them — it won't.
- **`hasFileChanged` is dead code kept alive by its own tests.** Before
  deleting it, confirm no production caller appeared; the test suite gives
  false confidence that it's load-bearing.
- **Only files are hashed.** Skill directories appear in `filesSynced` (for
  logging) but get no manifest entry — drift detection granularity is the
  file. A skill whose _added_ file wasn't synced this run won't be noticed.
- **Hash is a 16-char prefix** — collision-resistant enough for drift
  detection, not a security boundary. Size + mtime ride along as cheap signals.
