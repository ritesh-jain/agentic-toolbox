# src/core/config — Loading, validating, and discovering `agentic-toolbox.json`

## What this is

`core/config` is how the toolkit turns a JSON file (or its absence) into a
trusted configuration the rest of the system can act on without re-checking.
It owns the full lifecycle of config: **finding** it, **parsing** it safely,
**validating** every field, **resolving** the effective target list, and
**defining the defaults** a new project starts from. Every command begins
here, so this folder defines what "the config" means for a run.

The design stance is _permissive entry, strict interior_: a missing file
discovers sensible defaults, but once a file exists its shape is checked
thoroughly — collect every problem, reject unknown fields, refuse
too-new schema versions — before any filesystem work happens.

## Contents

### [`loader/`](loader/index.md) — the pipeline

**Purpose:** be the single front door from "config file (or its absence)" to a
trusted `LoadedConfig` every command can act on.
**Responsible for:** the load pipeline — sanitize the path → read or fall back
to discovery → parse JSON → validate → resolve targets → return. It is where
structured `ConfigError`s originate (bad JSON, validation failure, unknown
target), so "what happens when the user runs anything" starts here.

### [`schema/`](schema/index.md) — the rules + defaults + versioning

**Purpose:** decide, field by field, whether a parsed config is acceptable —
and own what "valid" and "default" mean for `agentic-toolbox.json`.
**Responsible for:** `validateConfig` (hand-rolled, collective error
reporting), `createDefaultConfig` (the `init` template and canonical
defaults), and the `CURRENT_CONFIG_VERSION` / `migrateConfig` versioning
pair. This is where a new config field must be taught — validation rule,
type, and default together.

### [`discovery/`](discovery/index.md) — zero-config bootstrap

**Purpose:** let a first run do the obvious thing when the user hasn't
written a config yet, instead of erroring.
**Responsible for:** guessing the target from root markers when no
`agentic-toolbox.json` exists (`opencode.json` → opencode,
`claude.json`/`.clauderc` → claude, else agents). It chooses the destination
only — never content — so a first run is safe even before any config exists.

### `index.ts`

Barrel re-exporting loader, schema, and discovery, so callers import
`loadConfig`, `validateConfig`, `createDefaultConfig` from `@core`. Deep
reference: [config.md](config.md).

## How it fits together

The flow inside a command run is linear: `loader` sanitizes the path
(`utils/fs`), reads the file or falls back to `discovery`, hands the object
to `schema` for validation, resolves targets (defaulting to `['agents']`),
defensively re-validates target names, and returns `LoadedConfig`. From there
`core/sync` consumes `resolvedTargets` + selections + sync options, and
`core/transform` consumes the transform options — neither re-validates
anything. `init` inverts the flow: `createDefaultConfig` → write file.

## Key ideas & gotchas

- **One trusted boundary.** Everything downstream assumes the config is valid
  because this folder guarantees it. Don't sprinkle config checks elsewhere;
  add rules here.
- **Missing ≠ broken.** Absence triggers discovery (and an empty selection
  syncs nothing). A silent no-op run usually means the _intended_ file wasn't
  at the sanitized path.
- **Strictness is intentional** (unknown fields and too-new versions are
  errors). Adding a config field touches type + schema + default together.
