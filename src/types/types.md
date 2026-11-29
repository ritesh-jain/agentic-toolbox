# Module: `src/types`

The single source of truth for all domain types and constants. Every other layer
(`utils` → `core` → `cli`) imports from here via the `@/types` path alias. Nothing
in this module imports from `utils`, `core`, or `cli`.

## Purpose

Define the shared vocabulary of the toolkit: configuration shape, target platform
metadata, sync/transform contracts, CLI argument shapes, error codes, and shared
constants. Keeping these here (and re-exporting through `index.ts`) prevents the
"types drift" problem where two layers disagree about a field name.

## Key files & exports

- `index.ts` — barrel; re-exports every other file in this directory.
- `config.ts` — `Config`, `LoadedConfig` (adds `resolvedTargets`), `Target`
  (`'opencode' | 'claude' | 'agents'`), `SyncConfig`, `TransformConfig`,
  `PathsConfig`.
- `targets.ts` — `TargetDefinition` (alias `TargetConfig`) plus the canonical
  `TARGET_DEFINITIONS` record and helpers: `getTargetDefinition`,
  `getTargetNames`, `getAllTargetConfigs`, `getStripFields`, `isValidTarget`,
  `validateTarget`, `validateTargets`, and `TARGET_OPTIONS` (for prompts). This is
  where each target's directory and per-target `stripFields` live.
- `sync.ts` — `SyncOptions`, `SyncResult`, `SyncManifest`, `FileManifestEntry`;
  re-exports `TargetConfig`.
- `transform.ts` — `FrontmatterData`, `ParsedContent`, `TransformOptions`,
  `StripFields`, and the `TransformPipeline` interface (`parse`/`strip`/`reassemble`).
- `cli.ts` — `BaseCommandArgs` plus per-command arg types (`SyncArgs`, `InitArgs`,
  `ValidateArgs`, `DiffArgs`), the aggregate `CliArgs`, `FlagDefinition`,
  `FlagParseResult`, `FlagStrategy`, `SubcommandDefinition`, `CommandResult`.
- `errors.ts` — the canonical `ERROR_CODES` map, `ErrorCode` union, `ErrorContext`,
  `ValidationErrorDetail`.
- `constants.ts` — `FILE_EXTENSION = '.md'`.

## Notable behaviors

- `TARGET_DEFINITIONS` is the authority for platform behavior: `opencode` and
  `claude` set `transformAgents: true` and carry distinct `stripFields`; `agents`
  has empty `stripFields` and `transformAgents: false`.
- `validateTargets` trims and validates each entry, throwing on the first invalid
  target with the list of valid names.
- `ERROR_CODES` is the one place error strings are defined; the `utils/errors`
  layer only groups/re-exports them (no second copy).

## Connections

- **Downstream to every layer.** `utils`, `core`, and `cli` all import types from
  `@/types`. `utils/errors/codes.ts` and `core/sync/targets/target-configs.ts` are
  thin re-export shims over `types/errors.ts` and `types/targets.ts` respectively —
  the real data lives here.
- **`core/config`** produces `LoadedConfig` and validates against `Config`.
- **`core/sync`** consumes `SyncOptions`/`SyncResult`/`SyncManifest`.
- **`core/transform`** implements the `TransformPipeline` interface declared here.
- **`cli`** parses raw argv into `CliArgs` and returns `CommandResult`.
