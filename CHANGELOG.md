# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Migration Notes (pre-1.0)

> Pre-1.0: no backward-compatibility guarantees. Key breaking changes:

- **Package rename** `agentic-toolkit` → `agentic-toolbox` (binary + `agentic-toolbox.json`).
- **ESM-only** — no `require()`; use `import`; Node ≥ 20.
- **Modular `src/`** (`types → utils → core → cli`) — internal; fix deep imports if you vendor source.
- **Config additions** (optional): `sync.backup`, `sync.conflict`, `transform.preserveComments`.

## [Unreleased]

## [0.10.0] - 2026-12-27

### Added

- **Six-domain flat layout** — `src/` reorganized into `types → utils → targets → { config, sync } → cli`; `@core` umbrella alias removed in favor of 1:1 aliases `@targets`, `@config`, `@sync`
- **Target encapsulation** — `src/targets/` is now a first-class tier owning target identity, directory, field whitelist, frontmatter transform, destination layout (`agentsDir`/`skillsDir`), and discovery markers (`discoveryMarkers`)
- **Single Document transform path** — `BaseTarget.transform` parses to a `yaml` Document, whitelist-filters via `doc.delete()`, optionally strips comments (`stripComments()`), and reassembles with the delimiter invariant; shared by `sync` and `diff` so preview always equals write
- **Working `preserveComments`** — `false` (default) surgically strips comment/blank-line metadata without canonicalizing scalar styles; `true` keeps comments and formatting intact (was silently ignored via `void preserveComments`)
- **Target registry from instances** — `INSTANCES satisfies Record<Target, BaseTarget>` makes omissions a compile error; derives `getTarget`, `getTargetConfig`, `getTargetNames`, `TARGET_CONFIGS`, `TARGET_OPTIONS`, `validateTarget(s)`, `isValidTarget`
- **Target-driven auto-discovery** — `discoveryConfig` loops `getTargetNames()` and checks each target's `discoveryMarkers` (`opencode.json`, `claude.json`, `.clauderc`)
- **Namespace import ban** — `local/no-namespace-imports` ESLint rule; all imports use explicit named bindings (`import { existsSync } from 'fs'`)
- **Coverage thresholds locked** — global thresholds raised to lines 90 / functions 92 / branches 83 / statements 90 (current baseline)

### Changed

- **`diff` → OOP transform** — `diff` command calls `getTarget(name).transform(content, { preserveComments })`, same as `sync`; preview ≡ write by construction
- **Pre-commit hook** — runs `lint` → `format` → `test:coverage` (dropped `check:cycles` and `format:check`)
- **Migration Notes** — layering is now `types → utils → targets → { config, sync } → cli`; `@core` alias removed

### Removed

- **`src/core/` and `@core` alias** — `config` and `sync` promoted to peer domains under `src/`
- **`src/core/transform/`** — functional transform pipeline (`pipeline`, `stripper`, `reassembler`, `transform-agent`), plain-map parser helpers (`parseFrontmatter`, `stringifyFrontmatter`), and `defaultTransformPipeline` deleted; Document utilities absorbed into `src/targets/base-target/frontmatter.ts`
- **`src/types/transform.ts`** — dual field-policy types (`StripFields`, `TransformOptions`, `TransformPipeline`) deleted; `Target` now derived from `TARGET_NAMES` const tuple
- **`src/targets/config/` shim** — non-barrel re-exports over `@types` deleted; `getTargetConfig` lives in `src/targets/index.ts`
- **Scripts** — `prepublishOnly`, `test:watch`, `bench`, `check:cycles` removed
- **DevDependency** — `tsc-alias` removed (unused; Vite resolves path aliases natively)

### Added

