# Module: `src/core/sync`

The synchronization engine: copies toolkit + project agents/skills into each
target platform directory, with optional transform, backup, dry-run, and
incremental (manifest-based) modes. Consumes `@/types`, `@/utils`, and
`core/transform`; consumed by `cli/commands/sync` and `cli/commands/diff`.

## Purpose

Orchestrate the actual file movement from the toolkit (`agents/`, `skills/`) and
the project overrides into `.opencode/`, `.claude/`, or `.agents/`, applying
per-target transforms and merge precedence (project overrides toolkit).

## Key files & exports

- `index.ts` — barrel over `engine`, `merger`, `manifest`, `targets`.
- `engine.ts` — public orchestration: `syncToTargets(options)` iterates the resolved
  (or CLI-provided) targets and delegates each to the internal impl; `syncToTarget`
  syncs a single target. Returns `SyncResult[]` / `SyncResult`.
- `engine-internal.ts` — `syncToTargetImpl`, the real work:
  - Sanitizes the target dir; reads `config.sync.incremental` / `config.sync.backup`.
  - **Backup**: copies target dir to `<dir>.bak-<timestamp>` when enabled.
  - **Full mode** wipes the target dir (`cleanupTargetDirectory`) then recreates
    `agents/` and `skills/`. **Incremental mode** skips the wipe.
  - **Dry run** lists what *would* sync and returns without writing/deleting.
  - **Agents**: for transform targets (`opencode`/`claude`) reads each `.md`,
    runs `transformAgentContent`, and writes it (skipping unchanged files in
    incremental mode); for the `agents` target delegates the copy to `mergeAgents`
    while still emitting identical log/`filesSynced` output.
  - **Skills**: always delegated to `mergeSkills` (recursive copy, no transform).
  - **Manifest**: in incremental mode, loads/creates the manifest, tracks written
    files, and saves via `updateManifestForSync` + `saveManifest`.
  - Wraps all failures into a `SyncResult` with `success: false` and the error.
- `merger.ts` — `mergeAgents` (project file wins over toolkit; classifies
  added/overwritten) and `mergeSkills` (recursive `cpSync` of toolkit then project,
  project overwriting). `MergeResult` = `{ overwritten, added, skipped }`.
- `manifest.ts` — incremental bookkeeping stored in
  `.agentic-toolbox-manifest.json`: `getManifestPath`, `loadManifest`,
  `saveManifest`, `createManifest`, `computeFileHash` (sha256, 16 chars),
  `createFileEntry`, `hasFileChanged`, `updateManifestForSync`.
- `targets/target-configs.ts` — re-exports the canonical target data from
  `types/targets` as `TARGET_CONFIGS` / `getTargetConfig` (+ `getAllTargetConfigs`,
  `getTargetNames`). No duplicate definitions.

## Notable behaviors

- **Merge precedence**: project agents/skills override toolkit files of the same
  name; conflicts emit a `logger.warn` but proceed.
- **Transform vs copy split**: transform targets cannot use `merger.ts` (it does a
  plain `copyFileSync` that would drop the transform), so the engine keeps an inline
  transform+write loop; non-transform targets use the merger. Both paths are
  arranged to produce byte-identical `filesSynced` ordering and `[OK]` logs.
- **Incremental** relies on content comparison (and the manifest) to skip unchanged
  files; skipped files are still recorded in the manifest.
- **Backup** dirs are timestamped `YYYYMMDD-HHMMSS`.
- Dry run and `doctor` are strictly read-only.

## Connections

- Imports `@/types`, `@/utils` (paths, `sanitizePath`, logging, `SyncError`), and
  `@/core/transform` (`transformAgentContent`).
- `targets/` is a re-export shim over `types/targets`, keeping one source of truth.
- Consumed by **`cli/commands/sync`** (primary) and **`cli/commands/diff`** /
  **`cli/commands/doctor`** (which reuse `getTargetConfig` and the transform to
  preview/report without writing).