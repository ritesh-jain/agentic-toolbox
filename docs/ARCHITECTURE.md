# Architecture Overview — Agentic Toolbox

> **High-level technical blueprint** for the Agentic Toolbox sync engine.

---

## 🗺️ System Map

### Module Structure

```
src/
├── index.ts                      # CLI entry point
├── types/                        # Type definitions and target configurations
│   ├── index.ts                  # Barrel export
│   ├── targets.ts                # Target definitions, STRIP_FIELDS, TARGET_OPTIONS
│   ├── config.ts                 # Config, Target, SyncConfig, LoadedConfig
│   ├── sync.ts                   # SyncOptions, SyncResult, TargetConfig
│   ├── transform.ts              # StripFields, TransformOptions, ParsedContent
│   ├── errors.ts                 # ErrorCode, ErrorContext, ValidationError
│   └── cli.ts                    # CliArgs, FlagDefinition, SubcommandDefinition
├── utils/                        # Infrastructure utilities (fs, logging, errors)
│   ├── index.ts                  # Utils barrel export
│   ├── fs/                       # Safe filesystem operations
│   │   ├── index.ts              # FS operations barrel
│   │   ├── operations.ts         # read, write, copy, remove, exists (scaffolding — not yet wired; engine uses raw fs)
│   │   ├── atomic.ts             # Atomic writes (scaffolding — not yet wired; engine uses raw fs)
│   │   └── paths.ts              # Path resolution utilities
│   ├── logging/                  # Logging abstraction
│   │   ├── index.ts              # Logging barrel
│   │   ├── console.ts            # Console logger implementation
│   │   └── levels.ts             # Log levels
│   └── errors/                   # Structured error classes
│       ├── index.ts              # Errors barrel
│       ├── classes.ts            # Error classes (ConfigError, SyncError, etc.)
│       └── codes.ts              # Error code enums
├── core/                         # Core domain logic
│   ├── index.ts                  # Core barrel export
│   ├── config/                   # Configuration management
│   │   ├── index.ts              # Config public API
│   │   ├── loader.ts             # Config loading + auto-discovery
│   │   ├── schema.ts             # Config schema validation
│   │   └── discovery.ts          # Auto-discovery logic
│   ├── sync/                     # Sync engine
│   │   ├── index.ts              # Sync public API
│   │   ├── engine.ts             # Sync orchestration
│   │   ├── engine-internal.ts    # Internal sync implementation
│   │   ├── merger.ts             # Project merge logic
│   │   ├── manifest.ts           # Incremental sync manifest
│   │   └── targets/
│   │       ├── index.ts          # Target configurations
│   │       └── target-configs.ts # Target definitions + STRIP_FIELDS
│   └── transform/                # Frontmatter transformation
│       ├── index.ts              # Transform public API
│       ├── parser.ts             # YAML frontmatter parser
│       ├── stripper.ts           # Field stripper
│       ├── reassembler.ts        # Content reassembler
│       └── transform-agent.ts    # Main transform function
└── cli/                          # CLI interface
    ├── index.ts                  # CLI barrel export
    ├── run-cli.ts                # Main CLI entry point
    ├── args/                     # Argument parsing
    │   ├── index.ts              # Args barrel
    │   ├── parser.ts             # Argument parsing
    │   ├── flags.ts              # Flag definitions
    │   └── subcommands.ts        # Subcommand definitions
    ├── commands/                 # Command implementations
    │   ├── index.ts              # Commands barrel
    │   ├── sync.ts               # Sync command
    │   ├── validate.ts           # Validate command
    │   ├── diff.ts               # Diff command
    │   └── init.ts               # Init command
    └── help/                     # Help system
        ├── index.ts              # Help barrel
        ├── templates.ts          # Help text templates
        └── print-help.ts         # Print help function
```

### Dependency Hierarchy (Strictly One-Directional)

```
types ──► utils ──► core ──► cli
```

- **`types/`**: Single source of truth for types and target definitions. Internal imports only (never imports from `utils/`, `core/`, `cli/`).
- **`utils/`**: Infrastructure utilities (fs, logging, error classes). Can import from `types/` (never imports from `core/`, `cli/`).
- **`core/`**: Core domain logic (sync engine, config, transform). Can import from `types/` and `utils/` (never imports from `cli/`).
- **`cli/`**: CLI command routing and presentation. Can import from `types/`, `utils/`, and `core/`.

### Path Resolution

| Concept | Resolution |
|---------|------------|
| Parent Project Root | `process.cwd()` |
| Toolkit Dir | `import.meta.url` → `__dirname` |
| Config File | `agentic-toolbox.json` in parent root |

