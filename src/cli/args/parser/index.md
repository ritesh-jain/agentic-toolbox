# src/cli/args/parser — Turning `argv` into typed `CliArgs`

## What this is

The parser is the component that converts the raw `process.argv` token list
into the strongly-typed `CliArgs` object every command handler consumes. It
sounds simple until you meet the real requirements: flags may appear _before
or after_ the command (`--verbose sync` and `sync --verbose` both work),
kebab-case user input must map to camelCase fields, short aliases must
resolve, list flags accumulate, command aliases (`check`) must normalize to
canonical names, and _unknown_ input must fail with a structured error rather
than being silently ignored. This module owns all of that, delegating per-flag
value mechanics to the [strategies](../strategies/index.md).

The output contract is strict by design: `CliArgs` (in `@types/cli`) has no
index signature, so every supported flag is a declared field. Parsing can't
smuggle undeclared keys into handlers — anything not in the merged flag set
is an error at this boundary.

## Contents

### `parser.ts`

**Overall flow — `parseArgs(argv)`:**

1. **Alias normalization (pre-pass).** Flag-form command aliases
   (`--check`) are rewritten to positional tokens (`check`) so the command
   finder below sees them uniformly. (This is what makes `… --check` work
   as a command despite looking like a flag.)
2. **Find the command.** First non-flag token is the command; its definition
   is looked up by name _or_ alias in [subcommands](../subcommands/index.md).
3. **Merge flag sets.** Global [flags](../flags/index.md) + the command's own
   flags form the legal set for this invocation (globals alone if no command).
4. **Two parse passes.** Flags _before_ the command and _after_ it are parsed
   by the same `parseFlags` loop over two slices, then merged (after-pass
   wins) — this is what makes flag position irrelevant.
5. **Canonicalize.** An alias command token is rewritten to its canonical
   name, so downstream lookups (which match on `name`) always succeed.

**The loop — `parseFlags(argv, startIndex, allFlags)`:**

- `--long` flags: kebab→camel name conversion, definition lookup
  (`findFlagDef` by canonical name or alias) — unknown ⇒ `CliError`
  (`unknownFlag`). The `--config` flag is stored under `configPath` (the
  `CliArgs` field name), the one deliberate rename.
- `-x` short flags: single-char alias lookup in the same merged set.
- Per-flag value extraction is delegated to
  `getFlagStrategy(def.type).parse(...)`, which returns the value and the
  next index to resume from; positional (non-flag) tokens fill `command` if
  unset (first one wins).

**Lookup helpers** — `getFlagDefinition(name)` and
`getSubcommandDefinition(name)` expose the registries (by name or alias) for
callers like help generation that need definitions without parsing.

### Tests

`parser.test.ts` exercises command detection, before/after flag merging,
kebab→camel mapping, alias normalization (`--check`), short flags, list
accumulation (via strategies), unknown-flag errors, and the `configPath`
rename. It protects the "position doesn't matter, unknowns fail loud"
contract `run-cli` depends on.

## How it fits together

`run-cli` calls `parseArgs` first thing after the `--version` short-circuit;
everything downstream (help routing, command handlers) consumes only the
returned `CliArgs`. Inputs are pure registries: [flags](../flags/index.md) for
globals, [subcommands](../subcommands/index.md) for commands + their flags,
[strategies](../strategies/index.md) for value mechanics. Errors are
`CliError`s with `MESSAGES` wording, caught and rendered by `run-cli`.

## Key ideas & gotchas

- **Two passes, merged-after-wins.** If the same flag appears before _and_
  after the command, the after-command value wins (except `string[]`, which
  accumulates across both). Position-independent ≠ order-independent.
- **First positional is the command.** Extra positionals are ignored (only
  `args.command` records the first). `sync extra args` won't error — it syncs.
- **Unknown flags are errors, by design.** A typo'd `--tagets` fails fast
  with `Unknown flag` instead of syncing the wrong thing silently. This
  strictness is the point of the no-index-signature `CliArgs` type.
- **Alias normalization happens twice** (flag-form pre-pass + canonical-name
  rewrite at the end). Removing either breaks `doctor`'s `check` alias in one
  of its two spellings.
