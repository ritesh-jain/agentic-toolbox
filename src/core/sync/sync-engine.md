# Sync Engine (implementation spec)

> Co-located with `src/core/sync/`. Grounded in the actual source
> (`sync-orchestrator.ts`, `sync-target.ts`, `selection.ts`, `conflict.ts`,
> `merger/`, `manifest/`, `targets/`). Paths are source (`.ts`).

## 1. Data flow

```
CLI (sync)
   │  loadConfig() ─────────────► LoadedConfig { ...config, resolvedTargets }
   ▼
syncToTargets(options)                 sync-orchestrator/sync-orchestrator.ts
   │  for each target in (options.targets ?? config.resolvedTargets)
   ▼
syncTarget(target, targetConfig, options)   sync-target/sync-target.ts
   ├─ resolve paths (sanitized): targetDir, toolkit dirs, project dirs
   ├─ conflict = config.sync?.conflict ?? 'warn'
   ├─ build SyncContext (selector, target, transformAgents, filesSynced)
   ├─ [non-dry-run] prepareTarget: backup → cleanup (unless warn) → mkdir
   ├─ [dry-run] plan what *would* sync, return early
   ├─ syncAgents (transform targets: transform+atomic write; else merger)
   ├─ syncSkills (merger: recursive copy of selected dirs)
   ├─ recordManifest (per-target <manifestDir>/<target>.json)
   └─ return SyncResult
```

Core types (`src/types/`): `SyncOptions`, `SyncResult`, `LoadedConfig`, `Config`,
`Target`, `ConflictMode`.

## 2. Entry points (`sync-orchestrator/sync-orchestrator.ts`)

| Function                        | Behavior                                                                                                                                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `syncToTargets(options)`        | Iterates `options.targets \|\| options.config.resolvedTargets`, resolves each via `getTargetConfig`, calls `syncTarget` per target, **collects results** (per-target failures captured in `SyncResult`, loop continues). |
| `syncToTarget(target, options)` | Syncs a single target.                                                                                                                                                                                                   |

Sequential (`for...of` + `await`); no parallelism. Target metadata comes from
`targets/config/target-configs.ts`, which re-exports `TARGET_DEFINITIONS` from
`src/types/targets.ts`.

| Target     | Directory   | `transforms` | `includeFields` (whitelist; others dropped)                                                                                                                        |
| ---------- | ----------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `opencode` | `.opencode` | true         | name, description, mode, model, color, temperature, steps, disable, prompt, hidden, top_p, permission, reasoningEffort, textVerbosity                              |
| `claude`   | `.claude`   | true         | name, description, model, color, tools, disallowedTools, permissionMode, maxTurns, skills, mcpServers, hooks, memory, background, effort, isolation, initialPrompt |
| `agents`   | `.agents`   | false        | _(empty — passthrough, keeps all fields)_                                                                                                                          |

`transforms` is `includeFields.length > 0` (`BaseTarget`).

## 3. `syncTarget` steps (`sync-target/sync-target.ts`)

**Paths:** `targetDir = sanitizePath(targetConfig.directory, parentRoot)`;
toolkit dir `getToolkitDir()`; project dirs
`sanitizePath(config.paths?.agents|skills || 'agents'|'skills', parentRoot)`;
manifest dir `sanitizePath(config.paths?.manifest || '.agentic-toolbox', parentRoot)`.

**SyncContext fields:** `targetDir`, `targetName`, `targetLabel`, `target`
(`BaseTarget`), `toolkitDir`, `projectAgentsDir`, `projectSkillsDir`,
`manifestDir`, `selector`, `conflict`, `transformAgents`, `options`,
`filesSynced`. All fs access goes through `utils/fs/operations`; agent writes are
atomic (`utils/fs/atomic`); the per-file conflict rule is `conflict.ts`
(`decideConflict`).

**Pre-write (`prepareTarget`, skipped on dryRun):**

