# src/cli/help/print-help — Emitting help text

## What this is

The smallest folder in `cli`: one function that decides _which_ help text to
show (global vs per-command) and emits it through the logger's `raw()` channel.
Its triviality is intentional — generation lives in
[templates](../templates/index.md), routing/validation lives in `run-cli` —
this module is just the seam between "help text" and "terminal."

## Contents

### `print-help.ts` — `printHelp(commandName?)`

- With a `commandName` that exists in the subcommands registry: emit
  `generateCommandHelp(name)`.
- Otherwise (no name, or unknown name): emit `generateGlobalHelp()`.
- Emission is `logger.raw(...)` — unprefixed stdout that bypasses level
  filtering _and_ JSON mode. Help must appear even under `--quiet` and must
  not be wrapped as a JSON log line under `--json`; `raw()` is the channel
  designed for exactly this primary output.

That's the whole file (12 lines). The membership check against
[subcommands](../../args/subcommands/index.md) makes `printHelp` total: it
can never throw on a bad name, it degrades to global help — the right
behavior for a help path reached from error cases.

### Tests

`print-help.test.ts` asserts that a known command yields command help, while
absent/unknown names fall back to global help. It pins the never-throw
fallback `run-cli` relies on when printing usage after errors.

## How it fits together

`run-cli` calls `printHelp()` (global) for `--help` with no/unknown command
and for the no-command error path, and `printHelp(args.command)` for
`--help <command>`. Text comes from [templates](../templates/index.md);
output goes through `@utils` `logger.raw`. This module imports the subcommands
registry only for the membership check — it does not parse, execute, or
format beyond selecting.

## Key ideas & gotchas

- **`raw()` is deliberate, not lazy.** Help via leveled logging would vanish
  under `--quiet` and corrupt under `--json`. If you ever route help through
  `logger.info`, you'll break both flags.
- **Never throws on bad input.** Unknown names → global help. Error paths in
  `run-cli` call this _while already handling an error_; it must not compound
  the failure with a second one.
- **Selection, not generation.** All wording/formatting decisions belong in
  [templates](../templates/index.md). Keep this file a pure router.
