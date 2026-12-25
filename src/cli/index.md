# src/cli — The command-line interface (top layer)

## What this is

`cli` is the only layer a user touches directly: it turns `argv` into typed
arguments, routes to one of five commands, renders their output, and maps
results to process exit codes. It depends on everything below it (`@types`,
`@utils`, `@core`) and nothing depends on it — the bin entry (`src/index.ts`)
calls straight in. Its internal split mirrors the lifecycle of a run:
**parse** ([args](args/index.md)) → **dispatch** (`run-cli.ts`) →
**execute** ([commands](commands/index.md)) → **explain** ([help](help/index.md)).

Two cross-cutting decisions define the layer. First, _strictness at the
boundary_: unknown flags/commands fail loudly with structured errors before
any work happens, and bare `agentic-toolbox` (no command) shows usage and
exits non-zero — it never silently defaults to `sync`. Second, _output is
configured once_: `--verbose/--quiet/--json/--no-color` are applied to the
shared logger up front, so all five commands render consistently without
per-command formatting logic.

## Contents

### `run-cli.ts` — the dispatcher

`runCli(argv)` is the entry point (`src/index.ts` → here). In order it:

1. **Stamps a run id** (`generateRunId`) so JSONL output lines correlate.
2. **Short-circuits `--version`/`-V`** — prints the package version raw, exit 0.
3. **Parses** via [args parser](args/parser/index.md); enables JSON logging if
   `--json` (so even parse-adjacent logs honor it).
4. **Handles `--help`** — per-command help if the named command exists, else
   global; exit 0.
5. **Rejects empty/unknown commands** — no command ⇒ error + command list +
   help, exit 1 (deliberately _not_ a default sync); unknown ⇒ error + help,
   exit 1.
6. **Dispatches** to the matched subcommand's handler and returns its
   `CommandResult`; any thrown error is caught, logged, and mapped to exit 1.

This routing/validation core is why handlers stay thin: unknown-command and
help semantics exist in exactly one place.

### [`args/`](args/index.md) — parse

**Purpose:** translate raw `argv` tokens into the strict `CliArgs` object
handlers consume — the boundary where typos fail fast.
**Responsible for:** the registries ([flags](args/flags/index.md),
[subcommands](args/subcommands/index.md)), per-type value
[strategies](args/strategies/index.md), and the [parser](args/parser/index.md)
(positions don't matter, aliases normalize, unknowns throw).

### [`commands/`](commands/index.md) — execute

**Purpose:** implement the five user verbs as thin adapters over `core` —
configure logging, load config, delegate, report, set exit code.
**Responsible for:** each handler's flag→core wiring and rendering: `sync`
(writes via core), `init` (scaffolds config, interactive),
`validate`/`diff`/`doctor` (read-only inspection). Uniform shape; sync logic
itself lives in `core`.

### [`help/`](help/index.md) — explain

**Purpose:** show accurate help/usage without ever being suppressed or
mangled by output modes.
**Responsible for:** registry-generated help text
([templates](help/templates/index.md) — always current by construction) and
its raw emission ([print-help](help/print-help/index.md)), exempt from
quiet/JSON suppression by design.

### `index.ts`

Barrel re-exporting args/commands/help for the bin entry and tests.

### Tests

`run-cli.test.ts` pins dispatch semantics (version short-circuit, help
routing, no-command/unknown-command exit 1, error→exit 1) plus
`index.test.ts`/`smoke.test.ts` at the `src` root. Per-area suites live with
their folders (see each subfolder's index).

## How it fits together

`src/index.ts` (bin) → `runCli` → [args parser](args/parser/index.md) →
subcommand [handler](commands/index.md) → `@core` (loadConfig, sync engine,
transform) + `@utils` (logger pre-configured here, fs via core) →
`CommandResult` → process exit code. `run-cli` owns the only argv→exit-code
mapping; `core` never sees raw argv, and `cli` never implements sync logic.
Deep reference: [cli.md](cli.md).

## Key ideas & gotchas

- **Bare invocation is an error, not a sync.** No command ⇒ usage + exit 1.
  Scripts must name a verb; don't add a default-to-sync convenience here.
- **Fail fast at the boundary.** Parse errors and unknown commands stop the
  run before config loading or any filesystem touch — `run-cli` + parser
  strictness is the safety perimeter.
- **Output config is global/threaded once.** `--json` is enabled in `run-cli`
  before dispatch (so handler logs are JSON too); `--verbose/--quiet` are
  applied per-handler to the shared logger. Inconsistent output usually means
  a handler forgot its logger setup, not a core problem.
