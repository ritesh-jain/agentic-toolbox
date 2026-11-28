# Module: `src/core/config`

Configuration loading, validation, and auto-discovery. Consumes `@/types` and
`@/utils`; consumed by `cli` (and re-exported through `core/index.ts`).

## Purpose

Turn an optional config-file path (or the absence of one) into a validated
`LoadedConfig` with resolved targets, so the sync engine and commands have a single
trusted config object.

## Key files & exports

- `index.ts` — barrel over the three files below.
- `loader.ts` — `loadConfig(customConfigPath?)`:
  1. Sanitizes the path via `sanitizeConfigPath`.
  2. If the file exists, reads + `JSON.parse`s it (invalid JSON → `ConfigError`
     `CONFIG_INVALID_JSON`).
  3. If missing, falls back to `discoverConfig`.
  4. Validates via `validateConfig` (failure → `ConfigError`
     `CONFIG_VALIDATION_FAILED`).
  5. Resolves targets (`resolveTargets`, default `['agents']`).
  6. Defensively re-validates targets via `validateTargets` (unknown/non-string →
     `ConfigError` `CONFIG_UNKNOWN_TARGET`).
  7. Returns `{ ...config, resolvedTargets }`.
- `schema.ts` — dependency-free validator (no Zod): `validateConfig(config)` checks
  `targets`, `sync.incremental/backup/conflict`, `transform.preserveComments`, `paths.agents/
  skills`, and rejects unknown top-level fields, returning `ValidationResult`
  (`{ valid, errors: ValidationErrorDetail[] }`). Also `createDefaultConfig()` used
  by `init`.
- `discovery.ts` — `discoverConfig(projectRoot)` inspects the project root:
  `opencode.json` → `['opencode']`; `claude.json`/`.clauderc` → `['claude']`;
  otherwise `['agents']`. `getDiscoveredTargets` returns just the target list.

## Notable behaviors

- Default config when no file is found is `{ targets: ['agents'] }`, then
  auto-discovery may override the target list.
- Validation is hand-rolled and structural; unknown config fields are surfaced as
  errors (not silently ignored).
- Two-layer target safety: schema validation flags unknown targets, then a
  defensive `validateTargets` re-check guarantees a structured error before any
  filesystem work.

## Connections

- Imports `@/types` (config/target/error types) and `@/utils` (`sanitizeConfigPath`,
  path helpers, `ConfigError`).
- Consumed by **`cli/commands`** (`sync`, `validate`, `diff`, `doctor`) and
  indirectly by **`core/sync`** (which reads `LoadedConfig`).
- `schema.getTargetNames` comes from `core/sync/targets`, so `config` depends on the
  target definitions exported by `types/targets` via the sync barrel.