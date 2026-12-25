# src/types — The shared data contract (leaf layer)

## What this is

`types` is the foundation every other layer stands on. It holds _only_ shapes:
the structure of the user's `agentic-toolbox.json`, the sync/transform/CLI
contracts, and the canonical error-code table. It contains almost no behavior —
a handful of pure helper functions in `targets.ts` (target validation) and
otherwise plain interfaces and constants.

It is deliberately a **leaf**: it imports nothing from `utils`, `core`, or
`cli`. That one-way rule is what keeps the whole dependency graph acyclic —
every other layer may depend on `types`, never the reverse. If a type needs to
reach across the codebase, it lives here so all sides can share it without
creating a cycle.

Two "single source of truth" ideas live here and are worth knowing before you
edit anything:

- **`ERROR_CODES`** (`errors.ts`) — every error code in the system is declared
  once, here. Error classes in `utils` and handlers in `cli` reference these
  strings instead of inventing their own.
- **`TARGET_DEFINITIONS`** (`targets.ts`) — the per-platform table (which
  directory each target writes to, which frontmatter fields it strips). Other
  modules derive their view of targets from this rather than re-declaring it.

## Contents

### `config.ts` — the user's config file, as a type

- `Config` mirrors `agentic-toolbox.json`: optional `version`, `targets`,
  the `agents`/`skills` selection lists, and the `sync` / `transform` /
  `paths` option groups. Everything is optional because the file is meant to
  be forgiving — an empty `{}` is a valid config that means "sync nothing."
- `Target` is the closed union `'opencode' | 'claude' | 'agents'`. It is
  **hand-maintained**: adding a platform means extending this union _and_
  adding a matching entry in `targets.ts` _and_ an OOP target class. The
  `Record<Target, …>` typing makes the compiler enforce that you don't forget.
- `SyncConfig` (`backup`, `conflict`) and `TransformConfig`
  (`preserveComments`) are the two behavioral knobs a user can turn.
- `PathsConfig` lets a project relocate the agent/skill source dirs and the
  manifest dir from their defaults.
- `LoadedConfig` is `Config` plus the resolved target list — the loader's
  output, distinct from the raw file because raw `targets` may be auto-discovered.

### `targets.ts` — platform definitions + validation helpers

- `TargetDefinition` describes one platform: its output directory name, the
  `stripFields` blacklist used by the _functional_ transform, and whether it
  transforms agents/skills.
- `TARGET_DEFINITIONS` is the table for all three platforms. Note the honest
  caveat (see Gotchas): the sync engine's OOP targets use a _whitelist_
  (`includeFields`) defined in `core/sync/targets/`, while this file's
  `stripFields` drives the functional pipeline used by `diff`. Two lists, one
  concept — known duplication.
- `getTargetDefinition`, `getTargetNames`, `getAllTargetConfigs`,
  `getStripFields`, `isValidTarget`, `validateTarget(s)` — small pure helpers
  so callers never hand-roll "is this a real target?" checks. Validation
  throws `Error` with a message listing the valid targets.

### `sync.ts` — what a sync run takes in and gives back

- `SyncOptions` is the input to one sync: the loaded config plus `dryRun`,
  `verbose`, and an optional per-run target override.
- `SyncResult` is the _per-target_ outcome. The important design point: a
  failed target is **captured** here (`success: false`, `error`) rather than
  thrown, so one bad target never aborts the others. `filesSynced` lists what
  was written (relative paths like `agents/foo.md`).
- `SyncManifest` / `FileManifestEntry` describe the on-disk manifest record:
  per file, a content `hash`, `size`, `mtime`, and owning `target`. This is
  what lets `doctor` later report drift without re-reading everything.

### `transform.ts` — the frontmatter-transform contracts

- `FrontmatterData` is intentionally an open map (`[key: string]: unknown`).
  Agent/skill frontmatter is a _superset_ across platforms, so the type must
  not reject new fields — per-target stripping handles the differences.
