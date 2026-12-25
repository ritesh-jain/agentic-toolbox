# src/core/sync/sync-target — The per-target executor (where sync actually happens)

## What this is

If the [orchestrator](../sync-orchestrator/index.md) decides _which_ targets
to sync, this module does the work for _one_ target: prepare its directory
(backup → cleanup → ensure folders), write the selected agents (transformed
for transform targets, copied for passthrough), copy the skills, and record
what it did in the manifest. It is the largest file in the library (278 lines)
because it owns the whole per-target lifecycle — and historically the hardest
to reason about, which is why this doc exists.

Two design commitments shape everything here. First, **failure is captured,
not thrown**: the public entry wraps its body so a failed target returns a
`SyncResult` with `success: false` instead of aborting the run. Second,
**dry-run is strictly read-only**: the same context-building code feeds either
a real prepare+write or a pure plan, guaranteeing the preview matches reality.

## Contents

### `sync-target.ts`

**Entry — `syncTarget(targetName, targetConfig, options)`**

- Resolves and sanitizes every path up front: the target dir, project
  agents/skills dirs, and manifest dir (all via `sanitizePath`, so config
  paths can't escape the project). Builds the `SyncContext` bag that the
  private helpers thread around: the OOP target instance
  (`getTarget(name)`), the [selector](../selection/index.md), the conflict
  mode (default `warn`), and `transformAgents` — derived from the OOP
  target's `transforms` getter (non-empty whitelist), _not_ from the
  `TARGET_DEFINITIONS` flag `diff` uses. Remember that split.
- **Dry-run branch:** `planDryRun` → `collectPlannedFiles` lists what _would_
  sync (toolkit + project, selection-filtered) into `filesSynced` and returns
  success without touching the filesystem.
- **Real branch:** `prepareTarget` → `syncAgents` → `syncSkills` →
  `recordManifest`, inside a try/catch that converts any throw into a failed
  `SyncResult`.

**Preparation — `prepareTarget`**

- _Backup_ (when `sync.backup` or `conflict === 'backup'`, and the target dir
  exists): snapshot **`agents/` and `skills/` only** into
  `<targetDir>/backups/<YYYYMMDD-HHMMSS>/`. Copying just the managed folders —
  not the whole target root — is what prevents recursive backups (backups of
  backups). Timestamps are second-resolution, so two syncs in the same second
  share a bucket (accepted edge case).
- _Cleanup_ (skipped under `warn`, which must preserve existing files for the
  per-file skip logic): `cleanupTargetDirectory` removes everything in the
  target root **except `backups/`**, so a fresh sync starts clean while prior
  backups survive. (Consequence: stray legacy `.bak-*` dirs at the root are
  removed here — consolidate them under `backups/` first if you still need them.)
- _Ensure_ `agents/` and `skills/` exist.

**Writing agents — dispatch on `transformAgents`**

- _Transform targets_ (opencode/claude): `syncTransformAgents` runs two
  passes — toolkit agents first, then project agents (warning when a project
  file overrides a toolkit template of the same name). Each file goes through
  `writeTransformedAgent`: `decideConflict` gate → read master → OOP
  `target.transform(content)` → **atomic write**. Project-over-toolkit
  precedence matches the merger's rule, so customization works identically on
  both paths.
- _Passthrough target_ (`agents`): delegates to
  [`mergeAgents`](../merger/index.md) (plain copy), and skills always go
  through [`mergeSkills`](../merger/index.md) regardless of target.

**Bookkeeping**

- `appendFilesSynced` folds merger results into `ctx.filesSynced`;
  `recordManifest` loads/creates the target manifest, folds in the synced
  files via `updateManifestForSync`, and saves it (see
  [manifest](../manifest/index.md)).
- Helpers: `mergeContextFor` (builds a merger context per source dir),
  `listAgentFiles`/`listSkillDirs` (forgiving listings), `formatTimestamp`
  (the `YYYYMMDD-HHMMSS` bucket name).

### Tests

Four suites plus a benchmark: `sync-target.test.ts` (core flows),
`.toolkit.test.ts` (toolkit-template sync + backup bucket contents),
`.selection.test.ts` (selection/backup interplay), `.merge.test.ts` (merge
routing, backup on/off), and `sync-target.bench.ts` (throughput baseline:
~875 syncs/s small, ~245 large). They pin the lifecycle ordering
(backup→cleanup→write→manifest) and the dry-run read-only guarantee.

## How it fits together

[`syncToTargets`](../sync-orchestrator/index.md) calls `syncTarget` once per
target. Inputs arrive via `SyncContext` (sanitized dirs, OOP target, selector,
conflict mode); outputs are the written tree, the backup bucket, the updated
manifest, and a `SyncResult`. Internally it composes the sibling modules:
[selection](../selection/index.md) gates every write, [conflict](../conflict.ts)
(`decideConflict`) gates every overwrite, [targets](../targets/index.md)
transform agent frontmatter, [merger](../merger/index.md) copies skills and
passthrough agents, [manifest](../manifest/index.md) records the result — all
filesystem access via `@utils/fs`.

## Key ideas & gotchas

- **Five responsibilities, one file** (prepare, transform-write, merge-route,
  dry-run plan, manifest). Changes here have wide blast radius; the test
  suites above are the safety net. Splitting phases is tracked tech debt.
- **Backup scope is agents+skills only.** Anything else at the target root is
  _not_ snapshotted and (outside `warn`) is removed by cleanup. Don't stash
  data in `.opencode/` expecting backups to cover it.
- **`warn` changes the lifecycle:** no cleanup, per-file skip instead. Many
  "why didn't that file update?" reports trace to `conflict: warn` + an
  existing destination — see [conflict](../conflict.ts).
- **Dry-run ≠ "sync minus writes" by accident:** it shares context building
  and selection, but skips `prepareTarget`/manifest entirely. If the preview
  and the real run ever disagree, the bug is in shared context/selection.