1. **Backup** — if `config.sync?.backup || conflict === 'backup'` and the target
   exists, copy every entry (except existing `.bak-*`) into
   `<dir>/.bak-<YYYYMMDD-HHMMSS>`.
2. **Cleanup** — if `conflict !== 'warn'`, remove everything in the target except
   `.bak-*` (so a fresh sync starts clean while backups survive).
3. **mkdir** — ensure `agents/` and `skills/` exist.

**Conflict policy (`config.sync.conflict`, default `warn`), per agent/skill when
the destination exists:**

- `warn` — **no destructive wipe**; existing files are preserved and the
  conflicting file is skipped with a `logger.warn`.
- `overwrite` — target was wiped in cleanup, so the file is written fresh.
- `backup` — whole-target backup first, then wiped, then written fresh.

**Selection (opt-in, empty = none):** `createSelector(config)` →
`agent(file) = config.agents?.includes(file.replace(/\.md$/, ''))` and
`skill(dir) = config.skills?.includes(dir)`.

**Dry-run (`planDryRun`):** logs the plan, populates `filesSynced`, returns early
with `success: true`; no backup, cleanup, or writes.

**Agents (`syncAgents`):**

- Transform targets (`transformAgents`): for each selected toolkit `.md` then
  project `.md`, read → `target.transform(content, preserveComments)` →
  `writeFileAtomic` to `agents/<file>`. Project files override toolkit (warn on
  clash). Honors the `warn` skip via `decideConflict`.
- Non-transform targets: delegated to `mergeAgents(ctx)` (plain copy, same
  precedence + conflict policy).

**Skills (`syncSkills`):** delegated to `mergeSkills(ctx)` — recursive copy of
selected dirs into `skills/<dir>`, same precedence + conflict policy.

**Manifest (`recordManifest`):** after a successful sync, load-or-create the
per-target manifest and `updateManifestForSync(filesSynced)` → `saveManifest` at
`<manifestDir>/<target>.json`.

**Errors:** whole body in try/catch → failed `SyncResult` (loop continues).

## 4. Selection (`selection/selection.ts`)

`createSelector(config)` closes over `config.agents ?? []` and
`config.skills ?? []`. Empty or omitted lists select nothing (sync none).

## 5. Merge precedence

Project overrides toolkit (agents & skills), with conflict warnings. The
**copy path** (non-transform agents + skills) is delegated to `merger/merger.ts`
(`mergeAgents`/`mergeSkills`, selection- and conflict-aware); the **transform
path** (opencode/claude) stays inline in `sync-target.ts` (a plain copy would drop
the transform). Both share `conflict.ts` for the per-file rule.

## 6. Manifest (`manifest/manifest.ts`)

A per-target record of the last sync, stored at
`<config.paths.manifest || '.agentic-toolbox'>/<target>.json` (one file per
target, so targets don't clobber each other and the project root stays clean).
Written after each successful sync; `doctor` reads it to report the last-sync
file count. This is a record only — there is no incremental skip logic.

## 7. Quick reference — what gets written

| Source                       | Transform target (`opencode`/`claude`)                | Non-transform target (`agents`)           |
| ---------------------------- | ----------------------------------------------------- | ----------------------------------------- |
| Toolkit agent (selected)     | `transform` + atomic write                            | copy (`mergeAgents`)                      |
| Project agent (selected)     | `transform` + atomic write, overrides toolkit (+warn) | copy, overrides toolkit (+warn)           |
| Toolkit skill dir (selected) | recursive copy (`mergeSkills`)                        | recursive copy (`mergeSkills`)            |
| Project skill dir (selected) | recursive copy, overrides toolkit (+warn)             | recursive copy, overrides toolkit (+warn) |

In all rows, when `conflict === 'warn'` and the destination already exists, the
file/dir is skipped with a warning instead of being written. After the sync, a
per-target manifest is written to `<manifestDir>/<target>.json`.
