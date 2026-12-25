# src/cli/args — Argument parsing: registries, strategies, and the parser

## What this is

`cli/args` is everything between "the user typed something" and "a handler
receives typed arguments." It answers three questions with three registries
and one engine: _which global flags exist_ ([flags](flags/index.md)), _which
commands exist and what flags they add_ ([subcommands](subcommands/index.md)),
_how each flag type's value is parsed_ ([strategies](strategies/index.md)),
and _how argv becomes `CliArgs`_ ([parser](parser/index.md)). Keeping the
registries (data) separate from the parser (engine) and strategies (mechanics)
is what makes the CLI surface declarative: to change what's accepted, you edit
data; the engine doesn't move.

## Contents

### [`flags/`](flags/index.md) — global options

**Purpose:** declare the nine always-available options once, so parsing
legality and help text share a single source.
**Responsible for:** the global flag catalog (`--config`, `--dry-run`,
`--verbose`, `--help`, `--version`, `--targets`, `--conflict`, `--quiet`,
`--json`) as `FlagDefinition` data — canonical name, alias, description, and
parse `type` for each.

### [`subcommands/`](subcommands/index.md) — the routing table

**Purpose:** be the routing table — the authoritative list of what commands
exist, how each is invoked, and what runs.
**Responsible for:** the five `SubcommandDefinition`s (`sync`, `validate`,
`diff`, `init`, `doctor` + alias `check`), each binding name → own flags →
handler. `run-cli` dispatches from here; help renders from here.

### [`strategies/`](strategies/index.md) — value mechanics

**Purpose:** isolate per-type value mechanics so the parser loop never
branches on flag kinds.
**Responsible for:** the Strategy-pattern parsers per flag `type` (boolean =
presence, string = next token, string[] = comma-split + accumulate), selected
via `getFlagStrategy`. New flag kinds add a strategy here, not parser edits.

### [`parser/`](parser/index.md) — the engine

**Purpose:** be the engine that turns raw `argv` into the strict `CliArgs`
every handler consumes.
**Responsible for:** `parseArgs` — alias normalization → command detection →
merged flag sets → before/after-command passes → canonicalization. Unknown
flags throw; flag position doesn't matter; `--config` lands in `configPath`.

### `index.ts`

Barrel re-exporting parser, flags, and strategies (subcommands are imported
by path where needed) so `run-cli` depends on `@cli/args` surface, not files.

## How it fits together

`run-cli` calls `parseArgs(argv)` → typed `CliArgs` → routes by
`args.command` looked up in [subcommands](subcommands/index.md). The parser
consults [flags](flags/index.md) + the chosen subcommand's flags as the legal
set and [strategies](strategies/index.md) for each value. Errors are
structured `CliError`s. Nothing in `args` executes commands, loads config, or
prints — it is a pure translation layer from tokens to typed data, which is
why handlers can assume their `args` are already sane.

## Key ideas & gotchas

- **Additions are data edits.** New global flag → [flags](flags/index.md) +
  `CliArgs` field. New command → [subcommands](subcommands/index.md) +
  handler + args type. Parser/strategies change only for new _kinds_ of flags.
- **Strictness is intentional:** unknown flags/commands fail loudly (see
  [parser](parser/index.md)), and `CliArgs` has no index signature — typos
  surface immediately instead of syncing the wrong thing.
- **Aliases are a parser feature, not handler logic:** `check`/`--check`
  normalize to `doctor` before dispatch, so handlers never see aliases.
