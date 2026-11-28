# Sync Engine (implementation spec)

> Co-located with `src/core/sync/`. Grounded in the actual source (`engine.ts`,
`engine-internal.ts`, `merger.ts`, `manifest.ts`, `targets/`). Paths are source (`.ts`).

## 1. Data flow

```
CLI (sync)
   │  loadConfig() ─────────────► LoadedConfig { ...config, resolvedTargets }
   ▼
syncToTargets(options)                 engine.ts
   │  for each target in (options.targets ?? config.resolvedTargets)
   ▼
syncToTargetImpl(target, targetConfig, options)   engine-internal.ts
   ├─ resolve paths (sanitized): parentProjectRoot, toolkitDir, targetDir
   ├─ [non-dry-run] backup → cleanup (unless incremental) → mkdir
   ├─ selection: config.agents / config.skills (empty = none)
   ├─ [incremental] load/create manifest
   ├─ [dry-run] list what *would* sync, return early
   ├─ sync agents  (transform targets: inline transform+write; else copy)
   ├─ sync skills  (recursive copy of selected dirs)
   ├─ [incremental] persist manifest
   └─ return SyncResult
```

Core types (`src/types/`): `SyncOptions`, `SyncResult`, `LoadedConfig`, `Config`, `Target`.

## 2. Entry points (`engine.ts`)

| Function | Behavior |
|----------|----------|
| `syncToTargets(options)` | Iterates `options.targets \|\| options.config.resolvedTargets`, resolves each via `getTargetConfig`, calls `syncToTargetImpl` per target, **collects results** (per-target failures captured in `SyncResult`, loop continues). |
| `syncToTarget(target, options)` | Syncs a single target. |

Sequential (`for...of` + `await`); no parallelism. Target definitions: `targets/target-configs.ts` re-exports `TARGET_DEFINITIONS` from `src/types/targets.ts`.

| Target | Directory | `transformAgents` | Strip fields |
|--------|-----------|-------------------|--------------|
| `opencode` | `.opencode` | true | tools, disallowedTools, permissionMode, maxTurns, skills, mcpServers, hooks, memory, background, effort, isolation, initialPrompt |
| `claude` | `.claude` | true | permission, mode, temperature, steps, disable, prompt, hidden, top_p, reasoningEffort, textVerbosity |
| `agents` | `.agents` | false | *(none)* |

## 3. `syncToTargetImpl` steps (`engine-internal.ts`)

**Paths:** `targetDir = sanitizePath(targetConfig.directory, parentRoot)`; project dirs `sanitizePath(config.paths?.agents|skills || 'agents'|'skills', parentRoot)`; `incremental = config.sync?.incremental === true`.

**Pre-write (skipped on dryRun):** backup (if `config.sync.backup` or `conflict=backup` → copy target into `<dir>/.bak-<YYYYMMDD-HHMMSS>`) → cleanup (`!incremental` → remove all except `.bak-*`) → mkdir agents/skills.

**Conflict policy (`config.sync.conflict`, default `warn`):** when a destination exists — `warn` skips + warns; `overwrite` replaces; `backup` replaces (after whole-target backup). Incremental implies `overwrite`.

**Selection (opt-in, empty = none):** `agentWanted(file) = config.agents?.includes(file.replace(/\.md$/,''))`; `skillWanted(dir) = config.skills?.includes(dir)`.

**Dry-run:** logs plan, returns early with `filesSynced`; no writes/manifest/backup.

**Agents:** transform targets → inline `transformAgentContent` + write (incremental skips unchanged via content compare); non-transform `agents` → plain copy. Project pass overrides toolkit (+ conflict warning).

**Skills:** never transformed; recursive `cpSync` of selected dirs; project overrides toolkit (+ conflict warning).

**Manifest (incremental):** `updateManifestForSync` + `saveManifest` after sync.

**Errors:** whole body in try/catch → failed `SyncResult` (loop continues).

## 4. Incremental manifest (`manifest.ts`)

File `.agentic-toolbox-manifest.json` at target root. `loadManifest`/`saveManifest`/`createManifest`/`computeFileHash` (sha256, 16 hex)/`createFileEntry`/`hasFileChanged`/`updateManifestForSync`. Note: the engine's fast path compares transformed string to disk directly; the manifest is written for bookkeeping/future use.

## 5. Merge precedence

Project overrides toolkit (agents & skills), with conflict warnings. `merger.ts` encodes the same rule but the live path inlines the (transform-aware) merge.

## 6. Quick reference — what gets written

| Source | Transform target | Non-transform target |
|--------|------------------|----------------------|
| Toolkit agent (selected) | transform + write (incremental-diff) | copy |
| Project agent (selected) | transform + write, overrides (+warn) | copy, overrides (+warn) |
| Toolkit skill dir (selected) | recursive copy | recursive copy |
| Project skill dir (selected) | recursive copy, overrides (+warn) | recursive copy, overrides (+warn) |
| Manifest (incremental) | update + save | update + save |