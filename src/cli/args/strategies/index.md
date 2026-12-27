# src/cli/args/strategies — Strategy-pattern flag value parsing

## What this is

Parsing a flag's _value_ depends on its declared type — booleans consume
nothing, strings consume the next token, string-lists consume a
comma-separated token and accumulate across repetitions. This module encodes
that variation as the **Strategy pattern**: one small parser object per flag
type, selected by type, so the main parser loop never branches on types and a
new flag type means a new strategy rather than surgery on the loop.

It is the cleanest example of the codebase's "small, single-purpose modules"
style: three strategies, a registry record, and a selector — each doing one
thing, each testable in isolation.

## Contents

### `strategies.ts`

- **`booleanStrategy`** — presence _is_ the value. Returns `true`, consumes
  no token (`nextIndex` unchanged). `--verbose` with no following value.
  (There is no `--no-verbose` negation form.)
- **`stringStrategy`** — consumes the next argv token as the value; throws a
  `CliError` (`flagRequiresValue`) if the flag is last with nothing after it.
- **`stringArrayStrategy`** — consumes one token, splits on commas
  (`--targets opencode,claude` → `['opencode', 'claude']`), trims entries,
  and _appends_ to any existing value — so `--agents a --agents b` accumulates
  instead of overwriting. This accumulate behavior is unique to lists.
- **`FLAG_STRATEGIES`** — `Record<FlagDefinition['type'], FlagStrategy>`
  mapping `'boolean' | 'string' | 'string[]'` → strategy. Typed as a full
  `Record`, so adding a `type` to `FlagDefinition` without a strategy is a
  compile error.
- **`getFlagStrategy(type)`** — the selector the parser calls. Unknown types
  throw `CliError` (`unsupportedFlagType`) rather than returning undefined —
  defensive, since types are compile-time closed but runtime data is not.

Each strategy honours a shared contract (`FlagParseResult`): the parsed
`value` plus `nextIndex` (where the parser should resume). The parser owns
index advancement; strategies only report how far they consumed.

### Tests

`strategies.test.ts` covers each strategy in isolation: boolean no-consume,
string value/missing-value error, string[] comma-split + trim + accumulation
across repetitions, and unknown-type rejection via `getFlagStrategy`. They
pin the token-consumption contract the parser loop depends on.

## How it fits together

The [parser](../parser/index.md) owns argv traversal: it finds a flag's
definition, calls `getFlagStrategy(def.type).parse(...)` with the current
index and any existing value, stores `result.value`, and resumes at
`result.nextIndex`. [Flags](../flags/index.md) declare types;
[subcommands](../subcommands/index.md) assign them per command. Errors are
structured `CliError`s (messages from `@utils` `MESSAGES`), rendered by
`run-cli` — strategies never print.

## Key ideas & gotchas

- **Repetition semantics differ by type.** Booleans/strings overwrite or stay
  `true`; `string[]` _accumulates_. If a user repeats `--targets`, they get
  the union — intended, but know it before debugging "extra target appeared."
- **`nextIndex` is the contract.** A strategy that miscounts consumed tokens
  corrupts all subsequent parsing. When adding a strategy, test the resume
  index explicitly.
- **The `Record` type is the extensibility guard.** New flag type ⇒ new
  strategy + record entry, or the compiler refuses to build. That's the
  pattern working as intended.
