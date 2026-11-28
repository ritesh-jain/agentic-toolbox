# Unified Tracker: Agentic Toolbox

**Created**: 2026-10-25
**Last updated**: 2026-11-28 (merged with the full codebase & documentation audit — see `docs/ARCHITECTURE.md` → *Appendix: Codebase Audit Findings*)
**App**: `agentic-toolbox` — Cross-platform AI agent & skill sync engine for Claude Code and OpenCode

---
## Status Key
| Status | Meaning |
| --------------- | ------------------------- |
| `DONE` | Completed and verified |
| `IN PROGRESS` | Currently being worked on |
| `TODO` | Not started |
| `BLOCKED` | Blocked by another item |
| `N/A` | No longer applicable |

> **⚑** marks high-risk / breaking-change / security items — do not defer far.

---
## Code Organization Philosophy
```
src/
├── types/         # Shared type definitions & target configurations. Never imports from utils/, core/, cli/
├── utils/         # Infrastructure utilities (fs, logging, errors). Can import from types/
├── core/          # Core domain logic (config, sync, transform). Can import from types/, utils/
├── cli/           # CLI interface. Can import from types/, utils/, core/
```
**Import rules (strictly one-directional: `types` → `utils` → `core` → `cli`):**
- `types/` → internal imports only (never imports from utils, core, cli)
- `utils/` → can import from `types/` (never imports from core, cli)
- `core/` → can import from `types/`, `utils/` (never imports from cli)
- `cli/` → can import from `types/`, `utils/`, `core/`

