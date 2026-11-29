# Appendix: Codebase Audit Findings

> Durable record of the codebase & documentation audit. Action items live in
> [TRACKER.md](../TRACKER.md); decisions in TRACKER §11. **Refreshed 2026-11-28 (v0.8.0).**

## A.1 Summary — The Good, The Bad, The Ugly

### The Good

- **Layering** `types → utils → core → cli` enforced; `types/` is a leaf.
- **Strict TS, ESM, NodeNext**, declaration + source maps; Node ≥20.
- **Per-feature layout**: `cli/commands/{sync,init,validate,diff,doctor}/`, `cli/args/{parser,flags,strategies,subcommands}/` — impl + colocated tests + barrels at every level; relative imports within modules; no circular deps.
- **Structured errors** (`utils/errors/classes.ts`) + `ERROR_CODES` single source + `MESSAGES`.
- **Strategy-pattern arg parser**; **selective sync** (config `agents`/`skills`, empty = none); **`doctor`**; **`--json`** (JSONL) + run id; **incremental** manifest.
- **Path resolution** (`utils/fs/paths.ts`) dual ESM/CJS; sanitization (null-byte + traversal).
- **Tests**: Vitest 5, per-file tests, **overall ≥80%** (lines ~88 / branches ~80 / funcs ~85); CI typecheck + coverage gate; Husky pre-commit gate.
- **Docs**: ADRs, module specs (co-located), dev guides, migration notes, guide split; `docs/index.md` in sync.

### The Bad

- **Scaffolding** (marked planned, not dead): `core/sync/merger.ts`, `core/sync/manifest.ts`, `utils/fs/atomic.ts`, `utils/fs/operations.ts` — engine uses raw `fs`/inline merge.
- **`--incremental` partial** — covers transform-target agents only (not non-transform agents/skills).
- **Some low-coverage files** — a few files <80% (e.g. `init`/`diff`/`sync`/`parser` branches, `utils/errors/messages`); per-file ≥50% target tracked separately.
- **Self-dependency** (bootstrapping) — bumped every few minors (AD12).

### The Ugly ⚑

- **None outstanding.** Previously-critical items resolved: path traversal (TD3), dry-run no-op (S6), false-green CI (TST8), broken CJS export (PK1 → ESM-only), duplicate targets (C1).
- Residual: **0 npm vulnerabilities** (was 10; fixed via Vitest 5).

## A.2 As-Is Module Map (current)

```
src/
├── index.ts                     # CLI entry
├── cli/
│   ├── run-cli.ts
│   ├── args/{parser,flags,strategies,subcommands}/   # impl + tests
│   ├── commands/{sync,init,validate,diff,doctor}/    # impl + <cmd>.test.ts
│   └── help/{templates,print-help}.ts
├── core/
│   ├── config/{loader,schema,discovery}.ts
│   ├── sync/{engine,engine-internal,merger,manifest,targets/}.ts (+ tests)
│   └── transform/{parser,stripper,reassembler,pipeline,transform-agent}.ts (+ tests)
├── types/                       # config, sync, transform, errors, cli, targets, constants
└── utils/                       # fs/{operations,atomic,paths,sanitization}, logging, errors
```

`*` scaffolding: `merger.ts`, `manifest.ts`, `utils/fs/{atomic,operations}.ts`.

## A.4 Key Facts (current)

| Item              | Value                                                                          |
| ----------------- | ------------------------------------------------------------------------------ |
| Version / engines | 0.8.0 / Node ≥20 / ESM                                                         |
| Source files      | ~56 `.ts` (excl. tests)                                                        |
| Runtime deps      | `@inquirer/prompts`, `yaml`                                                    |
| Build             | Vite → `dist/esm` + `dist/cjs`; assets `dist/{agents,skills}`                  |
| Tests             | Vitest 5; overall ≥80%; per-file target ≥50%                                   |
| npm audit         | 0 vulnerabilities                                                              |
| CI                | typecheck + coverage gate (`.github/workflows/validate.yml`); Husky pre-commit |

## A.5 References

- `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `AGENTS.md`
- `docs/index.md`, `docs/ARCHITECTURE.md`, `docs/PROJECT.md`, `docs/ROADMAP.md`, `docs/TRACKER.md`, `docs/trackers/*`
- `package.json`, `tsconfig.json`, `vitest.config.ts`, `agentic-toolbox.json`
- `.github/workflows/*`