---

## 🏗️ Core Architectural Principles

### 1. Zero Symlinks
All file transfers use `read`, `write`, `purge` (`fs.rmSync`), and `copy` (`fs.cpSync`) operations only. No symbolic or hard links — avoids cross-platform issues, broken links, and permission problems.

### 2. Path Safety
- **Parent root**: `process.cwd()` — always the consuming project root
- **Toolkit dir**: `import.meta.url` → `__dirname` — always the toolkit location
- **Never hardcode paths** — all paths resolved dynamically

### 3. Encapsulation
Dependencies stay in toolkit's `package.json`. Never pollute the parent project's dependency graph. Toolkit is a self-contained unit.

### 4. Superset Master Files
Master agent/skill files contain a **superset** of all platform fields. The sync engine **transforms** (strips) per target:
- **OpenCode target**: Strips 12 Claude-only fields
- **Claude target**: Strips 10 OpenCode-only fields
- **Standard target**: No transformation

### 5. Project-Level Merge (Key Differentiator)
Sync is not a simple copy. It merges two sources in order:
1. **Package templates** (from `node_modules/agentic-toolbox/agents/`, `skills/`)
2. **Project customizations** (from `./agents/`, `./skills/` in consuming project)

Project files **override** package files with the same name. This enables customization without forking.

---

## 🔄 Data Flow

### Forward Sync (Default)

```
┌─────────────────────┐
│  Load Config        │
│  (agentic-toolbox.  │
│   json or auto)     │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  For Each Target    │
│  (.opencode, .claude,│
│  .agents)           │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  1. Remove Target   │
│     Directory       │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  2. Create Empty    │
│     agents/, skills/│
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  3. Copy Package    │
│     Agents +        │
│     Transform       │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  4. Merge Project   │
│     Agents          │
│     (override)      │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  5. Copy Package    │
│     Skills          │
│     (no transform)  │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  6. Merge Project   │
│     Skills          │
│     (override)      │
└─────────────────────┘
```

---

## 🛠️ Module Responsibilities

| Module | Responsibility | Key Exports |
|--------|---------------|-------------|
| `index.ts` | CLI entry point | `runCli()` |
| `cli/run-cli.ts` | CLI orchestration | `runCli()` |
| `cli/args/parser.ts` | Argument parsing | `parseArgs()` |
| `cli/args/subcommands.ts` | Subcommand definitions | `subcommands`, `defaultCommand` |
| `cli/commands/sync.ts` | Sync command | `syncCommand()` |
| `cli/commands/validate.ts` | Validate command | `validateCommand()` |
| `cli/commands/diff.ts` | Diff command | `diffCommand()` |
| `cli/commands/init.ts` | Init command | `initCommand()` |
| `core/config/loader.ts` | Config loading + auto-discovery | `loadConfig()` |
| `core/config/schema.ts` | Config schema validation | `validateConfig()` |
| `core/config/discovery.ts` | Auto-discovery logic | `discoverConfig()` |
| `core/sync/engine.ts` | Sync orchestration | `syncToTargets()`, `syncToTarget()` |
| `core/sync/engine-internal.ts` | Internal sync implementation | `syncToTargetImpl()` |
| `core/sync/merger.ts` | Project merge logic (scaffolding — not yet wired into the execution path) | `mergeAgents()`, `mergeSkills()` |
| `core/sync/manifest.ts` | Incremental sync manifest (scaffolding — not yet wired into the execution path) | `loadManifest()`, `saveManifest()`, `createFileEntry()` |
| `core/sync/targets/index.ts` | Target configurations | `TARGET_CONFIGS`, `getTargetConfig()` |
| `core/transform/index.ts` | Transform public API | `transformAgentContent()`, `parseFrontmatter()`, etc. |
| `core/transform/parser.ts` | YAML frontmatter parser | `parseFrontmatter()`, `stringifyFrontmatter()` |
| `core/transform/stripper.ts` | Field stripper | `stripFields()`, `getStripFields()` |
| `core/transform/reassembler.ts` | Content reassembler | `reassembleContent()` |
| `core/transform/transform-agent.ts` | Main transform function | `transformAgentContent()` |
| `utils/fs/operations.ts` | Safe filesystem operations (scaffolding — not yet wired into the execution path; the engine uses raw `fs`) | `readFile()`, `writeFile()`, `copyFile()`, etc. |
| `utils/fs/atomic.ts` | Atomic writes (scaffolding — not yet wired into the execution path; the engine uses raw `fs`) | `writeFileAtomic()` |
| `utils/fs/paths.ts` | Path resolution | `getParentProjectRoot()`, `getToolkitDir()` |
| `utils/logging/console.ts` | Colored console logger | `ConsoleLogger`, `logger` |
| `utils/errors/classes.ts` | Structured error classes | `ConfigError`, `SyncError`, `TransformError`, etc. |

