# src/cli/commands/sync — The `sync` command handler

## What this is

`sync` is the toolkit's raison d'être — the command that actually writes
master agents/skills into `.opencode/` (or `.claude/`/`.agents/`). This
handler is deliberately _thin_: it configures logging from flags, loads the
config, applies the `--conflict` override, delegates the real work to
[`syncToTargets`](../../../core/sync/sync-orchestrator/index.md)
in `core`, renders one outcome line per target, and folds the results into an
exit code. Everything substantive (backup, transform, merge, manifest) lives
in `core/sync`; this file is the translation from CLI args to that engine and
back to terminal output.

## Contents

### `sync.ts` — `syncCommand(args: SyncArgs)`

1. **Logger setup** — `--quiet` → level `error`; `--verbose` → `debug`
   (quiet wins if both, by if/else order). Other flags (`--json`, `--no-color`)
   were already applied by `run-cli`/earlier wiring.
2. **Load + override** — `loadConfig(args.configPath)` (throws → caught →
   failure result). A CLI `--conflict` is folded into `config.sync.conflict`
   so the flag beats the file without rewriting it.
3. **Targets** — `args.targets` (comma-split by the parser's string[]
   strategy) is validated via `validateTargets`; absent means "use the
   config's resolved targets" (handled in the orchestrator).
4. **Delegate** — `syncToTargets({ config, dryRun, verbose, targets })`.
   Dry-run, backups, transforms, merges, manifests — all downstream.
5. **Report** — per result: success → `[OK]`-style line (+ verbose file list
   at debug); failure → error line + the captured error message, and the
   overall success flag flips. Footer distinguishes dry-run ("no changes
   made") from a clean pass ("Sync complete").
6. **Exit code** — `0` iff every target succeeded, else `1`. Partial success
   (one target failed) still exits non-zero — scripts can rely on that.

### Tests

`sync.test.ts` covers handler-level behavior (flag wiring, result rendering,
exit codes); `sync.e2e.test.ts` drives real end-to-end syncs in temp dirs
including conflict modes and backup buckets. Together they pin the
handler↔engine contract.

## How it fits together

Registered as the `sync` subcommand in
[`args/subcommands`](../../args/subcommands/index.md); dispatched by
`run-cli` with parsed `SyncArgs`. It calls **down** into `core` only
(`loadConfig`, `syncToTargets`) and renders through the configured `logger`
(`@utils`). It never touches the filesystem itself — a missing target dir,
a skipped conflict, a backup bucket are all `core/sync` concerns reported
back via `SyncResult`. See [commands/index.md](../index.md) for the shared
handler pattern all five commands follow.

## Key ideas & gotchas

- **`--conflict` mutates the loaded config object** (spread-assign). It does
  not persist to disk — the flag is per-run. Config-file conflict remains the
  durable default.
- **Exit code is all-or-nothing.** `allSuccess` requires _every_ target to
  succeed; a single failed target ⇒ exit 1, even if others synced. Check the
  per-target lines, not just the code, when debugging partial failures.
- **Handler stays thin on purpose.** If a fix seems to belong here (e.g.
  pre-checking dirs), it usually belongs in `core/sync` so `doctor`/`diff`
  benefit too. Resist accumulating logic in handlers.
