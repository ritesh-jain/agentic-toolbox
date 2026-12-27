# src/cli/args/subcommands — The command registry (routing table)

## What this is

If [flags](../flags/index.md) catalog _options_, this module catalogs
_commands_: the five things a user can ask the tool to do (`sync`, `validate`,
`diff`, `init`, `doctor`), each with its description, its own flag set, and
the handler function that implements it. It is the CLI's routing table —
`run-cli` looks the invoked command up here, and help text is generated from
the same entries, so the documented commands and the runnable commands can
never drift apart.

The design keeps three concerns in one declaration per command: _what it's
called_ (name + optional alias), _how it's invoked_ (its flags), and _what
runs_ (the handler). Adding a command is adding one entry here (plus the
handler in `cli/commands` and its args type in `@types`).

## Contents

### `subcommands.ts` — `subcommands: SubcommandDefinition[]`

Five entries, in help-display order:

- **`sync`** — flags: `--dry-run`, `--verbose`, `--targets`, `--config`
  (handler: `syncCommand`). The primary verb.
- **`validate`** — flags: `--config`, `--verbose` (`validateCommand`).
  Read-only config/definition check.
- **`diff`** — flags: `--config`, `--targets` (`diffCommand`). Preview,
  read-only.
- **`init`** — flags: `--force`, `--agents`, `--skills` (`initCommand`).
  Scaffolds a config; the only interactive command.
- **`doctor`** (alias **`check`**) — flags: `--config`, `--verbose`
  (`doctorCommand`). Read-only drift report. The alias exists because
  `doctor`/`check` naming varies by convention; the parser normalizes
  `--check` (flag form) and `check` (positional) to this canonical entry.

Per-command flags _supplement_ the global registry ([flags](../flags/index.md)):
the parser merges both sets, with the command's entries winning on conflict
(and help de-duplicating globals a command already lists). Types are declared
per flag (`boolean`/`string`/`string[]`) and interpreted by
[strategies](../strategies/index.md). Each entry's `handler` has the uniform
signature `(args: CliArgs) => Promise<CommandResult>` — `run-cli` dispatches
without knowing which command it is.

Note what is _not_ here: no execution logic, no output handling, no config
loading. This module is pure declaration — handlers live in
[`cli/commands`](../../commands/index.md), parsing in
[parser](../parser/index.md), help rendering in
[`cli/help`](../../help/index.md).

### Tests

`subcommands.test.ts` pins the registry's integrity: expected command names
present, the `doctor`/`check` alias resolves, every entry has a description
and a callable handler, and flag names don't collide with globals in a
breaking way. It protects the routing table `run-cli` and help both trust.

## How it fits together

`run-cli` validates the invoked command against this list (unknown → error +
help; none → usage + exit 1) and dispatches `cmd.handler(args)`. The
[parser](../parser/index.md) uses it twice: to find the command (including
alias normalization) and to obtain that command's flags. Help templates render
command lists and per-command options from these same entries. It is, with
flags, one of the two registries that _define_ the CLI surface.

## Key ideas & gotchas

- **Alias handling is parser-assisted.** `doctor`'s alias `check` works both
  as a positional (`… check`) and in flag form (`… --check`); the parser
  normalizes either to the canonical name before lookup. Handlers only ever
  see canonical names.
- **Flag ownership is layered:** globals (flags/) + command flags (here),
  merged by the parser. A name defined in both resolves to the command's
  entry — useful for overrides, dangerous for accidental shadowing.
- **Order is display order.** The array order is the `--help` command order.
  Reordering entries changes help output (and any snapshot tests) — treat it
  as intentional sequencing, sync first.
