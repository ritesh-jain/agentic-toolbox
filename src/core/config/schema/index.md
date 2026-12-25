# src/core/config/schema — Hand-rolled config validation & versioning

## What this is

This module is the toolkit's conscience for `agentic-toolbox.json`: it decides,
field by field, whether a parsed config object is _acceptable_, and it does so
without any validation library (the header calls it "Zod-like validation
without external dependency" — a deliberate zero-dependency choice). Its output
is not a yes/no but a **list of every problem found**, each with the field
name, a human message, and the offending value — so a user with three config
typos fixes all three in one edit instead of three round-trips.

Beyond validation it owns two versioning concerns: the **current schema
version** (`CURRENT_CONFIG_VERSION = 1`) with fail-closed handling of
too-new configs, and the **canonical default config** that `init` writes.

## Contents

### `schema.ts` — `validateConfig`, defaults, migration

- **`validateConfig(config)`** accumulates `ValidationErrorDetail[]` across
  every rule, then returns `{ valid, errors }`:
  - _Version_: if present it must be a positive integer; a version **newer**
    than `CURRENT_CONFIG_VERSION` is rejected with an "upgrade
    agentic-toolbox" message — the tool refuses to misinterpret a future
    format it doesn't understand (fail closed).
  - _Targets_: must be an array of known names (checked against
    `getTargetNames()` from the target registry), each unknown reported.
  - _Sync_: must be an object; `conflict` must be one of
    `overwrite|warn|backup`; `backup` must be boolean.
  - _Transform_: must be an object; `preserveComments` must be boolean.
  - _Paths_: `agents`/`skills`/`manifest` must be strings when present.
  - _Selection_: `agents`/`skills` must be arrays of strings.
  - _Unknown fields_: any top-level key outside the known set is an **error**.
    This strictness catches typos (`tagets:`) immediately — at the cost of
    rejecting configs written by a newer tool version (mitigated by the
    version check above, which fires first in spirit).

- **`createDefaultConfig()`** returns the template `init` persists: current
  version, `agents` target, empty selections, `backup: true` +
  `conflict: 'warn'`, `preserveComments: false`, and default paths
  (`agents`, `skills`, `.agentic-toolbox`). It is the single definition of
  "sane defaults" — change behavior here and `init` output changes with it.

- **`migrateConfig(config)`** is the forward hook: currently an identity
  function because the schema is at version 1 and needs no migrations. Its
  docstring prescribes the pattern — add version-keyed upgrade steps here as
  the shape evolves, returning a config at `CURRENT_CONFIG_VERSION`.

### Tests

`schema.test.ts` covers the valid default, each field rule (bad version,
too-new version, unknown target, bad conflict/backup/preserveComments, non-
string paths, non-string-array selections), unknown-field rejection, and
`createDefaultConfig`'s shape. It protects two contracts: valid configs never
false-positive, and every invalid shape is reported (collectively).

## How it fits together

`loadConfig` ([loader](../loader/index.md)) calls `validateConfig` immediately
after parsing and throws if `errors` is non-empty — so nothing downstream ever
sees an unvalidated config. `init` calls `createDefaultConfig` to write the
starting file. The version constant is the anchor for future evolution: when
the shape changes, bump `CURRENT_CONFIG_VERSION`, add a step in
`migrateConfig`, and this module remains the one place that knows the rules.

## Key ideas & gotchas

- **Collect, don't short-circuit.** Validation gathers _all_ errors. If you
  add a rule, push to `errors` and keep going — returning early would break
  the "fix everything at once" UX.
- **Unknown fields are errors, symmetrically with the version guard.** A
  newer tool's config fails here two ways (unknown keys and/or version too
  new). That's intentional fail-closed behavior; relax unknown-field checks
  only alongside a version bump + migration step.
- **Hand-rolled is a trade-off to respect.** No Zod means no schema-DSL magic
  to learn, but also no free composability — each new field needs its block
  here, its type in `@types/config`, and its default in `createDefaultConfig`.
