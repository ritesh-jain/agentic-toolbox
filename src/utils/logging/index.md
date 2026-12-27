# src/utils/logging — One logger, human- and machine-readable

## What this is

This folder provides the toolkit's single logging abstraction. Every layer
above it reports progress ("Synced to .opencode"), warnings (conflicts
skipped), backups created, and errors through the `Logger` interface here
rather than `console.log`. That indirection is what makes the CLI's output
flags work: `--verbose` raises the level, `--quiet` suppresses it, `--no-color`
strips ANSI codes, and `--json` switches the _same_ log calls to
machine-readable JSON lines.

The folder splits cleanly into a **contract** (`levels.ts`: the `Logger`
interface and `LogLevel` type) and its **implementation** (`console.ts`: the
`ConsoleLogger` class behind the shared `logger` singleton). Code depends on
the interface; only the CLI wiring touches the concrete logger.

## Contents

### `levels.ts` — the contract

- `LogLevel` is `'debug' | 'info' | 'warn' | 'error' | 'success'`. Note that
  `success` is a first-class level (rendered as a green `[OK]`), not just an
  info message — sync's confirmations use it.
- `LoggerOptions` describes construction: starting level, color preference,
  and injectable stdout/stderr streams (injection is what makes the logger
  testable without capturing the real console).
- `Logger` is the interface callers program against: level/color/json/run-id/
  stream setters, the five level methods, and `raw()` — an unprefixed write to
  stdout reserved for primary, machine-facing output (e.g. help text, diffs)
  that shouldn't carry a level tag or be suppressed by verbosity.

### `console.ts` — the implementation

- `ConsoleLogger` holds the mutable runtime state (level, color, streams,
  json mode, run id). `createLogger(options)` builds one; the module also
  exports a shared `logger` singleton that the CLI configures from flags.
- **Level filtering**: each level has a rank (`debug` 0 … `error` 3, with
  `success` ranked equal to `info` at 1); a message prints only if its rank
  meets the configured level. `--verbose` sets `debug` so `[DEBUG]` traces
  appear; `--quiet` sets `error` so only failures survive.
- **Stream routing**: `warn`/`error` go to stderr, everything else to stdout —
  so piping stdout never mixes diagnostics into data output.
- **Color**: ANSI prefixes per level, but only when the stream is a TTY _and_
  color isn't disabled — piped output stays clean automatically.
- **JSON mode**: when enabled, each entry becomes one JSON object per line
  (`ts`, `level`, `runId`, `message`, optional `args`) — JSONL, designed for
  `jq`/pipelines. `raw()` bypasses even this and writes the literal line.
- `generateRunId()` mints a short hex correlation id so a multi-target sync's
  lines can be grouped; the `log(message, verbose)` convenience helper logs at
  debug only when verbose is on.

### Tests

`levels.test.ts` pins the contract/ranking assumptions; `console.test.ts` and
`console.output.test.ts` exercise filtering, routing, color/TTY behavior, and
JSON formatting against injected streams. They protect the promise that the
CLI flags (`--verbose/--quiet/--json/--no-color`) only _configure_ this
logger — no command formats output by hand.

## How it fits together

`cli` reads the output flags and configures the shared `logger` (level, color,
json, run id) once at startup. `core` never touches `console` directly — sync,
backups, conflicts, and the merger all report through `logger`
(`success` for `[OK]` lines, `warn` for skipped conflicts, `debug` behind
`log(...)` for verbose traces). `doctor`/`diff` use `raw()` for their primary
report bodies. Swapping the implementation (e.g. a file logger) would mean
touching only this folder, because callers hold the `Logger` interface.

## Key ideas & gotchas

- **The shared `logger` is mutable global state.** Its level/json/color are set
  from CLI flags at startup; tests that assert output must inject their own
  streams or a fresh `ConsoleLogger`, not fight over the singleton.
- **`success` ranks with `info`.** At `--quiet` (`error`), `[OK]` confirmations
  disappear along with info — expected, but surprising if you don't know it.
- **`raw()` ignores level _and_ JSON mode.** Use it only for deliberate,
  primary output (help, diff bodies). Diagnostics belong in leveled calls.
- **Color is TTY-gated twice** (preference _and_ `isTTY`). Redirected output
  is plain even without `--no-color`; forcing color into a pipe needs care.
