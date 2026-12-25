# Module: `src/core/sync`

The synchronization engine: copies toolkit + project agents/skills into each
target platform directory, with per-target frontmatter transform, conflict
policy, backup, and dry-run. Consumes `@/types`, `@/utils`, and
`core/transform`; consumed by `cli/commands/sync` and `cli/commands/diff`.

## Purpose

Orchestrate the actual file movement from the toolkit (`agents/`, `skills/`) and
the project overrides into `.opencode/`, `.claude/`, or `.agents/`, applying
per-target transforms and merge precedence (project overrides toolkit).

## Key files & exports

- `index.ts` — barrel over `sync-orchestrator`, `sync-target`, `selection`,
  `conflict`, `merger`, `manifest`, `targets`.
- `sync-orchestrator/sync-orchestrator.ts` — public entry points:
  - `syncToTargets(options)` iterates `options.targets || options.config.resolvedTargets`,
    resolves each via `getTargetConfig`, and delegates to `syncTarget` per target,
    collecting `SyncResult[]` (per-target failures captured, loop continues).
  - `syncToTarget(target, options)` syncs a single target.
- `sync-target/sync-target.ts` — `syncTarget(targetName, targetConfig, options)`,
  the real per-target work:
  - Sanitizes the target dir; reads `config.sync.conflict` (default `warn`) and
    `config.sync.backup`.
  - Builds a `SyncContext` (paths, `selector`, `target`, `conflict`,
    `transformAgents = target.transforms`, `filesSynced`).
  - **prepareTarget** (skipped on dry-run): backup (if enabled) → cleanup
    (unless `conflict === 'warn'`) → mkdir `agents/` + `skills/`.
  - **Dry run** lists what _would_ sync and returns without writing/deleting.
  - **Agents**: transform targets (`target.transforms`) read each `.md`,
    transform, and atomic-write; non-transform targets are delegated to `merger`.
  - **Skills**: delegated to `merger` (recursive copy of selected dirs).
  - **Manifest**: after a successful sync, records what was written to a per-target
    manifest (see `manifest/manifest.ts`).
  - Wraps all failures into a `SyncResult` with `success: false` and the error.
- `selection/selection.ts` — `createSelector(config)` returns a `Selector`
  (`agent(file)` / `skill(dir)`); empty/omitted `config.agents`/`config.skills`
  selects nothing.
- `targets/base-target.ts` — abstract `BaseTarget`: declares `name`, `directory`,
  and an `includeFields` whitelist; `transforms` is true when the whitelist is
  non-empty; `transform(content, preserveComments)` keeps only `includeFields`
  and drops the rest (empty whitelist = passthrough).
- `targets/{opencode,claude,agents}/*.target.ts` — `OpenCodeTarget`,
  `ClaudeTarget`, `AgentsTarget` subclasses with their `directory` and
  `includeFields`.
- `targets/index.ts` — registry: `getTarget(name)` (throws on unknown),
  `getTargetNames()`, and re-exports `getTargetConfig`, `TARGET_CONFIGS`,
  `getAllTargetConfigs`.
- `targets/config/target-configs.ts` — re-exports canonical target data from
  `types/targets` as `TARGET_CONFIGS` / `getTargetConfig`. No duplicate defs.
- `conflict.ts` — `decideConflict(conflict, destPath, label)`: the single per-file
  conflict rule (`warn` + exists → skip + warn; else write). Shared by the
  transform write path and the merger.
- `merger/merger.ts` — selection- and conflict-aware merge for **non-transform
  agents** and **skills**: `mergeAgents(ctx)` / `mergeSkills(ctx)` (project
  overrides toolkit, emits `[OK]`/override warnings, honors the conflict policy),
  returning `MergeResult { overwritten, added, skipped }`.
- `manifest/manifest.ts` — per-target sync record. Manifests live in a dedicated
  directory (`config.paths.manifest`, default `.agentic-toolbox/`) as
  `<target>.json`: `getManifestPath(manifestDir, target)`, `loadManifest`,
  `saveManifest`, `createManifest`, `computeFileHash`, `createFileEntry`,
  `hasFileChanged`, `updateManifestForSync`. Written after each sync; read by
  `doctor`.

## Notable behaviors

- **Merge precedence**: project agents/skills override toolkit files of the same
  name; conflicts emit a `logger.warn` but proceed.
- **Transform vs copy split**: transform targets (`opencode`/`claude`) run
  `target.transform` before an atomic write; the `agents` target (empty whitelist)
  and all skills are handled by `merger` (plain copy). The `transforms` flag is
  derived from `includeFields.length > 0`.
- **Manifest**: a per-target record of the last sync is written to
  `<config.paths.manifest>/<target>.json` (default `.agentic-toolbox/`); `doctor`
  reports it. This is a record, not an incremental-skip mechanism.
- **Conflict policy** (`config.sync.conflict`, default `warn`): `warn` preserves
  existing files (no wipe) and skips+warns per file; `overwrite`/`backup` wipe
  the target first, then write.
- **Backup** (when `config.sync.backup` or `conflict === 'backup'`) copies
  `agents/` and `skills/` into `<dir>/backups/<YYYYMMDD-HHMMSS>` and is preserved
  across cleanup (cleanup removes everything except `backups/`).
- Dry run is strictly read-only (no backup, cleanup, or writes).

## Connections

- Imports `@/types`, `@/utils` (paths, `sanitizePath`, `fs/operations`, `fs/atomic`,
  logging), and `@/core/transform/parser` (frontmatter parse/stringify used by
  `BaseTarget`). All filesystem access goes through `utils/fs/operations`; agent
  writes are atomic (`utils/fs/atomic`).
- `targets/` holds the OOP target classes plus a re-export shim over
  `types/targets`, keeping one source of truth for target metadata.
- Consumed by **`cli/commands/sync`** (primary) and **`cli/commands/diff`**,
  which reuse `getTargetConfig` and the transform to preview without writing.