- **Config `version`**: optional `version` field (default `1`) with validation (rejects newer-than-supported) + a `migrateConfig` hook for future migrations.
- **Performance benchmarks**: `npm run bench` (`vitest bench`) over representative sync workloads.
- **Per-target sync manifest**: after each sync, a record is written to `<paths.manifest>/<target>.json` (default `.agentic-toolbox/`); `doctor` reports it.
- **Lint & format tooling**: ESLint (flat, typescript-eslint on the TS7.1 `tsgo` backend) + Prettier; `npm run lint` / `npm run format`; pre-commit + CI gates. Enforces no `any`, no import extensions, barrel-only imports.

### Changed

- **Security posture**: `npm audit` clean (0 vulnerabilities); `docs/dev/SECURITY.md` refreshed.
- **Sync internals rewired**: all fs access via `utils/fs/operations`, atomic agent writes, a shared `conflict` policy, and a selection/conflict-aware `merger` for non-transform agents + skills (behavior preserved).
- **Imports standardized**: barrel-only (`@types`/`@utils`/`@core`/`@cli`/`@agents`/`@skills`), extensionless; `moduleResolution: Bundler`.

## [0.8.0] - 2026-11-29

### Added

- **Conflict Policy**: `sync.conflict` enum (`overwrite` | `warn` (default) | `backup`) + `--conflict <mode>` flag + an `init` radio prompt; applied per agent/skill when the destination exists. `warn` preserves existing files (no destructive wipe) and skips them with a warning.
- **Selective Sync**: `agents`/`skills` config selections + interactive `init` prompts; sync only selected (empty = none)
- **Non-Interactive Init**: `init` now prompts only for missing _required_ info (targets); passing `--targets` / `--agents` / `--skills` / `--conflict` makes it fully non-interactive
- **OOP Target System**: abstract `BaseTarget` with `OpenCode` / `Claude` / `Agents` subclasses; per-target `includeFields` whitelist (unknown frontmatter fields dropped)
- **Per-Feature Layout**: `core/config`, `core/transform`, and `core/sync` decomposed into per-file folders with barrel `index.ts` re-exports
- **Per-File Coverage Gate**: per-file threshold floor (60%, to ratchet up) on top of the global 80%; type-only modules and barrel `index.ts` files excluded
- **End-to-End Tests**: `init` and `sync` e2e suites covering CLI-arg permutations (prompt shown vs. skipped) and on-disk config/file inspection
- **`doctor` `--check` alias**; **CODE-STANDARDS.md**, **SECURITY.md**, sync-engine & transform specs (co-located)
- **Vitest 5** (0 vulnerabilities); `overrides` for the TS7 peer; clean `npm install`

### Changed

- **Backup Location**: backups now live inside the target (`<dir>/.bak-<timestamp>`) and are preserved across cleanup

### Removed

- **Incremental Sync**: removed `--incremental` / `sync.incremental` (superseded by the conflict policy); the manifest module remains as unused scaffolding

## [0.7.0] - 2026-11-28

### Added

- **Vite Build Pipeline**: Replaced the `tsc` build with Vite 8 (Rolldown) producing segregated outputs — `dist/esm/*.js` (ESM) and `dist/cjs/*.cjs` (CommonJS) — with declarations via `unplugin-dts` (`dist/esm/*.d.mts`, `dist/cjs/*.d.cts`)
- **Inventory Barrels**: `agents/index.ts` and `skills/index.ts` (`as const satisfies` + `keyof typeof`) as the single source of truth for available agents/skills, consumed by the `init` selection flow
- **Husky Coverage Gate**: Pre-commit hook runs `npm run test:coverage`; CI runs a coverage gate step (thresholds in `vitest.config.ts`)

### Changed

- **Node Requirement**: `engines.node` `>=20`
- **Package Entry Points**: `main`→`dist/cjs/index.cjs`, `module`→`dist/esm/index.js`, `types`→`dist/esm/index.d.mts`, conditional `exports` (import/require)
- **Docs**: module docs co-located with source (`src/**`), trackers archived under `docs/trackers/`

## [0.6.0] - 2026-11-28

