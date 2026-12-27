# src/core/sync/targets/config — The derived target-config view

## What this is

This folder exposes the toolkit's _config-facing_ view of targets: for each
platform, the directory it writes to and the functional-pipeline metadata
(blacklists, transform flags). Crucially, it does **not** define that data —
it re-exports it from the single source of truth in `@types/targets`
(`TARGET_DEFINITIONS`). Its purpose is placement: `core/sync` code (the
orchestrator, `diff`) imports target configs from within its own layer via
`@core` barrels, while the canonical definitions live down in the `types`
leaf. This module is the bridge that keeps the layering clean.

Understanding the three-way split matters for anyone touching target policy:
this config view (derived), the `@types` definitions (blacklist + flags), and
the OOP `includeFields` whitelists on each target class. Only the first two
are the same data; the third is the parallel hand-authored list (see
[targets/index.md](../index.md)).

## Contents

### `target-configs.ts`

- `TARGET_CONFIGS` — literally `TARGET_DEFINITIONS` assigned to a
  `Record<Target, TargetConfig>`. No copying, no transformation: same object,
  sync-layer name.
- `getTargetConfig(target)` — delegates straight to `getTargetDefinition`
  from `@types` (which throws `Unknown target: …` for bad names). This is
  what `syncToTargets` and `diff` call to learn a target's directory and
  `transformAgents` flag.
- Re-exports `getAllTargetConfigs` and `getTargetNames` from `@types` for
  barrel completeness.

The file is 17 lines because the work is elsewhere (definitions in `types`,
instances in the sibling target classes). What it _does_ provide is the seam:
sync code depends on `getTargetConfig` (this folder), so the underlying
definition table could move without touching the orchestrator.

### Tests

`target-configs.test.ts` asserts the derived view resolves a config for every
known target, that directories are the expected `.opencode`/`.claude`/
`.agents`, and that unknown targets throw. It pins the `@types` → sync bridge
so a future refactor of the definition table fails loudly here first.

## How it fits together

`sync-orchestrator` calls `getTargetConfig(target)` per target and passes the
result into `syncTarget`; `diff` reads `transformAgents` + `directory` from
the same config; schema validation uses `getTargetNames` (via `@types`
directly) to know which target names are legal. The OOP instances
(`getTarget`) are a _parallel_ registry in [../index.ts](../index.ts) — config
answers "where/flags," instances answer "how to transform." Both are keyed by
the same `Target` union, so they can't drift on _which_ platforms exist, only
on field policy.

## Key ideas & gotchas

- **Derived, not defined.** Editing `TARGET_CONFIGS` here does nothing — edit
  `TARGET_DEFINITIONS` in `@types/targets.ts`. This file exists for layering,
  not as a second source of truth.
- **Config ≠ instance.** `getTargetConfig` (data: directory/flags/blacklists)
  vs `getTarget` (behavior: `transform()`). Needing one and calling the other
  is a category error the similar names invite — check the import path.
- **The `transformAgents` flag here is the functional view.** `syncTarget`
  instead derives its routing from the OOP instance's `transforms` getter.
  Two computations of "does this target transform?" — unification debt, noted
  in [targets/index.md](../index.md).
