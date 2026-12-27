# src/cli/args/flags — The global flag registry

## What this is

This module is the toolkit's global flag catalog: the nine options that apply
to _every_ command (`--config`, `--dry-run`, `--verbose`, `--help`,
`--version`, `--targets`, `--conflict`, `--quiet`, `--json`). Each entry is a
`FlagDefinition` — canonical camelCase `name`, one-letter `alias`, a
description, and a `type` that decides how its value is parsed (see
[strategies](../strategies/index.md)).

Why a registry instead of ad-hoc parsing? Because three consumers must agree
on what flags exist: the **parser** (which flags are legal), the **help
generator** (which flags to document), and the **types** (`CliArgs` fields).
Defining them once, here, means adding a global flag is a one-line registry
entry plus its `CliArgs` field — help text and parsing follow automatically.
Command-_specific_ flags (e.g. `init --force`) live in
[subcommands](../subcommands/index.md), not here; the parser merges the two
sets per invocation.

## Contents

### `flags.ts` — `flags: FlagDefinition[]`

The nine globals, in help-display order (`--config`, `--dry-run`, `--verbose`,
`--help`, `--version`, `--targets`, `--conflict`, `--quiet`, `--json`).
Naming conventions to notice:

- **`name` is camelCase** (`dryRun`, `noColor`-style). Users type kebab-case
  (`--dry-run`); the parser converts (`kebabToCamel`) before lookup, so the
  registry stores the canonical JS identifier.
- **`alias` is a single character** (or absent). `--conflict` and `--json`
  deliberately have none — short-flag namespace is kept small and unambiguous.
- **`type` drives parsing**: `boolean` flags consume no following token,
  `string` consumes one, `string[]` consumes one comma-separated token and
  accumulates. The type is interpreted by the strategy layer, not here.
- **Descriptions are user-facing** — they render verbatim in `--help`. Write
  them as end-user guidance, not implementation notes.

Note `--config` maps to `CliArgs.configPath` in the parser (the registry says
`config`; the args type says `configPath`) — a deliberate rename so
`configPath` never collides with a loaded `Config` object in handlers.

### Tests

`flags.test.ts` pins the registry's shape (required fields, valid types,
unique names/aliases). It protects the parser/help contract: a malformed
entry (duplicate alias, missing description) fails here rather than producing
weird help or parse behavior downstream.

## How it fits together

The [parser](../parser/index.md) combines this global list with the invokved
subcommand's own flags (`[...flags, ...subcommand.flags]`) to decide what's
legal for a given invocation. [Help templates](../../help/templates/index.md)
render global help directly from this array. `run-cli` handles `--version`/
`--help`/`--json` semantics after parsing. This module imports nothing but
`@types` — pure data, safe for any layer of `cli` to read.

## Key ideas & gotchas

- **Registry-first flag addition:** new global flag = entry here + field in
  `CliArgs` (`@types/cli`) + handler consumption. Help/parser need no edits.
- **Kebab on the command line, camelCase here.** A flag typed `--dry-run` by
  the user is `dryRun` in the registry and in `CliArgs`. Don't add kebab names
  to the registry.
- **Aliases are global real estate.** One letter, one flag, across globals
  _and_ subcommands (the parser searches the merged set). `-v` already means
  verbose; don't reuse it for a subcommand flag.