---

## 🔧 Key Algorithms

### Frontmatter Transformation (`core/transform/`)

**Current**: YAML parser (`yaml` package)
```typescript
import { parse, stringify } from 'yaml';
// Parse frontmatter → remove fields → stringify → reassemble
```

**Field Stripping Logic**:
1. Match frontmatter between `---` delimiters
2. Parse YAML to object
3. Remove fields in `STRIP_FIELDS[target]`
4. Stringify back to YAML
5. Reassemble with original body

### Project Merge Strategy (`core/sync/merger.ts`)

**Agents** (with transformation):
```typescript
// 1. Package agents
for (file of packageAgents) {
  write(transform(file), target)
}
// 2. Project agents (overwrite)
for (file of projectAgents) {
  write(transform(file), target)
}
```

**Skills** (no transformation, recursive copy):
```typescript
// 1. Package skills
cpSync(packageSkills, targetSkills)
// 2. Project skills (overwrite)
cpSync(projectSkills, targetSkills)
```

### Auto-Discovery (`core/config/discovery.ts`)

```typescript
if (exists('opencode.json')) return { targets: ['opencode'] }
if (exists('claude.json') || exists('.clauderc')) return { targets: ['claude'] }
return { targets: ['agents'] }
```

---

## 🔒 Security & Safety

- **No symlinks** — eliminates link-based attacks
- **Path validation** — all paths resolved from known roots
- **Destructive operations guarded** — `fs.rmSync` only on target directories under parent root
- **No network access** — pure local file operations
- **No secrets in config** — `agentic-toolbox.json` only contains targets array

---

## 📈 Extensibility Points

| Extension Point | Mechanism | Status |
|----------------|-----------|--------|
| New Target Platform | Add to `TARGET_DEFINITIONS` in `types/targets.ts` | Manual code change |
| Custom Transformers | Not yet supported | Planned: plugin API |
| Custom Validators | Not yet supported | Planned: plugin API |
| Additional CLI Flags | Add to `flags.ts`, `subcommands.ts` | Manual code change |
| Config Schema | Native validation in `schema.ts` | Implemented |

---

## ➕ Adding a New Target Platform

Targets are driven by a single source of truth. Adding one is a small, localized change — most barrels and re-exports update automatically. Follow these steps in order:

1. **Extend the `Target` union** — `src/types/config.ts`. Add the new literal to the `Target` type (e.g. `export type Target = 'opencode' | 'claude' | 'agents' | 'cursor';`). This type is *not* derived from `TARGET_DEFINITIONS`, so it must be edited by hand.

2. **Add a `TARGET_DEFINITIONS` entry** — `src/types/targets.ts`. Add a new key to the `TARGET_DEFINITIONS` record with all required fields:
   ```typescript
   cursor: {
     name: 'cursor',
     value: 'cursor',
     description: 'Sync to .cursor/ directory',
     directory: '.cursor',
     stripFields: ['tools', 'permissionMode'], // fields to strip for this platform
     transformAgents: true,                     // run agent frontmatter transform?
     transformSkills: false,                    // run skill transform?
   },
   ```
   `TARGET_OPTIONS`, `getTargetNames()`, `getAllTargetConfigs()`, `getStripFields()`, and validation helpers are all **auto-derived** from this record — no edits needed.

3. **Confirm the re-exports (no change needed)** — `src/types/index.ts` already does `export * from './targets.js'`, and `src/core/sync/targets/target-configs.ts` re-exports `TARGET_DEFINITIONS`, `getTargetConfig`, `getTargetNames`, and `getAllTargetConfigs` from `@/types`. Likewise `src/utils/errors` and the other barrels re-export automatically. You should not need to touch these files.

4. **Update target-list assertions in tests** — `src/core/sync/sync.test.ts`. The "lists all known target names" test asserts the exact array `['opencode', 'claude', 'agents']`; add your new target name there (and add a `getTargetConfig('<name>')` case if you want coverage of its fields).

5. **Update docs that enumerate targets** — e.g. `README.md`, `docs/ARCHITECTURE.md` (the Data Flow / Distribution sections), and `AGENTS.md` config tables. `TARGET_OPTIONS` itself needs no manual edit.

