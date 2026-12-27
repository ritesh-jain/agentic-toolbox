# src/utils — Infrastructure: filesystem, logging, errors

## What this is

`utils` is the toolkit's infrastructure layer: the low-level capabilities every
higher layer needs but which contain no product logic of their own. It answers
three questions — _how do I touch the disk safely?_ ([fs](fs/index.md)), _how
do I report progress and failures?_ ([logging](logging/index.md)), and _how do
I fail in a structured, consistent way?_ ([errors](errors/index.md)). If
`core` is "what the tool does," `utils` is "the ground it stands on."

The layering rule is strict: `utils` may import `types` (for shared shapes like
`ERROR_CODES`) and nothing above it. That keeps these primitives reusable from
anywhere and free of circular dependencies — `core/config` can sanitize a
path, `cli` can emit a structured error, and neither reaches _down_ into
another's internals.

## Contents

### [`fs/`](fs/index.md) — disk access, atomic writes, path safety

**Purpose:** be the single safe gateway to the disk, so no caller hand-rolls
file operations or path handling.
**Responsible for:** all direct `node:fs` use — plain operations with forgiving
semantics (auto-create parents, empty-list-on-missing), crash-safe atomic
writes (temp + rename), layout-aware path resolution (project root vs bundled
toolkit content), and the sanitization guards that keep every path inside the
project. Start here for anything involving files.

### [`logging/`](logging/index.md) — the `Logger` contract + console impl

**Purpose:** give the whole tool one consistent, configurable output channel.
**Responsible for:** the `Logger` interface (debug/info/warn/error/success/raw)
and its `ConsoleLogger` behind a shared singleton — level filtering, stderr
routing for warn/error, TTY-gated color, JSONL mode, and run-id correlation.
Configured once from CLI flags, then used everywhere above.

### [`errors/`](errors/index.md) — structured failure vocabulary

**Purpose:** make every failure typed, coded, and consistently rendered.
**Responsible for:** the `AgenticToolboxError` hierarchy and per-subsystem
subclasses, typed code-group constants derived from the canonical
`ERROR_CODES` in `@types`, and the pure `MESSAGES` builders. This is what
makes failures machine-readable across the whole tool.

### `index.ts`

The barrel: re-exports `fs`, `logging`, and `errors` so consumers import from
`@utils` (e.g. `import { logger, copyPath, ConfigError } from '@utils'`)
instead of deep paths. Deeper reference: [utils.md](utils.md).

## How it fits together

At runtime the flow is: `cli` configures `logging` from flags and catches
`errors` to set the exit code; `core/config` uses `fs` path sanitization
before reading `agentic-toolbox.json`; `core/sync` performs every backup,
copy, cleanup, and atomic write through `fs` while reporting progress through
`logging`. A typical failure travels the full stack back down: `fs`
sanitization throws a `ValidationError` (an `errors` type), `core` lets it
propagate (or captures it per-target), and `cli` prints it via `logging`'s
configured format.

## Key ideas & gotchas

- **`utils` is the only layer that should touch `node:fs` / `console`.**
  New I/O or output behavior belongs here so its guarantees (atomicity,
  sanitization, formatting) apply everywhere.
- **State is concentrated, not hidden**: the shared `logger` is mutable (set
  once from CLI flags), and `paths` caches the package version. Both are
  intentional — just don't assume they're immutable mid-run.
- **Forgiving reads, strict writes**: missing dirs read as empty, but
  out-of-root paths throw. Debugging "nothing happened" usually means a path
  resolved somewhere unexpected — check `paths` first.
