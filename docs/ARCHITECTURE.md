# Architecture Overview — Agentic Toolbox

> High-level technical blueprint. This is the detailed overview; the top-level
> [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md) is a short index.

---

## 🗺️ System Map

### Module Structure

```
src/
├── index.ts                      # CLI entry (shebang → runCli → process.exit)
├── types/                        # Pure type contracts (config, Target union, sync, cli, constants)
├── utils/                        # Infrastructure (fs, logging, errors)
│   ├── fs/                       # operations*, atomic*, paths, sanitization
│   ├── logging/                  # console, levels
│   └── errors/                   # classes, codes, messages
├── targets/                      # First-class target domain
│   ├── base-target/              # BaseTarget (OOP transform + layout/discovery hooks) + frontmatter.ts
│   ├── opencode/, claude/, agents/  # per-target subclasses (metadata, whitelist, markers)
│   └── index.ts                  # registry: getTarget, getTargetConfig, TARGET_OPTIONS, validateTarget(s)
├── config/                       # loader, schema, discovery (marker-driven via @targets)
├── sync/                         # orchestrator, sync-target, conflict, selection, merger, manifest
└── cli/
    ├── run-cli.ts                # arg parse, help, route
    ├── args/                     # parser/, flags/, strategies/, subcommands/
    ├── commands/                 # sync/, init/, validate/, diff/, doctor/ (each: impl + test)
    └── help/                     # templates, print-help
```

`*` = scaffolding (present, not yet wired; the engine uses raw `fs`).

### Dependency Hierarchy (strictly one-directional)

```
types ──► utils ──► targets ──► { config, sync } ──► cli
```

- **types/** — leaf; pure types/constants, no outward imports.
- **utils/** — may import `types/`.
- **targets/** — may import `types/`, `utils/`; owns all platform-specific metadata,
  field whitelist, frontmatter transform, destination layout (`agentsDir`/`skillsDir`),
  and discovery markers.
- **config/** and **sync/** — independent peers; may import `types/`, `utils/`, `targets/`,
  never each other.
- **cli/** — may import all lower domains.

Aliases map 1:1 to directories: `@types`, `@utils`, `@targets`, `@config`, `@sync`, `@cli`
(plus `@agents`/`@skills` for tier-0 inventories). Every `@` import resolves to a directory
`index.ts` barrel; explicit named exports only; no `../`, `export * from`, or `import * as`
(enforced by inline ESLint rules).

---

## 🏗️ Core Principles

1. **Zero symlinks** — only read/write/purge/copy (`fs.rmSync`/`fs.cpSync`).
2. **Path safety** — parent root = `process.cwd()`; toolkit dir resolved from module location; never hardcode.
3. **Encapsulation** — deps stay in the toolkit's `package.json`.
4. **Superset master files** — one master file per agent/skill; per-target field whitelists
   (`OpenCodeTarget` 14 fields, `ClaudeTarget` 16 fields, `AgentsTarget` empty = passthrough).
5. **Project-level merge** — package templates first, then project `./agents`/`./skills` override.

---

## 🔄 Data Flow (forward sync)

```
Load Config → for each target (.opencode/.claude/.agents):
  1. backup (if sync.backup or conflict=backup → <dir>/backups/<ts>) → 2. cleanup (unless conflict=warn) → 3. mkdir
  4. sync agents (transform targets: transform+write; else copy) → 5. sync skills (copy)
  6. SyncResult (per-target; failures captured, loop continues)
```

Selection: `config.agents`/`config.skills` (empty = sync none). Conflict policy (`sync.conflict`, default `warn`): `warn` preserves existing files (no wipe) and skips them; `overwrite`/`backup` wipe first. Dry-run lists the plan and writes nothing.

---

## 🛠️ Module Responsibilities

| Module                                          | Responsibility                                                                 |
| ----------------------------------------------- | ------------------------------------------------------------------------------ |
| `cli/run-cli.ts`                                | CLI orchestration / routing                                                    |
| `cli/args/*`                                    | arg parsing (parser/flags/strategies/subcommands)                              |
| `cli/commands/{sync,init,validate,diff,doctor}` | command handlers                                                               |
| `config/*`                                      | config load / schema validation / marker-driven discovery                      |
| `sync/*`                                        | sync orchestrator + per-target executor, conflict, selection, merger, manifest |
| `targets/*`                                     | OOP target classes, registry, frontmatter Document transform, layout/discovery |
| `utils/*`                                       | fs, logging, errors                                                            |

## 🔧 Key Algorithms

- **Transform**: single `yaml` Document path in `BaseTarget.transform` — parse → whitelist
  filter (`doc.delete`) → optional `stripComments(doc)` via `visit` when `preserveComments`
  is false → reassemble with delimiter invariant. Shared by `sync` and `diff`, so preview
  always equals what is written.
- **Merge**: package first, project overrides (agents & skills), with conflict warnings.
- **Auto-discovery**: driven by each target's `discoveryMarkers` (`opencode.json` → opencode;
  `claude.json`/`.clauderc` → claude; else `agents`).

## 🔒 Security & Safety

No symlinks; path sanitization (null-byte + traversal); destructive ops limited to target
dirs under project root; no network; no secrets in config.

## 📈 Extensibility

New target → add one subclass directory under `src/targets/` + extend `TARGET_NAMES` in
`src/types/config.ts` + register in `INSTANCES` in `src/targets/index.ts`
(`satisfies Record<Target, BaseTarget>` makes omissions a compile error). Custom
transformers/validators → planned plugin API. See the recipe below.

## ➕ Adding a New Target Platform

1. **Extend `TARGET_NAMES`** — `src/types/config.ts` (the `Target` union derives from this const tuple).
2. **Create `src/targets/<name>/`** — subclass `BaseTarget` declaring `name`, `directory`,
   `description`, `includeFields` (whitelist), optional `agentsDir`/`skillsDir` and
   `discoveryMarkers`, plus an explicit `index.ts` barrel and co-located `index.md`.
3. **Register in `INSTANCES`** — `src/targets/index.ts`.
4. **Update tests** that enumerate targets (`src/targets/targets.test.ts`,
   `src/config/discovery/discovery.test.ts`).
5. **Update docs** that enumerate targets (README, this file, AGENTS).
6. **Verify** — `npm run build` + `npm run typecheck` + `npm test`.

## 🧪 Testing Strategy

Vitest; `npm test` = `vitest run`; `test:coverage` (v8, global 80% thresholds +
per-file floor 60%). CI runs typecheck + tests. Unit (targets/config/sync/CLI) +
e2e (init/sync in a temp cwd) + integration (temp-dir sync). Type-only modules and
barrel `index.ts` files are excluded from coverage.

## 🚀 Deployment & Distribution

- Build: `npm run build` → `dist/` (esm + cjs). Consume: `npm install agentic-toolbox`.
- Run: `npx agentic-toolbox`.
- npm registry; GitHub `ritesh-jain/agentic-toolbox`; binary via `package.json:bin`
  → `dist/esm/index.js`.

---

## Appendix

Codebase & documentation audit findings live in [`docs/trackers/audit-findings.md`](trackers/audit-findings.md).