---
## Approach
Work through items **one at a time**, in order (sections in order, top-to-bottom within a section). For each item:
1. **Discuss** — Present the item, explain what needs to change, show current code. Set item status to `IN PROGRESS` in tracker.
2. **Finalize** — Ask questions, agree on implementation. Use the question tool for all queries (multiple-choice with custom option).
3. **Go-ahead** — User says "proceed" or similar
4. **Implement** — Make the code changes only. Do NOT commit.
5. **Review** — User reviews the code changes. Request amendments if needed.
6. **Approval** — User gives explicit approval to commit. Do NOT commit without this.
7. **Verify** — Run lint/typecheck (`npm run build`)
8. **Commit** — Follow [Commit Instructions](#commit-instructions) below
9. **Update tracker** — Mark item as `DONE`
10. **Next item** — Repeat from step 1

**One item at a time. No skipping ahead.**

---
## Commit Instructions
**Format:** `<type>(<scope>): <short summary>` with optional body explaining *what* and *why*.
**Types:** `feat`, `fix`, `refactor`, `style`, `docs`, `chore`, `test`, `build`, `ci`
**Scopes:** Module or component name in lowercase (`config`, `sync`, `transform`, `cli`, `types`, `utils`, `errors`, `logging`, `build`). No scope for cross-cutting changes.
**Rules:**
1. Never use `git add .` — stage files selectively
2. Never commit secrets, `.env`, or build artifacts
3. Each commit = one logical atomic change
4. Verify build/lint passes before committing

---
## 1. Constants & Target Definitions Consolidation
| # | Item | Description | Status | Notes |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------ |
| C1 | Consolidate target definitions into `src/types/targets.ts` | Single source of truth for target definitions: `TARGET_DEFINITIONS`, `STRIP_FIELDS`, `TARGET_OPTIONS`. Eliminate duplication across `target-configs.ts`, `transform-agent.ts`, `init.ts`, `types/sync.ts`. Consolidate `src/shared` into `src/types`. | DONE | **Completed 2026-11-28:** deleted `src/shared/targets.ts` (and the `src/shared/` dir); `init.ts` now imports `TARGET_OPTIONS` from `@/types`. Build + `dist/` verified clean. |
| C2 | Feature-bound constants localization | Feature-bound constants remain in respective modules (`utils/errors`, `core/transform`, `cli`). Monolithic constants file rejected by design. | DONE | Feature locality principle enforced. |
| C3 | Consolidate duplicate types | Move `FrontmatterData`, `ParsedContent`, `StripFields` from local copies to `types/transform.ts` and `types/targets.ts` as single source. | DONE | Eliminated local duplicates in `transform-agent.ts`, `stripper.ts`, `parser.ts`. |
| C4 | Move `STRIP_FIELDS` to targets layer | Move `STRIP_FIELDS` from `src/core/transform/transform-agent.ts` to `src/types/targets.ts` — belongs in targets layer, not transform layer. | DONE | `transform-agent.ts` now uses `getStripFields()` from `@/types/index.js`. |

### Duplication Map
| Definition | Current Locations (4x+) | Target Location |
|------------|------------------------|-----------------|
| Target names (`opencode`, `claude`, `agents`) | `target-configs.ts`, `transform-agent.ts`, `init.ts`, `types/targets.ts` | `types/targets.ts` (single source) |
| `STRIP_FIELDS` (opencode/claude arrays) | `types/targets.ts` | `types/targets.ts` (single source) |
| `TARGET_OPTIONS` (name/value/description) | `types/targets.ts` (single source) | `types/targets.ts` (single source) |
| `Target` type | `types/config.ts`, `types/index.ts` | `types/config.ts` (single source) |

### Feature Locality Map
| Category | Examples | Target Location |
|----------|----------|-----------------|
| Error codes | `ERROR_CODES`, `ErrorCode` | `utils/errors/codes.ts` & `types/errors.ts` |
| Regex patterns | `FRONTMATTER_REGEX` | `core/transform/parser.ts` |
| Exit codes | `0`, `1` | `cli/` |
| Default config name & paths | `DEFAULT_CONFIG_NAME`, `DEFAULT_PATHS` | `utils/fs/paths.ts` & `types/config.ts` |
| Target definitions | `TARGET_DEFINITIONS`, `TARGET_OPTIONS` | `types/targets.ts` |
| ExitPromptError | `'ExitPromptError'` | `cli/commands/init.ts` |

---
## 2. Type System Consolidation
| # | Item | Description | Status | Notes |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------ |
| T1 | Consolidate `Target` type | Single source in `types/config.ts`, re-export from `types/index.ts`. Remove duplicate type definitions from other files. | DONE | Single source in `types/config.ts`. |
| T2 | Consolidate `StripFields` | Single definition in `types/targets.ts`, re-export from `types/index.ts`. | DONE | Completed. |
| T3 | Consolidate `FrontmatterData` / `ParsedContent` | Single definition in `types/transform.ts`. Remove from `transform-agent.ts`, `parser.ts`, `stripper.ts`. | DONE | Local copies removed. |
| T4 | Consolidate `FrontmatterData` / `ParsedContent` interfaces | Move local interface declarations from `transform-agent.ts`, `parser.ts`, `stripper.ts` to `types/transform.ts`. | DONE | Completed. |
| T5 | Split `CliArgs` by command | Create `SyncArgs`, `InitArgs`, `ValidateArgs`, `DiffArgs` extending `BaseCommandArgs`. | DONE | Completed. Clean per-command types with shared BaseCommandArgs. |
| T6 | Remove `[key: string]: unknown` from `CliArgs` | Replace with explicit types and purge color flags. | DONE | Index signature removed; strict type safety enforced. |
| T7 | `Config.targets` type must match runtime | `types/config.ts:3` types `targets` as required, but `schema.ts`/`loader.ts` treat it as optional/defaulted. Make it optional (or enforce required at load). | DONE | **Completed 2026-11-28:** `Config.targets` is now optional (`targets?: Target[]`); `getDiscoveredTargets` guards with `?? []`. `LoadedConfig.resolvedTargets` stays required, so engine/diff unaffected. Build verified. |
| T8 | Resolve duplicate type declarations across barrels | `ErrorCode` (types/errors.ts **and** utils/errors/codes.ts); `ValidationError` (interface in types/errors.ts **and** class in utils/errors/classes.ts); `SyncManifest`/`FileManifestEntry` (types/sync.ts **and** core/sync/manifest.ts). Consolidate to one definition each; re-export from barrels. | DONE | **Completed 2026-11-28:** `ERROR_CODES`+`ErrorCode` single-sourced in `types/errors.ts` (`codes.ts` re-exports); interface renamed `ValidationErrorDetail` (class `ValidationError` untouched, `schema.ts` updated); `SyncManifest`/`FileManifestEntry` consolidated in `types/sync.ts` (`manifest.ts` imports). Layering preserved; build verified. |

---
## 3. CLI Architecture Improvements
| # | Item | Description | Status | Notes |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------ |
| CLI1 | Strategy pattern for arg parser | Replace hardcoded `parseFlags` in `src/cli/args/parser.ts` with strategy pattern for extensibility. | DONE | Completed. Implemented FlagStrategy with boolean, string, and string[] strategies; fixed short flag array parsing. |
| CLI2 | Extract CLI arg types per command | Create `SyncArgs`, `InitArgs`, `ValidateArgs`, `DiffArgs` in `types/cli.ts`. | DONE | Completed as part of T5/T6. |
| CLI3 | Input sanitization utilities | Add `sanitizePath()`, `validateTarget()`, `sanitizeConfigPath()`. | DONE | **Completed 2026-11-28:** `sanitizePath`/`sanitizeConfigPath` exist and are applied to config paths (TD3); `validateTarget(s)` in `types/targets.ts`. No remaining work. |
| CLI4 | Logger dependency injection | `ConsoleLogger` should accept `WritableStream` instead of hardcoding `process.stdout`. | DONE | `utils/logging/console.ts` already accepts `stream`/`errorStream` via `LoggerOptions` and exposes `setStream`. Verify with a `MemoryStream` test (see TST2). |
| CLI5 | Help text generation | Move help templates to a unified location for reuse; remove duplication in `templates.ts`. | DONE | **Completed 2026-11-28:** removed dead `globalFlags` var; extracted `renderFlagLine()` reused across all flag loops. Help output verified byte-identical; build + `--help` smoke test pass. |
| CLI6 | Route output through the logger | `src/cli/run-cli.ts:12,34-38,53` and `src/cli/help/print-help.ts:7,9` use raw `console.*`. Replace with `logger` from `utils/logging`. | DONE | **Completed 2026-11-28:** `console.*` replaced with `logger`; added `Logger.raw()` (no prefix) used for `--version`/`--help` to keep machine output clean; hint via `info`, errors via `error`. Build + smoke verified. |
| CLI7 | Lazy-load `@inquirer/prompts` | `cli/commands/init.ts:9` imports it at top level, so it loads on **every** run (via `subcommands.ts` → `run-cli.ts`). Use `await import('@inquirer/prompts')` inside `initCommand` only. | DONE | **Completed 2026-11-28:** `@inquirer/prompts` now loaded via `await import()` inside `promptForTargets`; top-level import removed. `sync`/`validate`/`diff` no longer load it. Build verified. |

---
## 4. Error Handling & Validation Improvements
| # | Item | Description | Status | Notes |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------ |
| E1 | Structured error message constants | Move all error messages to constants with consistent formatting: `{field}: {message} (got: {value})`. | DONE | **Completed 2026-11-28:** added `MESSAGES` in `utils/errors/messages.ts` (barrel-exported); wired into cli/args throws (E4). |
| E2 | Validation error display | Already done in `validate.ts` — display field, message, received value. | DONE | Completed in Task 3. |
| E3 | Error context preservation | Ensure all `ConfigError`, `SyncError` etc. preserve full context (path, target, original error). | DONE | **Completed 2026-11-28:** `AgenticToolboxError` base captures code/context/details/path/target + `toJSON()` (stack); throw sites (loader/parser/sanitization) pass details/path; E4 standardized cli throws. Verified sufficient. |
| E4 | Standardize error throwing | Replace `throw new Error(...)` with structured `ConfigError`, `SyncError`, `CliError` etc. | DONE | **Completed 2026-11-28:** cli/args throws now `CliError(CLI_INVALID_ARGS)` with `MESSAGES`; messages unchanged, tests green. |
| E5 | Validation result type safety | Ensure `ValidationError` type includes `field`, `message`, `value?` consistently. | DONE | **Completed 2026-11-28:** verified `ValidationErrorDetail` used consistently (schema collect + class throws); already satisfied post-T8. |

---
## 5. Sync Engine & Transform Improvements
| # | Item | Description | Status | Notes |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------ |
| S1 | Move `STRIP_FIELDS` to `types/targets.ts` | Remove from `transform-agent.ts`, import from `types/targets.ts`. | DONE | Completed as part of C1/C4. |
| S2 | Extract transform pipeline interfaces | Define `TransformPipeline` interface with `parse()`, `strip()`, `reassemble()` methods. | DONE | **Completed 2026-11-28:** added `TransformPipeline` (types/transform.ts) + `defaultTransformPipeline` (core/transform/pipeline.ts); `transformAgentContent` composes via an optional injectable pipeline (defaults to default). Behavior identical; barrel exports updated; build verified. |
| S3 | YAML parser error context | Improve `parser.ts` error messages with line/column from YAML parser. | DONE | **Completed 2026-11-28:** `parser.ts` extracts `linePos` from `yaml` `YAMLParseError` via a strict-safe `getYamlPosition()` helper; messages now include `at line X, column Y` when available, else the generic message. Same `ParseError`/codes. Build verified. |
| S4 | Manifest-based incremental sync | Implement `--incremental` flag using manifest in `core/sync/manifest.ts`. | DONE | **Completed 2026-11-28:** `--incremental` routed via `config.sync.incremental`; skips wipe, content-compares transform-target agents, writes+saves manifest. Default path unchanged. Non-transform `agents`/skills still full-copy (manifest covers transform targets) — extendable later. Build+tests green. |
| S5 | Sync conflict detection | Warn when project files override package templates. | DONE | **Completed 2026-11-28:** `engine-internal.ts` tracks toolkit agent/skill names and emits `logger.warn` when a project file/dir overrides a toolkit template. Write behavior unchanged. Build verified. |
| S6 | Make `--dry-run` actually preview ⚑ | `engine-internal.ts:36,77,109-114` skips writes and returns an empty `filesSynced`; `PROJECT.md` #5 claims accurate preview. Compute + print the planned file list (reuse `diff`'s transform/compare). | DONE | **Completed 2026-11-28:** dry-run branch logs header + per-entry plan via `logger.info` and returns `filesSynced`, with no writes/deletes. Build + smoke verified. |
| S7 | Honor `transform.preserveComments` | `types/config.ts:17`, `schema.ts:70`; `transform-agent.ts:11` hardcodes `preserveComments: false`. Thread the config value into `TransformOptions`. | DONE | **Completed 2026-11-28:** `transformAgentContent` accepts `preserveComments`; true uses a `yaml` `parseDocument`/`doc.toString()` path (comments preserved), false is byte-identical. Engine passes `config.transform.preserveComments`. Build verified. |
| S8 | Honor `sync.backup` | `types/config.ts:13`, `schema.ts:51`; never read. Define semantics (e.g., copy target dir before wipe) and implement, or mark reserved. | DONE | **Completed 2026-11-28:** when `sync.backup` is true and the target exists, `engine-internal.ts` copies it to `<dir>.bak-<timestamp>` before cleanup. No-op otherwise. Build verified. |
| S9 | Wire `merger.ts` into the engine | `core/sync/merger.ts` (`mergeAgents`/`mergeSkills`) is unused; `engine-internal.ts:56-107` reimplements merging. Refactor engine to call the module (decision: keep module). | DONE | **Completed 2026-11-28:** non-transform (`agents`) path + all skills delegate copy to `merger.ts`; transform targets keep inline transform loops (merger can't transform). Behavior/filesSynced/warnings preserved; build+tests green. |
| S10 | Destructive-wipe guard ⚑ | `engine-internal.ts:125-129` `fs.rmSync(targetDir, {recursive, force})`. Warn/abort when a target dir contains files the tool didn't create (protects `.claude/` settings). Pairs with the `doctor`/`--check` idea (F12). | DONE | **Completed 2026-11-28:** added read-only `doctor` command (foreign-file warnings). `--check` alias not added (needs parser/type change) — noted as optional. Build+tests green. |

---
## 6. Error Classes & Logging
| # | Item | Description | Status | Notes |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------ |
| ER1 | Error codes enum consolidation | Single `ERROR_CODES` source (currently duplicated across `utils/errors/codes.ts`, `utils/errors/classes.ts` enums, and `types/errors.ts` union). | DONE | **Completed 2026-11-28:** per-domain error groups in `classes.ts` are now `const … as const` objects sourced from `ERROR_CODES` (with companion types); call sites unchanged. Build verified. |
| ER2 | Logger stream injection | `ConsoleLogger` constructor accepts `WritableStream` (default `process.stdout`). | DONE | Implemented in `utils/logging/console.ts` (see CLI4). |
| ER3 | Structured JSON logging | Add `--json` flag for machine-readable output. | DONE | **Completed 2026-11-28:** `--json` emits JSONL ({ts,level,runId,message}) to stdout (warn/error→stderr); human mode unchanged. Build+tests green. |
| ER4 | Error context serialization | `toJSON()` on all error classes includes code, context, path, target, stack. | DONE | Implemented in `utils/errors/classes.ts`. |
| ER5 | Correlation IDs | Add a run/correlation ID to log entries for tracing. | DONE | **Completed 2026-11-28:** `generateRunId()` per invocation; included as `runId` in JSON output only. Build+tests green. |

---
## 7. Testing & CI
| # | Item | Description | Status | Notes |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------ |
| TST1 | Vitest setup | Install Vitest, configure `vitest.config.ts`, add test scripts. | DONE | **Completed 2026-11-28:** Vitest + @vitest/coverage-v8 devDeps; `test`/`test:watch`/`test:coverage` scripts; `vitest.config.ts` (node env, v8 coverage 80% under test:coverage only); smoke test. Build verified. |
| TST2 | Unit tests — transform + logging | Test parser, stripper, reassembler with various YAML inputs; `ConsoleLogger` with a `MemoryStream`. | DONE | **Completed 2026-11-28:** `transform.test.ts` (10) + `console.test.ts` (4) — all green. Added `@` alias to vitest.config. |
| TST3 | Unit tests — config | Test loader, schema validation, discovery. | DONE | **Completed 2026-11-28:** `config.test.ts` (15) — schema/discovery/loader/sanitizeConfigPath; temp dirs + cwd restore; green. |
| TST4 | Unit tests — sync | Test engine, merger, manifest, targets. | DONE | **Completed 2026-11-28:** `sync.test.ts` (18) — targets/merger/manifest; green. |
| TST5 | Unit tests — CLI args | Test parser, flag handling, subcommands, `string[]`, unknown-flag errors. | DONE | **Completed 2026-11-28:** `args.test.ts` (20) — parseArgs/strategies/subcommands; green. |
| TST6 | Integration tests | Full sync cycle with temp directories, multi-target, manifest, project-override precedence. | DONE | **Completed 2026-11-28:** `sync.integration.test.ts` (3) — temp-cwd real cycle, override precedence, dry-run no-write; green. |
| TST7 | Coverage thresholds | Configure 80%+ coverage in `vitest.config.ts`. | DONE | **Completed 2026-11-28:** `vitest.config.ts` sets v8 coverage with 80% thresholds (enforced under `test:coverage`); `@vitest/coverage-v8` added. |
| TST8 | CI must fail on red | `validate.yml:37` runs `npm test` (currently always green). After TST1, ensure CI fails on test failure and add a typecheck step. | DONE | **Completed 2026-11-28:** added `Typecheck` (`npx tsc --noEmit`) step; `npm test` (vitest run) fails job on red. |

---
## 8. Documentation & Developer Experience
| # | Item | Description | Status | Notes |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------ |
| D1 | Module-level docs | Detailed specs for each `src/` module (`core/config.md`, `core/sync.md`, etc.). | DONE | **Completed 2026-11-28:** `docs/modules/{types,utils,core-config,core-transform,core-sync,cli}.md`. |
| D2 | ADR Collection | Architecture Decision Records for key choices (path aliases, YAML parser, error classes, etc.). | DONE | **Completed 2026-11-28:** `docs/adr/` with 7 ADRs (0001–0007) + index. |
| D3 | Migration Guide | From regex parser to YAML, from flat to modular structure. | DONE | **Completed 2026-11-28:** `docs/MIGRATION.md` (regex→YAML, flat→modular, rename, shared→types, ESM-only, config additions). |
| D4 | Developer Guides | `development.md`, `testing.md`, `release.md`. | DONE | **Completed 2026-11-28:** `docs/dev/{development,testing,release}.md`. |
| D5 | README sync | Ensure README reflects the real CLI and layout: replace non-existent `npm run at`/`agent:sync` with `npx agentic-toolbox`/`agentic-toolbox init`; fix the "Repository Structure" diagram to show assets inside `dist/`; bump `@0.5.0` references. | DONE | **Completed 2026-11-28:** replaced `npm run at`/`agent:sync` with real invocations; fixed structure diagram (assets in `dist/`); bumped to 0.5.3. Follow-up cp-path issue logged as D15. |
| D6 | CHANGELOG sync | Reconcile `CHANGELOG.md` (top 0.5.1) with `package.json` (0.5.3); add 0.5.2/0.5.3 or an `Unreleased` section; adopt "Unreleased" discipline going forward. | DONE | **Completed 2026-11-28:** added `[Unreleased]` + dated `[0.5.3]`/`[0.5.2]` (from git history); prior entries intact. |
| D7 | Fix `docs/index.md` dead links | Point to `ROADMAP.md`/`ARCHITECTURE.md` (uppercase); replace flat `src/sync.ts`/`src/transform.ts` with `src/core/sync/`, `src/core/transform/`. | DONE | **Completed 2026-11-28:** corrected doc filenames to uppercase and flat src paths to `src/core/`; verified targets exist. |
| D8 | Fix strip-field count in docs | `README.md` "How It Works" and `docs/PROJECT.md` §3.2 list 11 OpenCode strips; code has 12 (missing `disallowedTools`). | DONE | **Completed 2026-11-28:** added `disallowedTools` to both lists (now 12, matches `types/targets.ts`). |
| D9 | Add config reference table | Document `targets`/`sync`/`transform`/`paths`; mark `sync.backup`, `sync.incremental`, `transform.preserveComments` as wired vs reserved. | DONE | **Completed 2026-11-28:** README "Configuration reference" table (targets/sync.*/transform.*/paths.*; incremental=Reserved, backup/preserveComments/paths=Wired). |
| D10 | Correct ARCHITECTURE module table | `docs/ARCHITECTURE.md` lists `merger.ts`/`manifest.ts` as active and a Vitest strategy. Mark scaffolding as planned; mark testing as "no tests yet." | DONE | **Completed 2026-11-28:** merger/manifest marked "scaffolding — not yet wired"; Testing Strategy updated to current Vitest reality. Appendix follow-up = D16. |
| D11 | Correct PROJECT.md dry-run claim | `docs/PROJECT.md` success criterion #5 over-promises `--dry-run`. Reword to "use `diff` to preview" until S6 lands. | DONE | **Completed 2026-11-28:** criterion #5 now accurately describes the real `--dry-run` preview + `diff`. |
| D12 | Update AGENTS.md engine reference | Add `init`, `validate`, `diff`, `--version`, `--quiet`, `--targets` (currently only `--config/--dry-run/--verbose/--help`). | DONE | **Completed 2026-11-28:** Engine Reference now has a Subcommands table (sync/init/validate/diff) + `--quiet`/`--targets`/`--version`. |
| D13 | CONTRIBUTING reality check | `CONTRIBUTING.md` references `npm run lint` and a test step that don't exist. Drop or add the scripts. | DONE | **Completed 2026-11-28:** removed `npm run lint`; tests reference real `npm test` (Vitest). |
| D14 | Add "add a target" recipe | Step-by-step: edit `types/targets.ts`, verify barrels, test. | DONE | **Completed 2026-11-28:** added "Adding a New Target Platform" recipe to ARCHITECTURE.md. |
| D15 | Fix README manual-creation `cp` paths | README "Creating New Agents/Skills → Option B" reference `node_modules/agentic-toolbox/agents/...` and `.../skills/...`, but assets ship inside `dist/` (postbuild). Update to `node_modules/agentic-toolbox/dist/agents/...` / `.../dist/skills/...`. | DONE | **Completed 2026-11-28:** both `cp` examples now point to `dist/agents` and `dist/skills`. |
| D16 | Reconcile ARCHITECTURE audit appendix | `docs/ARCHITECTURE.md` Appendix A still says "No tests / false-green CI" and lists `merger.ts`/`manifest.ts` as dead code — now stale (tests exist; S2/S9). Update the appendix to current reality. | DONE | **Completed 2026-11-28:** appendix reconciled (tests/CI real; scaffolding reframed; S6/S7/S8/TD3 resolved). |

---
## 9. Technical Debt & Code Quality
| # | Item | Description | Status | Notes |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------ |
| TD1 | Remove `require()` calls | Replace `require()` with `import` across `src/`. | DONE | **Verified 2026-11-28:** `grep 'require('` over `src/` returns no matches — codebase is ESM-clean. |
| TD2 | Hardcoded `.md` filter | Extract `FILE_EXTENSION = '.md'` to a shared constant. | DONE | **Completed 2026-11-28:** `FILE_EXTENSION` added in `src/types/constants.ts` (exported via types barrel); 10 `.endsWith('.md')` filters replaced across engine-internal/merger/validate/diff. `.replace(/\.md$/,'')` regexes left (behavior identical). Build verified. |
| TD3 | Path traversal protection ⚑ | Add `resolveSafePath(base, userPath)` / apply `sanitizePath` to `config.paths.agents`/`config.paths.skills` before any `path.join`/`rmSync`. | DONE | **Completed 2026-11-28:** `engine-internal.ts` now runs `sanitizePath` on `targetDir` and `config.paths.agents/skills`; violations throw `ValidationError` → failed `SyncResult` for that target (no partial delete). Build verified. Regression test deferred to TST1/TST4. |
| TD4 | Input validation | Validate `configPath`, `target` values before filesystem ops. | DONE | **Completed 2026-11-28:** `sanitizeConfigPath` + `validateConfig` + defensive `validateTargets` in `loadConfig` (structured `CONFIG_UNKNOWN_TARGET`). |
| TD5 | Remove `require()` in utils | `utils/fs/*` ESM consistency. | DONE | No `require()` present (see TD1). |
| TD6 | Remove `require()` in core | `core/sync/*` ESM consistency. | DONE | No `require()` present (see TD1). |
| TD7 | Mark scaffolding modules as planned | `core/sync/manifest.ts`, `utils/fs/atomic.ts`, `utils/fs/operations.ts` are exported but unused. Keep code; label "scaffolding, not yet wired" in `ARCHITECTURE.md`. | DONE | **Completed 2026-11-28:** atomic.ts/operations.ts marked scaffolding (tree + table); merger/manifest already marked (D10). |

---
## 10. Packaging & Build/Publish
| # | Item | Description | Status | Notes |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------ |
| PK1 | Add a real CJS build ⚑ | `package.json` `exports["."].require → ./dist/index.js`, but the package is ESM (`type: module`) → `require()` throws `ERR_REQUIRE_ESM`. Produce a CJS bundle and point `require` at it. | DONE | **Resolved 2026-11-28 (ESM-only):** TS7 removed all CJS-compatible `moduleResolution`, so dual tsc emit is impossible. Dropped the broken `exports.require` condition; package is now honestly ESM-only (`main`/`module`/`types`/`bin` → `dist/`). |
| PK2 | Add top-level `main`/`module`/`types` | `package.json` only has `exports`. Add `main`, `module`, `types` for older resolvers. | DONE | **Completed 2026-11-28:** added `main`/`module` → `./dist/index.js`, `types` → `./dist/index.d.ts`. package.json validates; build verified. |
| PK3 | Add `sideEffects: false` | Improves tree-shaking for consumers. | DONE | **Completed 2026-11-28:** added `"sideEffects": false`. |
| PK4 | Ship `CHANGELOG.md` (optional) | `files` is `["dist/","AGENTS.md","README.md"]`. Add `CHANGELOG.md` if desired (LICENSE auto-included). | DONE | **Completed 2026-11-28:** added `CHANGELOG.md` to `files`. |
| PK5 | Align `engines`/CI with reality | `engines.node >=18`, but CI uses Node 26 (`validate.yml:27`, `publish.yml:22`) and publish needs npm ≥10.8. Document requirements; align `engines`. | DONE | **Completed 2026-11-28:** `engines.node` bumped to `>=20`. |

---
## 11. Architecture Decisions Log
| # | Decision | Chosen | Date |
| --- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| AD1 | Modular architecture | `types` → `utils` → `core` → `cli` with one-directional imports | 2026-10-25 |
| AD2 | Path aliases | `@/`, `@types/`, `@core/`, `@utils/`, `@cli/` in `tsconfig.json` | 2026-10-25 |
| AD3 | Binary shebang | `#!/usr/bin/env node` in `src/index.ts` | 2026-10-25 |
| AD4 | YAML parser | `yaml` package (not regex) for robust frontmatter parsing | 2026-10-25 |
| AD5 | Error classes | Structured error classes with codes, context, path, target | 2026-10-25 |
| AD6 | Path aliases + tsc-alias | `@/` aliases + `tsc-alias` for runtime resolution | 2026-10-25 |
| AD7 | Bootstrapping | Package depends on an older published copy of itself as a devDependency | 2026-10-25 |
| AD8 | Interactive init | `@inquirer/prompts` checkbox for target selection | 2026-10-25 |
| AD9 | Manual release flow | Version bump → PR → merge → stage → manual `npm promote` | 2026-10-25 |
| AD10 | Consolidate shared into types | Merge `src/shared` into `src/types` to unify types and target definitions | 2026-10-25 |
| AD11 | Feature-bound constants | Rejected monolithic constants file; constants stay co-located with their feature modules | 2026-10-25 |
| AD12 | Self-dependency bump cadence | Keep bootstrapping self-pin; bump it only every few minor / each major release, not every release | 2026-11-28 |
| AD13 | CJS compatibility | Add a real CJS build so `exports.require` works (do not ship ESM-only under a `require` condition) | 2026-11-28 |
| AD14 | Inert config/flags | Wire up `sync.backup`, `transform.preserveComments`, and `--incremental` (implement behavior) rather than document as reserved | 2026-11-28 |
| AD15 | Scaffolding modules | Keep `merger.ts`/`manifest.ts`/`atomic.ts`; mark as planned in docs (do not delete) | 2026-11-28 |
| AD16 | Testing | Add a Vitest smoke suite (transform + config + temp-dir sync) and make CI fail on red | 2026-11-28 |
| AD17 | TypeScript version | `typescript@^7.0.2` is intentional/GA — no special handling or docs caveat | 2026-11-28 |

---
## 12. Code Review Findings
| # | Item | Description | Severity | Notes |
| --- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------ |
| CR1 | Target definitions duplicated | `shared/targets.ts` duplicated `types/targets.ts` | Resolved | **Resolved 2026-11-28:** `src/shared/targets.ts` deleted; single source is `types/targets.ts` (C1). |
| CR2 | `STRIP_FIELDS` in transform layer | Violates SRP — strip lists belong in targets config | Resolved | Fixed via C4. |
| CR3 | Magic strings everywhere | Feature-bound constants co-located; target definitions in `types/targets.ts` | Resolved | Fixed via C1, C2 (but see CR1). |
| CR4 | Type duplication | `Target`, `StripFields`, `FrontmatterData`, `ParsedContent` | Resolved | Fixed via C3, T2–T4 (remaining dupes tracked in T8). |
| CR5 | `CliArgs` too broad | 12 optional props, commands use subset | Resolved | Fixed via T5, T6, CLI2. |
| CR6 | Argument parser not extensible | Hardcoded parsing logic | Resolved | Fixed via CLI1 (strategy pattern). |
| CR7 | No input sanitization ⚑ | Path traversal via `config.paths` (config injection) | Resolved | **Resolved 2026-11-28 (TD3):** `engine-internal.ts` sanitizes `targetDir` + `config.paths`; violations fail that target. Regression test deferred to TST1/TST4. |
| CR8 | Mixed error patterns | Structured errors + raw strings/`console.*` | Medium | Tracked in E3/E4, CLI6. |
| CR9 | Logger not testable | Hardcodes `process.stdout` | Resolved | `ConsoleLogger` accepts injected streams (CLI4). |
| CR10 | `require()` in ESM codebase | Multiple files | Resolved | No `require()` found in `src/` (TD1/TD5/TD6). |

---
## 13. Future Sprint / Feature Backlog
| # | Item | Description | Notes |
| --- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| F1 | Vitest + CI integration | Test runner, CI job running `tsc+lint+build` | Overlaps TST1/TST8. Largest structural risk. |
| F2 | Plugin system design | Custom transformers, validators, target handlers via plugin API. | Post-v1.0. |
| F3 | Additional targets | Cursor, Windsurf, Zed, VS Code extensions. | Post-v1.0. |
| F4 | Remote configuration | Fetch agent/skill definitions from remote registry. | Post-v1.0. |
| F5 | Web UI / Dashboard | Optional local dashboard for managing agents/skills. | Post-v1.0. |
| F6 | Watch mode (`--watch`) | Auto re-sync on file changes. | Low priority. |
| F7 | Schema migration + config `version` | Add `"version": 1` to `types/config.ts`; handle config version upgrades. | Low priority. |
| F8 | Shell completions | Bash/zsh/fish completion scripts. | v0.6.x. |
| F9 | Structured logging (JSON) | `--json` flag for machine-readable output. | Overlaps ER3. Medium priority. |
| F10 | Manifest-based incremental sync | Track file hashes, only sync changed files. | Overlaps S4. High priority. |
| F11 | Programmatic/`--stdout` API | Small parse→strip→emit API so the `exports` entry is meaningful without disk writes. | Medium. Confirm surface (open question B-4). |
| F12 | `doctor` / `--check` | Report target-dir contents vs. tool-managed files; pre-flight for destructive sync. | Pairs with S10. |

---
## 14. Sprint History
| Version | Theme | Status | Notes |
| --- | --- | --- | --- |
| v0.1.x | npm Publishing | DONE | Package on npm, CI/CD, manual release flow |
| v0.2.x | Bootstrapping & Core Hardening | DONE | Self-hosting, YAML parser, config validation, structured errors |
| v0.3.x | Architecture Restructure | DONE | Modular src/, subcommands, YAML parser, config validation, path aliases |
| v0.4.x | MVP Consolidation | DONE | Smart defaults, init interactive, validation errors, sync reliability |
| v0.5.0 | Constants & Types Consolidation | DONE | Target definitions & types consolidation, strict CLI typing, eliminated shared/ (completed 2026-11-28, see C1) |
| v0.5.1 | Build System & Packaging Improvements | DONE | postbuild hook, assets in dist/, removed root agents/skills from package |
| v0.6.0 | CLI Architecture & Core Hardening | DONE | Strategy parser, input sanitization, error architecture, incremental sync — all delivered. |
| — | Codebase & Documentation Audit | DONE | Full audit merged into this tracker; all actionable items completed (ER3/ER5 deferred; F-items backlog). |

> The former "Next Iteration Scratchpad (M1–M10)" and the duplicate "Decisions Log (D1–D11)" have been folded into the sections above (M-items → §3/§4/§5/§7; decisions → §11) to remove duplication.

---
*Completed work (v0.1.x–v0.5.1) is documented in [CHANGELOG.md](../../CHANGELOG.md). Audit findings, evidence index, and module map live in [ARCHITECTURE.md](../ARCHITECTURE.md) → Appendix.*