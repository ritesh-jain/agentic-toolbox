# Architecture Overview — Agentic Toolbox

> High-level technical blueprint. This is the detailed overview; the top-level
> [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md) is a short index.

---

## 🗺️ System Map

### Module Structure

```
src/
├── index.ts                      # CLI entry (shebang → runCli → process.exit)
├── types/                        # Single source of truth (config, targets, sync, transform, errors, cli, constants)
├── utils/                        # Infrastructure (fs, logging, errors)
│   ├── fs/                       # operations*, atomic*, paths, sanitization
│   ├── logging/                  # console, levels
│   └── errors/                   # classes, codes, messages
├── core/                         # Domain logic
│   ├── config/                   # loader, schema, discovery
│   ├── sync/                     # sync-orchestrator, sync-target, selection, targets/ (OOP); merger*, manifest* (scaffolding)
│   └── transform/                # parser, stripper, reassembler, pipeline, transform-agent
└── cli/
    ├── run-cli.ts                # arg parse, help, route
    ├── args/                     # parser/, flags/, strategies/, subcommands/
    ├── commands/                 # sync/, init/, validate/, diff/, doctor/ (each: impl + test)
    └── help/                     # templates, print-help
```

`*` = scaffolding (present, not yet wired; the engine uses raw `fs`).

### Dependency Hierarchy (strictly one-directional)

```
types ──► utils ──► core ──► cli
```

- **types/** — leaf; no outward imports.
- **utils/** — may import `types/`.
- **core/** — may import `types/`, `utils/`.
- **cli/** — may import `types/`, `utils/`, `core/`.

### Path Resolution

| Concept             | Resolution                                                |
| ------------------- | --------------------------------------------------------- |
| Parent project root | `process.cwd()`                                           |
| Toolkit dir         | module-relative (`dist` for esm/cjs builds; `src` in dev) |
| Config file         | `agentic-toolbox.json` in parent root                     |

---

## 🏗️ Core Principles

1. **Zero symlinks** — only read/write/purge/copy (`fs.rmSync`/`fs.cpSync`).
2. **Path safety** — parent root = `process.cwd()`; toolkit dir resolved from module location; never hardcode.
3. **Encapsulation** — deps stay in the toolkit's `package.json`.
4. **Superset master files** — one master file per agent/skill; per-target field stripping (OpenCode strips 12 Claude-only fields; Claude strips 10 OpenCode-only; `agents` none).
5. **Project-level merge** — package templates first, then project `./agents`/`./skills` override.

---

## 🔄 Data Flow (forward sync)

```
Load Config → for each target (.opencode/.claude/.agents):
  1. backup (if sync.backup or conflict=backup → <dir>/.bak-<ts>) → 2. cleanup (unless conflict=warn) → 3. mkdir
  4. sync agents (transform targets: transform+write; else copy) → 5. sync skills (copy)
  6. SyncResult (per-target; failures captured, loop continues)
```

Selection: `config.agents`/`config.skills` (empty = sync none). Conflict policy (`sync.conflict`, default `warn`): `warn` preserves existing files (no wipe) and skips them; `overwrite`/`backup` wipe first. Dry-run lists the plan and writes nothing.

---

## 🛠️ Module Responsibilities

| Module                                          | Responsibility                                                  |
| ----------------------------------------------- | --------------------------------------------------------------- |
| `cli/run-cli.ts`                                | CLI orchestration / routing                                     |
| `cli/args/*`                                    | arg parsing (parser/flags/strategies/subcommands)               |
| `cli/commands/{sync,init,validate,diff,doctor}` | command handlers                                                |
| `core/config/*`                                 | config load / schema validation / discovery                     |
| `core/sync/*`                                   | sync orchestrator + per-target executor, OOP targets, selection |
| `core/transform/*`                              | frontmatter parse/strip/reassemble/pipeline                     |
| `utils/*`                                       | fs, logging, errors                                             |

## 🔧 Key Algorithms

- **Transform**: parse frontmatter (`yaml`) → strip per-target fields → reassemble. `preserveComments` uses `parseDocument`/`doc.toString()`.
- **Merge**: package first, project overrides (agents & skills), with conflict warnings.
- **Auto-discovery**: `opencode.json`→opencode; `claude.json`/`.clauderc`→claude; else `agents`.

## 🔒 Security & Safety

No symlinks; path sanitization (null-byte + traversal); destructive ops limited to target dirs under project root; no network; no secrets in config.

## 📈 Extensibility

New target → `TARGET_DEFINITIONS` (`types/targets.ts`) + `Target` union (`types/config.ts`). Custom transformers/validators → planned plugin API. See the "Adding a New Target Platform" recipe below.

## ➕ Adding a New Target Platform

1. **Extend the `Target` union** — `src/types/config.ts` (hand-maintained).
2. **Add a `TARGET_DEFINITIONS` entry** — `src/types/targets.ts` (`name/value/description/directory/stripFields/transformAgents/transformSkills`). Options/helpers auto-derive.
3. **Re-exports** — barrels already re-export; no change.
4. **Update the target-list test** — `src/core/sync/sync.test.ts`.
5. **Update docs** that enumerate targets (README, this file, AGENTS).
6. **Verify** — `npm run build` (the `Record<Target, TargetDefinition>` fails to compile if incomplete) + `npm test`.

## 🧪 Testing Strategy

Vitest; `npm test` = `vitest run`; `test:coverage` (v8, global 80% thresholds + per-file floor 60%). CI runs typecheck + tests. Unit (transform/logging/config/sync/CLI) + e2e (init/sync in a temp cwd) + integration (temp-dir sync). Type-only modules and barrel `index.ts` files are excluded from coverage.

## 🚀 Deployment & Distribution

- Build: `npm run build` → `dist/` (esm + cjs). Consume: `npm install agentic-toolbox@0.6.0`. Run: `npx agentic-toolbox`.
- npm registry; GitHub `ritesh-jain/agentic-toolbox`; binary via `package.json:bin` → `dist/esm/index.js`.

---

## Appendix

Codebase & documentation audit findings live in [`docs/trackers/audit-findings.md`](trackers/audit-findings.md).
