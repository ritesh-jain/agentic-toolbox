# Roadmap

> [!IMPORTANT]
> **AI Agents**: read the **AI Execution Workflow** in [AGENTS.md](../AGENTS.md).
> [TRACKER.md](TRACKER.md) is the source of truth for sprint-level status; this file is the
> higher-level plan derived from it. Never push — the user handles push/PR/release.

---

## 🎯 Current Sprint: v0.10.0 — Import Hygiene, Transform Unification & Target Encapsulation

_Active work is tracked in [TRACKER.md](TRACKER.md). Branch: `feature/v0.10.x-import-hygiene`._

**Goal:** one canonical source of truth for target behavior, a single transform path shared by
`sync` and `diff`, a clean six-domain architecture, and lint-enforced import hygiene — so adding
GitHub Copilot is a single-directory change.

### Completed

- [x] **T1** Lint guardrails: layer zones + `madge` cycle gate in pre-commit
- [x] **T2** `getTargetNames` deduped to single source
- [x] **T4** All `../` imports replaced with `@` aliases; `local/no-relative-parent-imports`
- [x] **T9** `local/barrel-only-alias-imports` + `local/no-star-exports` rules
- [x] **T10–T12** Explicit named-export `index.ts` in every `src/` directory; 0 `export * from`;
      5 barrel cycles broken by sibling barrels; all `@` imports point to directory barrels
- [x] **T5** `diff` → `getTarget(name).transform(...)`; preview ≡ write
- [x] **T6** Functional transform pipeline deleted; dual field policy collapsed
- [x] **T13** Six-domain flat layout (`types → utils → targets → {config, sync} → cli`),
      `src/core` and `@core` removed, `@targets`/`@config`/`@sync` aliases, `BaseTarget` owns
      single Document transform (working `preserveComments`), `agentsDir`/`skillsDir` layout and
      `discoveryMarkers` hooks, registry derived from `INSTANCES satisfies Record<Target, BaseTarget>`
- [x] **AD23–AD26** Inline ESLint rules, explicit barrels everywhere, six-domain target tier,
      named-only imports (`local/no-namespace-imports`; 103 namespace imports converted)

### Remaining in v0.10.0

**Must (release-blocking toward 1.0):**

- [x] **M2** Decide wire/keep/delete for the four scaffolding modules (`sync/merger`, `sync/manifest`,
      `utils/fs/atomic`, `utils/fs/operations`) — **KEEP all four** (all are wired and actively used)
- [x] **T7** Lateral depth-ban + execute M2 scaffolding decision — **0 `../../` imports; no leftovers to delete (all kept)**
- [x] **T8** Final verification: full gate + census (0 laterals/deep relatives/violations) +
      temp-project `sync`/`diff`/`doctor` smoke — all green

**Should (DX):**

- [ ] **S1** Shell completions (bash/zsh/fish)
- [ ] **S2** Watch mode (`--watch`)
- [ ] **S3** Per-file coverage ratchet (60% → 70% → 80%; global stays 80%)
- [ ] **S4** Bump self-dependency pin (AD12: `0.7.0` → `0.9.0` or newer)
- [ ] **S5** Programmatic / `--stdout` API (confirm surface; `getTarget(name).transform` is the base)

**Technical debt & documentation:**

- [ ] **TD1** Async execution for large asset blocks
- [ ] **TD2** Low-coverage branch ratchet (`init`/`diff`/`sync`, `utils/errors/messages`)
- [ ] **TD3** Error-pattern consistency check (no raw-string / `console.*` throws)
- [ ] **D1** Refresh `docs/trackers/audit-findings.md` to v0.10 reality
- [ ] **D2** Maintain `[Unreleased]` → `[0.9.0]`+ CHANGELOG discipline (incl. pre-1.0 migration notes)
- [ ] **D3** Keep `docs/index.md` and co-located `index.md` files in sync

---

## ✅ Shipped

| Version    | Theme                                         | Highlights                                                                                                                                                                                                                   |
| ---------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **v0.9.0** | Production Hardening & Release Readiness      | Config `version` + `migrateConfig`; benchmarks (`npm run bench`); per-target sync manifests; ESLint/Prettier + pre-commit gates; `npm audit` clean; atomic agent writes & shared conflict policy. Tag `71e16b5` on `main`.   |
| **v0.8.0** | Selective Sync, Conflict Policy & OOP Targets | `sync.conflict` (`overwrite`/`warn`/`backup`); selective `agents`/`skills`; non-interactive `init`; `BaseTarget` OOP whitelist system; per-feature folders + barrels; per-file coverage floor; e2e suites; `doctor --check`. |
| **v0.7.0** | DX & Release Hardening                        | Vite 8 dual ESM/CJS build + declarations; inventory barrels (`agents/index.ts`, `skills/index.ts`); `chmodBin` publishing fix.                                                                                               |
| **v0.6.0** | CLI Architecture & Core Hardening             | Strategy-pattern arg parser; path sanitization; logger levels + `--json`; structured errors; `--dry-run`, `sync.backup`, `transform.preserveComments`; `doctor`; ADRs & docs.                                                |

---

## 🔮 Next: v1.0.0 — Production Hardening

Complete the remaining v0.10 Must/Should items, then:

- [ ] Coverage ratchet to 80%+ per-file where practical
- [ ] Performance benchmarks on representative large workspaces (TD1)
- [ ] Full security audit + `npm audit` clean
- [ ] Finalize pre-1.0 migration notes in [CHANGELOG.md](../CHANGELOG.md)
- [ ] `v1.0.0` tag + GitHub release

## 🚀 Post v1.0 — Major Goals (backlog, from tracker §3)

- **F1 Plugin System** — custom transformers, validators, target handlers via plugin API
- **F2 Additional Targets** — **GitHub Copilot (next)**, then Cursor, Windsurf, Zed, VS Code extensions
  (exercising the one-directory "add a target" recipe)
- **F3 Remote Configuration** — fetch agent/skill definitions from a remote registry
- **F4 Web UI / Dashboard** — optional local dashboard for managing agents/skills

## Deferred / Out of Scope (MVP)

Multi-tenancy / auth, offline-first / PWA, S3 / file storage, GST compliance, barcode / QR scanning,
Docker for local dev, npm/pnpm workspaces / Nx / Turborepo (pure git submodules in the parent project).

---

_Completed work is documented in [CHANGELOG.md](../CHANGELOG.md); per-item status and architecture decisions (AD1–AD26) in [TRACKER.md](TRACKER.md)._
