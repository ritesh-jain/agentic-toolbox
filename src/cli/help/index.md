# src/cli/help — Help text: generated from the registries, emitted raw

## What this is

`cli/help` owns everything the user sees when they ask for help (`--help`,
no-command usage, unknown-command guidance). Its defining property is that
help is **derived, not duplicated**: both the global and per-command texts are
generated from the live flag/command registries in
[`cli/args`](../args/index.md), so documentation and behavior share one source
and cannot drift (with one static-prose exception, noted below). The folder
splits into _generation_ (templates) and _emission_ (print-help), keeping
string-building separate from terminal output.

## Contents

### [`templates/`](templates/index.md) — the generators

**Purpose:** generate accurate help text from the live registries, so docs
and behavior share one source and cannot drift.
**Responsible for:** `generateGlobalHelp()` (usage, registry-rendered global
flags + command list, examples, config sketch, auto-discovery notes) and
`generateCommandHelp(name)` (command flags + non-duplicate globals), via the
shared `renderFlagLine` formatter. ⚠ The hand-written config sketch still
shows a removed `incremental` key — the one place help can rot; generated
sections cannot.

### [`print-help/`](print-help/index.md) — the emitter

**Purpose:** emit the selected help text in a way that survives `--quiet` and
stays literal under `--json`, without ever throwing from error paths.
**Responsible for:** `printHelp(command?)` — known command → command help,
anything else → global help, emitted via `logger.raw()`. Selection only;
wording lives in [templates](templates/index.md).

### `index.ts`

Barrel re-exporting templates + print-help for `@cli` consumers.

## How it fits together

`run-cli` is the sole caller: `--help [cmd]` → `printHelp(cmd)`; no command
or unknown command → error lines + `printHelp()`. Data flows
registries ([args](../args/index.md)) → templates (strings) → print-help
(selection) → `logger.raw` (stdout). Help is terminal-only output — it never
touches config, filesystem targets, or command handlers, and it is exempt
from leveled/JSON logging by design (see [print-help](print-help/index.md)).

## Key ideas & gotchas

- **Trust the generated parts, eyeball the static parts.** Flag/command lists
  are registry-derived (always current); the examples/config-sketch prose is
  hand-maintained (check it when flags/config shape change — e.g. the stale
  `incremental` key).
- **Help is printing, not logging.** `raw()` bypasses level + JSON on purpose.
  Routing help through `logger.info` would break `--quiet`/`--json`.
- **Total function.** Bad/unknown command names degrade to global help
  instead of throwing — required, since help prints from failure paths.
