# Sync Engine (implementation spec)

> Co-located with `src/core/sync/`. Grounded in the actual source
> (`sync-orchestrator.ts`, `sync-target.ts`, `selection.ts`, `targets/`). Paths
> are source (`.ts`).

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
   ├─ syncAgents (transform targets: transform+write; else copy)
   ├─ syncSkills (recursive copy of selected dirs)
   └─ return SyncResult
```

Core types (`src/types/`): `SyncOptions`, `SyncResult`, `LoadedConfig`, `Config`,
`Target`, `ConflictMode`.

## 2. Entry points (`sync-orchestrator/sync-orchestrator.ts`)

| Function | Behavior |
|----------|----------|
| `syncToTargets(options)` | Iterates `options.targets \|\| options.config.resolvedTargets`, resolves each via `getTargetConfig`, calls `syncTarget` per target, **collects results** (per-target failures captured in `SyncResult`, loop continues). |
| `syncToTarget(target, options)` | Syncs a single target. |

Sequential (`for...of` + `await`); no parallelism. Target metadata comes from
`targets/config/target-configs.ts`, which re-exports `TARGET_DEFINITIONS` from
`src/types/targets.ts`.

| Target | Directory | `transforms` | `includeFields` (whitelist; others dropped) |
|--------|-----------|--------------|---------------------------------------------|
| `opencode` | `.opencode` | true | name, description, mode, model, color, temperature, steps, disable, prompt, hidden, top_p, permission, reasoningEffort, textVerbosity |
| `claude` | `.claude` | true | name, description, model, color, tools, disallowedTools, permissionMode, maxTurns, skills, mcpServers, hooks, memory, background, effort, isolation, initialPrompt |
| `agents` | `.agents` | false | *(empty — passthrough, keeps all fields)* |

`transforms` is `includeFields.length > 0` (`BaseTarget`).

## 3. `syncTarget` steps (`sync-target/sync-target.ts`)

**Paths:** `targetDir = sanitizePath(targetConfig.directory, parentProjectRoot)`;
toolkit dirs `path.join(getToolkitDir(), 'agents'|'skills')`; project dirs
`sanitizePath(config.paths?.agents|skills || 'agents'|'skills', parentProjectRoot)`.

**SyncContext fields:** `targetDir`, `toolkitAgentsDir`, `toolkitSkillsDir`,
`projectAgentsDir`, `projectSkillsDir`, `selector`, `filesSynced`, `targetName`,
`targetConfig`, `target` (the `BaseTarget` instance), `options`, `conflict`,
`transformAgents`.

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
  project `.md`, `writeAgent` reads the file, runs
  `target.transform(content, config.transform?.preserveComments ?? false)`, and
  writes to `agents/<file>`. Project files override toolkit (warn on clash).
- Non-transform targets: `copyAgent` does a plain `copyFileSync` (same
  project-over-toolkit precedence and warn).
- Both `writeAgent` and `copyAgent` honor the `warn` skip branch: if
  `conflict === 'warn'` and the destination exists, warn + skip.

**Skills (`syncSkills`):** never transformed; `copySkill` recursively `cpSync`s
each selected dir into `skills/<dir>`, with the same `warn` skip branch and
project-over-toolkit precedence (warn on clash).

**Errors:** whole body in try/catch → failed `SyncResult` (loop continues).

## 4. Selection (`selection/selection.ts`)

`createSelector(config)` closes over `config.agents ?? []` and
`config.skills ?? []`. Empty or omitted lists select nothing (sync none).

## 5. Merge precedence

Project overrides toolkit (agents & skills), with conflict warnings. This is
implemented inline in `sync-target.ts` (transform-aware); `merger/merger.ts`
encodes a similar rule but is **unused scaffolding**.

## 6. Unused scaffolding

`manifest/manifest.ts` (incremental manifest helpers) and `merger/merger.ts` are
exported from the barrel but **not called by the live path**. There is no
incremental sync, no `--incremental`, and no manifest in the live flow.

## 7. Quick reference — what gets written

| Source | Transform target (`opencode`/`claude`) | Non-transform target (`agents`) |
|--------|----------------------------------------|---------------------------------|
| Toolkit agent (selected) | `transform` + write (`writeAgent`) | copy (`copyAgent`) |
| Project agent (selected) | `transform` + write, overrides toolkit (+warn) | copy, overrides toolkit (+warn) |
| Toolkit skill dir (selected) | recursive copy (`copySkill`) | recursive copy (`copySkill`) |
| Project skill dir (selected) | recursive copy, overrides toolkit (+warn) | recursive copy, overrides toolkit (+warn) |

In all rows, when `conflict === 'warn'` and the destination already exists, the
file/dir is skipped with a warning instead of being written.