### Added

- **Test Infrastructure**: Added Vitest with 71 tests covering args parsing, config, transform, sync (unit + integration), logging, and a smoke test
- **Backup on Sync**: New `sync.backup` option creates a timestamped `.bak-<timestamp>` copy of the target directory before syncing
- **Comment Preservation**: New `transform.preserveComments` option retains comments when reassembling frontmatter
- **Conflict Warnings**: Sync now emits `WARN` messages when a project agent or skill overrides a toolkit template
- **Raw Logger Output**: Added `logger.raw()` for machine-readable output without level prefixes (used by help and version output)
- **Incremental Sync**: `--incremental` (or `sync.incremental`) skips the destructive wipe and only rewrites changed files, tracked via a manifest
- **Doctor Command**: `agentic-toolbox doctor` reports target-directory contents vs tool-managed files (read-only pre-flight)
- **JSON Output**: `--json` emits JSONL events (`ts`/`level`/`runId`/`message`) for tooling; includes a per-run correlation id

### Changed

- **Type Deduplication**: Consolidated shared types into single definitions — `ErrorCode`, `ValidationErrorDetail`, and `SyncManifest`
- **Real Dry-Run Preview**: `--dry-run` now performs an actual preview of changes (files that would be written) without applying them
- **Lazy Prompt Import**: `@inquirer/prompts` is now imported dynamically only when `init` needs interactive input, reducing startup cost
- **Package Entry Points**: Declared `main`, `module`, and `types` fields (plus `exports`) so the package resolves correctly for both ESM and type consumers
- **ESM-only Package**: Dropped the broken CommonJS `require` export condition (TypeScript 7 has no CJS-compatible `moduleResolution`); the package is ESM-only
- **Node Requirement**: `engines.node` bumped to `>=20`

### Fixed

- **Documentation**: Corrected inaccuracies across project docs

### Security

- **Path Traversal Sanitization**: Config and file paths are now validated to reject `..` segments and absolute paths, preventing writes outside the intended directory

## [0.5.3] - 2026-10-30

### Fixed

- **Toolkit Directory Resolution**: Corrected `getToolkitDir()` so the toolkit resolves its bundled `agents/` and `skills/` correctly when installed as a dependency (not only when run from source)

## [0.5.2] - 2026-10-30

### Added

- **Detailed Sync Logging**: Per-agent and per-skill sync output now includes the target platform, making multi-target syncs easier to follow

## [0.5.1] - 2026-10-29

### Added

- **Postbuild Hook for Asset Copying**: Added `postbuild` lifecycle script that automatically copies `agents/` and `skills/` directories to `dist/` after build
- **Assets in Dist for Distribution**: Agents and skills directories are now copied to `dist/` during build, ensuring they're available when the package is consumed as a dependency

### Changed

- **Build Pipeline**: Refactored build pipeline to use `postbuild` lifecycle hook (`postbuild` → `copy-assets`) for automatic asset copying
- **Package Contents**: Removed root-level `agents/` and `skills/` from published package; now only `dist/` (with `agents/` and `skills/` inside) is published
- **Build Pipeline**: Refactored build pipeline to use `postbuild` lifecycle hook (`postbuild` → `copy-assets`) for automatic asset copying

### Fixed

- **Toolkit Directory Resolution**: Fixed `getToolkitDir()` to correctly resolve to `dist/` when installed as a dependency (goes up 3 levels from `dist/utils/fs`)

## [0.5.0] - 2026-10-29

### Added

- **Command-Specific Argument Types**: Defined dedicated interfaces (`SyncArgs`, `InitArgs`, `ValidateArgs`, `DiffArgs`) extending `BaseCommandArgs`
- **Target Definitions Consolidation**: Consolidated target definitions, target options, and strip fields into `src/types/targets.ts` as the single source of truth

### Changed

