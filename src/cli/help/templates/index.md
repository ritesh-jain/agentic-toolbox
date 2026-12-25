# src/cli/help/templates — Help text generated from the registries

## What this is

Help text in this CLI is _generated_, not hand-written. `generateGlobalHelp`
and `generateCommandHelp` build their output by reading the live registries —
global [flags](../../args/flags/index.md) and [subcommands](../../args/subcommands/index.md)
— so the documented surface is always exactly the accepted surface. Add a
flag or a command and its help appears with no docs edit; rename one and help
follows. This single-source property is why `--help` can be trusted as the
specification of the CLI.

The templates are pure string builders: they import the registries and return
strings. Printing is someone else's job ([print-help](../print-help/index.md));
formatting decisions (padding, sections) live here and only here.

## Contents

### `templates.ts`

- **`generateGlobalHelp()`** — the top-level `--help` body: usage line, a
  `Global Options` section rendered flag-by-flag from the flags registry
  (via `renderFlagLine`), a `Commands` section from the subcommands registry,
  then hand-written framing: examples, an `agentic-toolbox.json` config
  sketch, the target list, and the auto-discovery rules. Dynamic parts
  (flags/commands) stay in sync forever; static prose changes only by editing
  this file.
- **`generateCommandHelp(name)`** — per-command help: the command's own flags
  plus the subset of globals worth showing (`config`, `verbose`, `help`) that
  the command doesn't already redefine. Unknown names return a plain
  `Unknown command: …` string rather than throwing (callers validate first).
- **`renderFlagLine(flag)`** — one flag → one padded line
  (`--name, -a<padding> description`). The shared formatter both generators
  use; alias rendering (`-c`) and column alignment live here.

### Tests

`templates.test.ts` asserts the generated text contains the registry-derived
content (every global flag, every command) and correct per-command filtering.
It protects the no-drift promise: if a flag is added to the registry, help
must show it — a failure here means the generator stopped reading the registry.

## How it fits together

[`printHelp`](../print-help/index.md) selects global vs command help and emits
via `logger.raw`. `run-cli` calls `printHelp` for `--help`, no-command, and
unknown-command paths. Inputs are the two registries under
[`cli/args`](../../args/index.md); output is a single string. Templates never
execute commands or read config — they describe the CLI, they don't run it.

## Key ideas & gotchas

- **Static prose can rot; generated parts can't.** The examples/config-sketch
  block is hand-written — it still shows a removed `"incremental": false` key
  in its sample `sync` object (the feature was replaced by `conflict`).
  Harmless, but it's the one spot where help _can_ drift; update it with care.
- **Per-command help de-duplicates globals.** A flag the command defines
  itself (e.g. `sync --targets`) is shown once, from the command's entry —
  global `config`/`verbose`/`help` are appended only if absent.
- **Unknown command ⇒ string, not throw.** `generateCommandHelp` is total;
  validation of the name is the caller's (`printHelp` checks membership).
