# src/cli/commands — The five command handlers

## What this is

This folder holds the five verbs of the CLI — `sync`, `init`, `validate`,
`diff`, `doctor` — one subfolder per command, each exporting a handler with
the uniform `(args) => Promise<CommandResult>` signature declared in
`@types/cli`. Handlers are intentionally **thin adapters**: they configure
logging from flags, load config (except `init`), delegate everything
substantive to `core`, render results via the shared `logger`, and fold the
outcome into an exit code. No command reaches into `core` internals or does
its own filesystem work beyond read-only inspection (validate/diff/doctor).

The uniformity is the design: because every handler follows
_banner → load → work → report → `CommandResult`_, `run-cli` dispatches
blindly and each command stays independently understandable and testable.

## Contents

### [`sync/`](sync/index.md) — do the work

**Purpose:** perform the actual sync — the only command that writes target trees.
**Responsible for:** loading config, applying the `--conflict` override,
delegating to `syncToTargets`, printing per-target `[OK]`/error lines, and
exiting 0 iff all targets succeeded.

### [`init/`](init/index.md) — scaffold config

**Purpose:** scaffold a project's `agentic-toolbox.json` — the only
interactive command, and the only one that _produces_ config.
**Responsible for:** the overwrite guard, interactive↔scripted switching
(driven by `--targets` presence), prompts via lazily-imported
`@inquirer/prompts`, and writing `createDefaultConfig` overlaid with answers.
Ctrl-C ⇒ graceful cancel.

### [`validate/`](validate/index.md) — check config (read-only)

**Purpose:** answer "is my setup sane?" without changing anything — the
cheap pre-flight/CI config gate.
**Responsible for:** loading config (collective field errors on failure),
reporting toolkit/project inventories and resolved targets. Read-only; exit 1
only on config invalidity.

### [`diff/`](diff/index.md) — preview changes (read-only)

**Purpose:** preview what a sync would change (`+`/`M`/`=`) without writing,
so users can judge safety before committing.
**Responsible for:** per-target agent comparison (new/modified/unchanged via
the _functional_ transform) and existence-only skill checks. Exit 0 even with
changes. ⚠ Preview engine differs from sync's — see its index.

### [`doctor/`](doctor/index.md) — diagnose drift (read-only)

**Purpose:** diagnose drift read-only — what's managed vs foreign in each
target, before a sync wipe surprises anyone.
**Responsible for:** the managed-vs-foreign report per target against the
manifest, warning about files the next cleanup would wipe. Alias `check`;
exit 0 on completed diagnosis.

### `index.ts`

Barrel re-exporting the five handlers for the
[subcommands registry](../args/subcommands/index.md) to bind.

## How it fits together

`run-cli` parses flags ([args](../args/index.md)), looks the command up in
its definition, and `await`s the handler. Handlers call **down** into
`@core` (`loadConfig`, `syncToTargets`, `createDefaultConfig`,
`transformAgentContent`, `loadManifest`, `getTargetConfig`) and `@utils`
(logger, paths) — never sideways into each other. Shared pattern per handler:
set logger level/color from flags → banner (`v<version> - …`) → `loadConfig`
(validate inits excepted) → core/read work → `logger` report → `CommandResult`
with exit code. The two read-only inspectors (`validate`, `diff`, `doctor`)
additionally guarantee zero writes.

## Key ideas & gotchas

- **Thin by convention.** New behavior almost always belongs in `core`, so all
  commands (and future ones) inherit it. Handlers translate args↔results.
- **Exit codes differ per command by intent:** `sync` fails if any target
  fails; `diff`/`doctor` exit 0 with findings (output _is_ the result);
  `validate` fails only on invalid config; `init` cancel exits 0. Don't
  assume uniformity — read each index.
- **Logger is configured per handler** (quiet/verbose/noColor mapping), on top
  of `run-cli`'s `--json` handling. Inconsistent flag handling between
  commands is a handler-local bug to check first when output misbehaves.