- **Type Safety Hardening**: Removed catch-all index signature `[key: string]: unknown` from CLI argument interfaces
- **Directory Consolidation**: Merged `src/shared` into `src/types` and eliminated `src/shared` directory
- **One-Directional Import Hierarchy**: Strictly enforced `types` → `utils` → `core` → `cli` dependency structure
- **Feature Locality Architecture**: Removed monolithic constants in favor of domain-scoped constants
- **Version**: Bumped to 0.5.0 (minor) for CLI type safety and target consolidation milestone

### Removed

- **Color Flags**: Removed non-core `--color` and `--no-color` flags from CLI options

## [0.4.0] - 2026-10-25

### Added

- **Interactive Init Command**: `agentic-toolbox init` now prompts for target platforms via interactive checkbox
- **Force Flag for Init**: `init --force` overwrites existing config with interactive target selection
- **Targets Flag**: `init --targets opencode,claude` skips prompt and uses specified targets
- **Shared Targets Module**: New `src/shared/targets.ts` as single source of truth for target definitions
- **Structured Error Display**: `validate` command now shows field-level errors with received values

### Changed

- **Init Command**: Always prompts for targets unless `--targets` flag provided; `--force` enables overwrite with prompt
- **Config Validation**: Enhanced error messages show field, message, and received value
- **Sync Reliability**: Verified across all targets (opencode, claude, agents) with field transformation
- **Version**: Bumped to 0.4.0 (minor) for MVP consolidation milestone

### Fixed

- **Init Command**: Now properly handles existing config with --force flag
- **Validation Errors**: Now display field name, error message, and received value for clarity

## [0.3.0] - 2026-10-25

### Added

- **Modular CLI Architecture**: Subcommands (`sync`, `validate`, `diff`, `init`) with dedicated implementations
- **Config Schema Validation**: Zod-like validation for `agentic-toolbox.json` with unknown field detection
- **YAML Frontmatter Parser**: Replaced regex-based parsing with `yaml` package for robust frontmatter handling
- **Structured Error Classes**: `SyncError`, `ConfigError`, `TransformError`, `ParseError`, `FsError`, `CliError`, `ValidationError` with error codes
- **Colored Console Logger**: Leveled logging (debug/info/warn/error/success) with ANSI colors
- **TypeScript Path Aliases**: `@/`, `@types/`, `@core/`, `@utils/`, `@cli/` for clean imports
- **tsc-alias Integration**: Runtime path alias resolution for compiled output

### Changed

- **Complete Architecture Restructure**: `src/` reorganized into `core/`, `utils/`, `cli/`, `types/` with clear separation of concerns
- **Barrel Export Pattern**: All `index.ts` files are now pure re-exports (no implementation)
- **CLI Refactor**: Argument parsing supports kebab-case flags, subcommand-specific flags, and proper flag merging
- **Sync Engine**: Modularized into `engine`, `targets`, `merger`, `manifest` with incremental sync foundation
- **Transform Pipeline**: Separated `parser`, `stripper`, `reassembler` for testability
- **Config System**: Split into `loader`, `schema`, `discovery` with full validation
- **Dev Script**: `npm run dev` now builds and runs CLI for rapid iteration
- **Version**: Bumped to 0.3.0 (minor) for architecture milestone

### Fixed

- **Binary Execution**: Added shebang to `src/index.ts` for proper npm bin wrapper
- **Path Resolution**: Robust toolkit directory detection for both source and installed contexts

## [0.2.0] - 2026-10-25

### Added

- **Bootstrapping**: Package now depends on itself (`agentic-toolbox@0.1.8` as devDependency) — the toolkit uses its own published version for development
- **Self-Hosting**: Published npm package can be used to develop the toolkit itself, creating a recursive improvement loop via bootstrapping

### Changed

- **Package Rename**: `agentic-toolkit` → `agentic-toolbox` across entire codebase
  - Binary name: `agentic-toolkit` → `agentic-toolbox`
  - Config file: `agentic-toolkit.json` → `agentic-toolbox.json`
  - All documentation, source code, and references updated