6. **Verify** — run `npm run build` then `npm test`. The build typechecks the new union member against `TARGET_DEFINITIONS` (the `Record<Target, TargetDefinition>` will fail to compile if a target is missing), and the `getTargetNames`/`getTargetConfig` tests confirm the runtime wiring.

---

## 🧪 Testing Strategy

Tests are in place with [Vitest](https://vitest.dev). `npm test` runs `vitest run`, and CI (`.github/workflows/validate.yml`) runs a typecheck (`npx tsc --noEmit`) plus the full test suite, failing the job on any failing test. Current coverage: unit tests (transform, logging, config, sync, CLI arg parsing) and an integration test that runs a real sync cycle into a throwaway temp directory.

| Layer | Approach | Tools |
|-------|----------|-------|
| Unit | Pure function tests (transform, logging, config, sync, CLI arg parsing) | Vitest |
| Integration | Temp-directory sync cycle, project-override and dry-run verification | Vitest + temp dirs |
| CLI | Argument parsing, flag combinations | Vitest |
| E2E | Real project sync with multiple targets | Manual / scripted |

---

## 🚀 Deployment Pipeline

1. **Local**: `npm run build` → `dist/`
2. **Consume**: `npm install agentic-toolbox@0.5.0` (from npm registry)
3. **Run**: `npx agentic-toolbox` or `npm run agent:sync`

---

## 📦 Distribution

- **npm registry**: `agentic-toolbox@0.5.0` (published)
- **GitHub**: `ritesh-jain/agentic-toolbox` (source)
- **Binary**: `agentic-toolbox` (via `package.json:bin` → `dist/index.js`)

---

# Appendix: Codebase Audit Findings (2026-11-28)

> This appendix is the durable record of the full codebase & documentation audit.
> **Action items live in [TRACKER.md](TRACKER.md)** (merged 2026-11-28); this section
> holds the narrative findings, evidence index, as-is module map, and open questions.
> Resolved decisions are in TRACKER §11 (Architecture Decisions Log, AD12–AD17).

## A.1 Summary — The Good, The Bad, The Ugly

### The Good
- **Layering discipline is real** — the `types → utils → core → cli` rule is followed in imports; `types/` has no outward imports.
- **Strict TS, ESM, NodeNext, declaration + source maps** — modern, correct setup.
- **Structured error base class** with `code`/`context`/`path`/`target` + `toJSON()` (`utils/errors/classes.ts`) — good foundation, underused.
- **Strategy-pattern flag parser** (`cli/args/strategies.ts`) — clean and extensible.
- **Robust path resolution** (`utils/fs/paths.ts`) for both source and installed layouts.
- **Right primitives exist**: zero-symlink, atomic writes (`utils/fs/atomic.ts`), sanitization (`utils/fs/sanitization.ts`).
- **Excellent samples** (`agents/Agent.md.sample`, `skills/SKILL.md.sample`) and honest `TRACKER`/`ROADMAP` + OIDC-provenance publish.

### The Bad
- **Two sources of truth for targets** — *resolved 2026-11-28 (C1)*: `src/shared/targets.ts` duplicated `src/types/targets.ts`; the shared copy is deleted and `init.ts` imports from `@/types`.
- **Dead/scaffolding code presented as live** — *partially resolved (D10/TD7)*: `core/sync/merger.ts`, `core/sync/manifest.ts`, `utils/fs/atomic.ts`, and `utils/fs/operations.ts` are now explicitly marked **scaffolding — not yet wired into the execution path** (the engine uses raw `fs`). Config `sync.backup` (S8) and `transform.preserveComments` (S7) are now implemented; the `--incremental` flag remains parsed but inert.
- **Mixed error/output patterns** — raw `throw new Error(...)` and `console.*` alongside structured errors/logger.
- **`@inquirer/prompts` loaded on every run** (top-level import in `cli/commands/init.ts`).
- **Packaging gaps** — no top-level `main`/`module`/`types`; `exports.require` points at ESM (broken CJS); self-dependency on an older published version.
- **Tests now exist / CI no longer false-green** — *resolved (TST1/TST8)*: Vitest suite with 71 tests; CI (`.github/workflows/validate.yml`) runs a typecheck (`npx tsc --noEmit`) plus the full test suite and fails on any failing test.
- **Version drift** — `package.json` 0.5.3 vs `CHANGELOG.md` 0.5.1 vs README/docs 0.5.0.

### The Ugly ⚑
- **Path traversal via `config.paths`** feeding `rmSync` — *resolved 2026-11-28 (TD3)*: `engine-internal.ts` now sanitizes `targetDir` and `config.paths.agents/skills`; violations fail that target.
- **`--dry-run` is a no-op** — *resolved (S6)*: `engine-internal.ts` now honors `--dry-run` and produces an accurate preview.
- **False-green CI** — *resolved (TST8)*: CI now runs typecheck + the 71-test Vitest suite and fails on any failing test.
- **Broken CJS export** — `require('agentic-toolbox')` throws `ERR_REQUIRE_ESM` (TRACKER PK1).
- **Two target tables** that could silently diverge — *resolved 2026-11-28 (C1)*.
- **Bootstrapping self-dependency** — reproducible-build/supply-chain caveat (TRACKER AD12).

## A.2 As-Is Module / File Map

```
src/
├── index.ts                # CLI entry (shebang → runCli → process.exit)
├── cli/
│   ├── run-cli.ts          # arg parse, help, route, default→sync
│   ├── args/               # parser.ts, flags.ts, strategies.ts, subcommands.ts
│   ├── commands/           # sync.ts, init.ts, validate.ts, diff.ts
│   └── help/               # templates.ts, print-help.ts
├── core/
│   ├── config/             # loader.ts, schema.ts, discovery.ts
│   ├── sync/               # engine.ts, engine-internal.ts, merger.ts*, manifest.ts*, targets/
│   └── transform/          # parser.ts, stripper.ts, reassembler.ts, transform-agent.ts
├── shared/targets.ts       # REMOVED 2026-11-28 (C1) — single source is types/targets.ts
├── types/                  # config, sync, transform, errors, cli, targets (+ barrel)
└── utils/                  # fs/ (operations, atomic*, paths, sanitization), logging/, errors/
* = exported but not wired into the execution path (see TRACKER S4/S9/TD7)
```

## A.3 Key Evidence Index

| Concern | Primary evidence |
|---------|------------------|
| Duplicate targets | `src/types/targets.ts` (single source; `src/shared/targets.ts` removed in C1) |
| Broken CJS export | `package.json` `exports["."].require`, `"type": "module"` |
| Path traversal | `src/core/sync/engine-internal.ts:30-31`, `utils/fs/sanitization.ts` |
| Destructive wipe | `src/core/sync/engine-internal.ts:125-129` |
| Dry-run no-op | `src/core/sync/engine-internal.ts:36,77,109-114` |
| Inert config | `src/core/config/schema.ts:44-77`, `src/core/transform/transform-agent.ts:11` |
| Scaffolding (not dead) | `src/core/sync/merger.ts`, `manifest.ts`, `utils/fs/atomic.ts`, `utils/fs/operations.ts` (marked planned; engine uses raw `fs`) |
| Tests / CI | Vitest suite (71 tests); `.github/workflows/validate.yml` runs typecheck + tests (TST1/TST8) |
| Version drift | `package.json` 0.5.3, `CHANGELOG.md` 0.5.1, `README.md` 0.5.0 |
| Heavy startup dep | `src/cli/commands/init.ts:9` (`@inquirer/prompts`) |
| Raw throws | `src/cli/args/strategies.ts:27,46,66`, arg `parser.ts` |
| Raw console.* | `src/cli/run-cli.ts:12,34-38,53`, `src/cli/help/print-help.ts:7,9` |

## A.4 Open Questions (to confirm before/while implementing)

| # | Ambiguity | Where | Note |
|---|-----------|-------|------|
| B-1 | `merger.ts` refactor vs. keep-inline | `engine-internal.ts` vs `merger.ts` | Decision is "keep + mark planned" (AD15); confirm whether to refactor the engine to call it now or later (S9). |
| B-2 | `sync.backup` semantics | `core/config/schema.ts` | Define "backup" (copy target dir pre-wipe? timestamped?) before implementing S8. |
| B-3 | CJS build tooling | `package.json` | Choose dual-tsconfig emit vs. bundler before PK1. |
| B-4 | `--stdout` / programmatic API shape | `package.json` `exports` | Confirm desired surface before F11. |

## A.5 References

- `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `AGENTS.md`
- `docs/index.md`, `docs/ARCHITECTURE.md`, `docs/PROJECT.md`, `docs/ROADMAP.md`, `docs/TRACKER.md`
- `package.json`, `tsconfig.json`, `agentic-toolbox.json`
- `.github/workflows/validate.yml`, `.github/workflows/publish.yml`
- `agents/Agent.md.sample`, `skills/SKILL.md.sample`
