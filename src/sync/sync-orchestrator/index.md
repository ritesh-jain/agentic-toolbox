# src/core/sync/sync-orchestrator — Fanning a sync out across targets

## What this is

The orchestrator is the thin coordinator above the per-target executor: given
the resolved target list, it runs each target's sync in turn and collects the
results. Its whole reason to exist is _isolation_ — each target syncs
independently, failures are captured per-target (never thrown across targets),
and the caller gets one `SyncResult` per target to report. Keeping this
separate from the executor (`sync-target`) means the loop/fan-out policy lives
in one obvious place and can be reasoned about without the executor's
filesystem internals.

## Contents

### `sync-orchestrator.ts`

- **`syncToTargets(options)`** — the main entry (called by the `sync`
  command). It picks the target list from `options.targets` (per-run override)
  or falls back to `config.resolvedTargets`, then for each target looks up its
  config (`getTargetConfig`) and awaits `syncTarget`, pushing each
  `SyncResult`. Sequential by design: targets write to disjoint directories,
  so parallelism would buy little and complicate logging/manifest ordering.
- **`syncToTarget(target, options)`** — the single-target convenience used by
  tests and any caller that already knows its target. It is all the plural
  version does per iteration, factored out.

The failure-isolation behavior actually lives one level down: `syncTarget`
wraps its body in try/catch and _returns_ a failed `SyncResult` instead of
throwing. The orchestrator's contribution is simply not to stop at a failure —
it records the result and moves to the next target. One broken target (say, an
unwritable `.claude/`) therefore never prevents `.opencode/` from syncing.

### Tests

Three suites: `sync.test.ts` (orchestration over the target list, config
resolution, strip-field invariants, manifest assertions),
`sync-orchestrator.test.ts` (backup creation through a full target run,
override path), and `sync.integration.test.ts` (end-to-end multi-target
behavior). They pin the contract that results align 1:1 with requested
targets and that one target's failure is reported, not fatal.

## How it fits together

`cli/commands/sync` loads the config, builds `SyncOptions`, and calls
`syncToTargets`. The orchestrator resolves each target's `TargetConfig`
(directory, transform flags) and hands off to
[`syncTarget`](../sync-target/index.md), which does all real work (backup,
transform/merge, manifest) and returns a `SyncResult`. The command then
renders one outcome line per target and derives the process exit code from
whether _all_ results succeeded. Dry-run is handled inside `syncTarget`
(it plans instead of writing), so the orchestrator is mode-agnostic.

## Key ideas & gotchas

- **Per-target failure ≠ run failure.** Check every `SyncResult.success`, not
  just the first. The CLI exit code reflects "all succeeded," but partial
  success (opencode ✓, claude ✗) is a normal, reportable outcome.
- **Override order matters:** `options.targets` (e.g. `--targets`) beats
  `config.resolvedTargets` (config file or auto-discovery). Debugging "wrong
  target synced" often means a stale CLI override, not a config problem.
- **Sequential execution is intentional.** Target dirs are disjoint, but
  sequential keeps logs readable, manifests ordered, and reasoning simple.