- **Manual Release Flow**: Simplified from semantic-release to manual version bump + PR validation + merge + npm stage + manual promote
- **Version**: Bumped to 0.2.0 (minor) for bootstrapping milestone

### Fixed

- **Repository URLs**: Updated to `ritesh-jain/agentic-toolbox` consistently

## [0.1.8] - 2026-10-24

### Added

- **CI/CD Pipeline**: GitHub Actions workflows for validation and npm staging
  - `validate.yml`: Runs on PR — build, test, package.json validation
  - `publish.yml`: Runs on merge to main — stages to npm via OIDC
- **npm OIDC Trusted Publisher**: Configured for automated staging with provenance
- **Manual Release Flow**: Version bump via `npm version`, PR validation, merge, stage, manual promote

### Changed

- **Release Process**: Reverted from semantic-release to simple manual flow
- **Workflows**: Removed semantic-release automation; kept `validate.yml` and `publish.yml`

## [0.1.5] - 2026-10-18

### Added

- **npm Publishing**: Package published to npm registry as `agentic-toolbox`
- **GitHub Actions CI**: Automated validation on PR (build, test, package.json check)
- **npm Staging**: Automated `npm stage publish` on merge with OIDC provenance
- **Manual Promote**: `npm promote` for controlled public release

### Changed

- **Distribution**: npm-only (removed git submodule support)
- **Package Name**: `@riteshjain/agentic-toolkit` → `agentic-toolbox` (bare name)

## [0.1.0] - 2026-09-27

### Added

- **Modular TypeScript Architecture**: Split `start.js` into 7 modules (`index`, `cli`, `config`, `constants`, `transform`, `sync`, `types`) with strict TypeScript
- **Project-Level Merge**: Sync now merges `./agents/` and `./skills/` from consuming project, overriding package templates
- **CLI Flags**: `--config`, `--dry-run`, `--verbose`, `--help`
- **Auto-Discovery**: Falls back to `opencode.json` → `.opencode/`, `claude.json`/`.clauderc` → `.claude/`, default → `.agents/`
- **Agent Templates**: Complete cross-platform `agents/Agent.md.sample` with all Claude and OpenCode fields
- **Skill Templates**: Complete cross-platform `skills/SKILL.md.sample` with all fields
- **Creation Pipeline Skills**: `agent-creator`, `skill-creator`, `agentic-resource-gatherer` with references and examples
- **Build System**: `tsc` with declaration maps, source maps
- **npm Dependency**: Supports npm package consumption from GitHub (package name: `agentic-toolbox`)

### Changed

- **Sync Engine**: Rewritten in TypeScript with modular architecture
- **Field Stripping**: Moved to `constants.ts` with `STRIP_FIELDS` map
- **Config Loading**: Extracted to `config.ts` with auto-discovery
- **CLI**: Argument parsing, help, and orchestration in `cli.ts`
- **Package renamed**: `@riteshjain/agentic-toolkit` → `agentic-toolbox` (bare name)
- **Distribution**: npm-only (removed git submodule support)

### Removed

- **Reverse sync**: `--save` flag and `saveFromTarget()` functionality
- **Legacy entry point**: `start.js` removed (replaced by `src/index.ts` → `dist/index.js`)
- **Git submodule support**: Documentation and code paths removed

### Fixed

- **Project Merge Order**: Package agents/skills copied first, then project files override
- **Path Resolution**: Uses `process.cwd()` for parent, `import.meta.url` for toolkit dir

---

## Release Notes Template

### [X.Y.Z] - YYYY-MM-DD

#### Added

- Feature descriptions

#### Changed

- Changes to existing functionality

#### Deprecated

- Soon-to-removed features

#### Removed

- Removed features

#### Fixed

- Bug fixes

#### Security

- Vulnerability fixes