- `ParsedContent` is the parse result: the frontmatter map, the markdown
  `body`, and `hasFrontmatter` (so callers can distinguish "no frontmatter"
  from "empty frontmatter").
- `TransformPipeline` names the three stages (parse → strip → reassemble) as
  function contracts. `defaultTransformPipeline` in `core/transform` wires the
  real implementations to these signatures.
- `TransformOptions` bundles target + strip list + comment-preservation flag;
  `StripFields` is the per-target blacklist shape (`{ opencode, claude }`).

### `cli.ts` — CLI argument shapes, strictly separated

- The design intent is stated in the file header: types are _separated by
  execution context_ so a flag valid for `init` can't leak into `sync`.
- `BaseCommandArgs` holds the options every command accepts (config path,
  verbose/quiet/no-color/json). `SyncArgs`/`InitArgs`/`DiffArgs` extend it;
  `ValidateArgs` is just the base.
- `CliArgs` is the parser's total output. It deliberately has **no index
  signature** — an unrecognized flag is a compile-time absence, not a silent
  `args.whatever`. Adding a CLI flag means adding a field here first.
- `FlagDefinition` / `FlagParseResult` / `FlagStrategy` are the contracts
  behind the strategy-pattern argument parser in `cli/args`.
- `SubcommandDefinition` describes a command (name, optional alias like
  `check` for `doctor`, description, its flags, its handler returning a
  `CommandResult`).
- `CommandResult` is the uniform handler return: success + exit code + optional
  message/error. `run-cli` turns this into the process exit code.

### `errors.ts` — the canonical error vocabulary

- `ERROR_CODES` groups every code by area — config, sync, transform, parse,
  fs, cli, validation — as string literals `as const`. Because it's `as const`,
  `ErrorCode` is _derived_ as the union of the values; there is no second list
  to keep in sync.
- `ErrorContext` is the structured payload an error carries (code, message,
  optional details/path/target). `ValidationErrorDetail` is one field-level
  complaint (`field`, `message`, `value`) — schema validation returns a list
  of these so a config can report _all_ its problems at once, not just the first.

### `constants.ts` / `index.ts`

- `constants.ts` holds `FILE_EXTENSION = '.md'` — the one extension agents and
  skills use, referenced wherever the code filters markdown files.
- `index.ts` is the barrel re-exporting every module above, so consumers import
  from `@types` rather than reaching into individual files.

### Tests

There are **no dedicated unit tests in this folder** — by design. These are
almost pure shapes; their correctness is "does the compiler accept the wiring,"
exercised indirectly by the extensive tests in `core` and `cli`. The few real
behaviors (`validateTargets`, `getStripFields`) are covered from
`core/sync/targets/targets.test.ts` and `sync.test.ts`.

## How it fits together

Data flows _down_ from here: `cli` builds `CliArgs` → `core/config` loads a
`Config` (validating targets via `targets.ts` helpers, reporting problems as
`ValidationErrorDetail`s keyed by `ERROR_CODES`) → `core/sync` runs with
`SyncOptions` and reports `SyncResult`s → `core/transform` moves a
`ParsedContent` through a `TransformPipeline`. Errors everywhere are built from
`ErrorContext`/`ERROR_CODES` so messages and codes stay consistent from the
leaf to the CLI surface. Existing deep reference: [types.md](types.md).

## Key ideas & gotchas

- **Adding a target is a three-place change** (union in `config.ts`, entry in
  `targets.ts`, OOP class in `core/sync/targets/`) — but the
  `Record<Target, TargetDefinition>` type turns a miss into a compile error.
- **Two field-policy lists exist** (whitelist in OOP targets, blacklist here).
  They are meant to describe the same platform constraints; when they disagree,
  `sync` (whitelist) wins for writes and `diff` (blacklist) can mislead.
- **`FrontmatterData` is open on purpose.** Don't "tighten" it — superset
  frontmatter relies on unknown keys surviving until per-target stripping.
- **`version` is optional** for backward compatibility; the current supported
  version and migration hook live in `core/config/schema`, not here.
