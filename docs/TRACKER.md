# Unified Tracker: Agentic Toolbox — v0.9.0 (Production Hardening & Release Readiness)

**Sprint:** v0.9.0 — harden the toolkit, close accumulated tech debt, and improve overall release quality.
**Branch:** `feature/v0.9.x-production-hardening`
**Started:** 2026-11-29
**Prior sprints:** [`docs/trackers/TRACKER-v0.8.md`](./trackers/TRACKER-v0.8.md) · [`docs/trackers/TRACKER-v0.6.md`](./trackers/TRACKER-v0.6.md)
**Audit input:** [`docs/trackers/audit-findings.md`](./trackers/audit-findings.md) · **Plan:** [`docs/ROADMAP.md`](./ROADMAP.md)

> This tracker was rebuilt from scratch for v0.9.0. Every **open** item from the
> v0.6 and v0.8 trackers, the codebase audit, and the roadmap has been carried
> forward here. Completed items are intentionally omitted (see the archived
> trackers + `CHANGELOG.md`).

---

## Status Key

| Status        | Meaning                   |
| ------------- | ------------------------- |
| `DONE`        | Completed and verified    |
| `IN PROGRESS` | Currently being worked on |
| `TODO`        | Not started               |
| `BLOCKED`     | Blocked by another item   |
| `N/A`         | No longer applicable      |

> **⚑** marks high-risk / breaking-change / security items — do not defer far.

---

## Code Organization Philosophy

```
src/
├── types/         # Shared types & target definitions. Never imports from utils/, core/, cli/
├── utils/         # Infrastructure (fs, logging, errors). May import from types/
├── core/          # Domain logic (config, sync, transform). May import from types/, utils/
└── cli/           # CLI interface. May import from types/, utils/, core/
```

**Import rules (strictly one-directional: `types` → `utils` → `core` → `cli`).** Per-feature folders with a barrel `index.ts` at every level; relative imports within a module; no circular deps.

---

## Approach (per item)

Work through items **one at a time**, in order (sections top-to-bottom). For each item:

1. **Discuss** — present the item, show current code, set `IN PROGRESS`.
2. **Finalize** — ask questions (question tool), agree on implementation.
3. **Go-ahead** — user approves.
4. **Implement** — code changes only, **no commit**.
5. **Review** — user reviews; request amendments if needed.
6. **Approval** — user gives explicit approval to commit.
7. **Verify** — `npm run build` + `npm test` (+ `npm run test:coverage`).
8. **Commit** — Conventional Commits; stage selectively; never `git add .`.
9. **Update tracker** — mark `DONE` with a dated note.
10. **Next item.**

**One item at a time. No skipping ahead. Never push — the user handles push/PR/release.**

### Commit Instructions

**Format:** `<type>(<scope>): <short summary>` + optional body (_what_ & _why_).
**Types:** `feat`, `fix`, `refactor`, `style`, `docs`, `chore`, `test`, `build`, `ci`.
**Scopes:** module/component in lowercase (`config`, `sync`, `transform`, `cli`, `types`, `utils`, `errors`, `logging`, `build`). No scope for cross-cutting changes.
**Rules:** stage selectively; no secrets/`.env`/build artifacts; one logical change per commit; build must pass before commit.

---

## 1. Must — Release-blocking (this sprint) ⚑

| #   | Item                                  | Description                                                                                                                                                                                                                                                       | Status | Notes                                                                                                                                                                                                                   |
| --- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1  | Config schema `version` + migration ⚑ | Add `version` to `Config` (`types/config.ts`) + `createDefaultConfig`; validate it in `schema.ts` (reject unknown/unsupported versions with a structured error); define the upgrade/migration path for future versions. Carried from v0.8 `M6` / v0.6 `F7`.       | DONE   | **Completed 2026-11-29:** `version?: number` (default 1); `CURRENT_CONFIG_VERSION`; validation rejects non-positive/non-integer + newer-than-supported; `migrateConfig()` identity hook. Tests + usage docs. `39b9f79`. |
| M2  | Resolve scaffolding modules ⚑         | Decide the fate of the four unused scaffolding modules — **wire, keep, or delete** — so the surface is honest: `core/sync/merger.ts`, `core/sync/manifest.ts`, `utils/fs/atomic.ts`, `utils/fs/operations.ts`. Carried from audit "The Bad" / v0.6 `AD15`, `TD7`. | TODO   | Engine uses raw `fs` + inline merge. `manifest.ts` is a leftover of the removed incremental feature (v0.8 `T4`). Leaning: delete `manifest.ts`; decide `merger`/`atomic`/`operations`.                                  |
| M3  | Performance benchmarks                | Add a small benchmark (e.g. `vitest bench` or a script) over a representative agent/skill set; record a baseline; guard against regressions. Carried from ROADMAP (production hardening).                                                                         | DONE   | **Completed 2026-11-29:** `sync-target.bench.ts` (3 cases) + `npm run bench`. Baseline ~875 syncs/s (small transform), ~245 (large). `387182a`.                                                                         |
| M4  | Security & dependency audit refresh ⚑ | Re-run `npm audit`; confirm **0 vulnerabilities**; refresh `docs/dev/SECURITY.md`; verify the `overrides` TS7 peer workaround still holds. Carried from v0.8 `M3` (was 0 vulns) + ROADMAP.                                                                        | DONE   | **Completed 2026-11-29:** `npm audit` 0 vulns; SECURITY.md refreshed to v0.9.0 posture. `16f6d64`.                                                                                                                      |
| M5  | Release checklist (0.9.0) ⚑           | Release pass: bump `version` to `0.9.0`, finalize `CHANGELOG.md` (`[0.9.0]` dated), update `docs/dev/release.md` if needed, tag + GitHub release, bump the self-dependency pin (see S4).                                                                          | TODO   | User drives publish/push; agent prepares code + docs.                                                                                                                                                                   |

## 2. Should — High-value DX

| #   | Item                            | Description                                                                                                                                                                                                                                             | Status | Notes                                                                                                                                    |
| --- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | Shell completions               | Add bash/zsh/fish completion scripts + install guidance (commands, flags, subcommands). Carried from v0.8 `S1` / v0.6 `F8`.                                                                                                                             | TODO   | Not started.                                                                                                                             |
| S2  | Watch mode (`--watch`)          | Re-sync on file changes (debounced). Carried from v0.8 `S4` / v0.6 `F6`.                                                                                                                                                                                | TODO   | Low priority; needs a file-watch dep or `fs.watch`.                                                                                      |
| S3  | Per-file coverage ratchet       | Ratchet the per-file floor from **60% → 70% → 80%** (global stays 80%); raise the currently-low files (`utils/errors/messages`, `cli/commands/{init,diff,sync}`, `core/transform/parser`, `utils/fs/atomic`). Carried from audit "The Bad" + v0.8 `T6`. | TODO   | `vitest.config.ts` `thresholds['src/**']` = 60 today.                                                                                    |
| S4  | Bump self-dependency pin (AD12) | Bump devDep `agentic-toolbox` from `0.7.0` → `0.8.0` (now published); keep the bootstrapping loop healthy. Carried from v0.6 `AD12`.                                                                                                                    | TODO   | `package.json` devDep is `0.7.0`; current release is `0.8.0`.                                                                            |
| S5  | Programmatic / `--stdout` API   | Small parse→strip→emit API (and/or `--stdout`) so the package `exports` entry is useful without disk writes. Confirm the surface. Carried from v0.6 `F11` (open question B-4).                                                                          | TODO   | Open design question; scope to confirm with user.                                                                                        |
| S6  | ESLint + Prettier tooling       | Flat-config ESLint (typescript-eslint on the TS7.1 `tsgo` backend) + Prettier; enforce no `any`, no import extensions, barrel-only imports; `npm run lint`/`format`; CI gates.                                                                          | DONE   | **Completed 2026-11-29:** `eslint.config.mjs`, `.prettierrc`; `typescript@6` peer + `@typescript/native` (tsc 7.1); `5bcee4c`/`b698e46`. |

## 3. Technical Debt & Code Quality

| #   | Item                                   | Description                                                                                                     | Status | Notes                                   |
| --- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------ | --------------------------------------- |
| TD1 | Async execution for large asset blocks | `AGENTS.md` backlog: parallelize/stream large copy blocks instead of sequential `for…of`.                       | TODO   | Perf/robustness; pairs with M3.         |
| TD2 | Low-coverage branch ratchet            | Specific sub-80% branches: `init`/`diff`/`sync` command branches, `parser` edge cases, `utils/errors/messages`. | TODO   | Overlaps S3; track concrete files here. |
| TD3 | Error-pattern consistency (CR8)        | Confirm no residual raw-string/`console.*` throw paths remain after the E3/E4/CLI6 work.                        | TODO   | Mostly resolved in v0.6; verify-only.   |

## 4. Documentation (keep in sync)

| #   | Item                   | Description                                                                                                                                     | Status | Notes                                                            |
| --- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------------------------------------------------------- |
| D1  | Refresh audit findings | Update `docs/trackers/audit-findings.md` to v0.9 reality (remove `incremental`/`engine-internal` refs; per-file floor 60%; scaffolding status). | TODO   | Audit still references removed `incremental` + old module names. |
| D2  | CHANGELOG discipline   | Maintain `[Unreleased]` → `[0.9.0]` (and onward); keep "Migration Notes (pre-1.0)" accurate (add `version` once M1 lands).                      | TODO   | `[Unreleased]` added at sprint start.                            |
| D3  | `docs/index.md` sync   | Keep the master index in sync as trackers/docs change (archive links, new files).                                                               | TODO   | Ongoing.                                                         |

## 5. Deferred (later backlog — NOT this sprint)

| #   | Item                   | Notes                                                                                     |
| --- | ---------------------- | ----------------------------------------------------------------------------------------- |
| F1  | Plugin system (design) | Custom transformers/validators/targets via plugin API.                                    |
| F2  | Additional targets     | Cursor, Windsurf, Zed, VS Code extensions — after the "add a target" recipe is exercised. |
| F3  | Remote configuration   | Fetch agent/skill definitions from a remote registry.                                     |
| F4  | Web UI / dashboard     | Optional local management UI.                                                             |

---

## 6. Architecture Decisions Log (carried forward + new)

| #    | Decision                           | Chosen                                                                                                                                  | Date       |
| ---- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| AD1  | Modular architecture               | `types` → `utils` → `core` → `cli`, one-directional imports                                                                             | 2026-10-25 |
| AD4  | YAML parser                        | `yaml` package (not regex) for frontmatter                                                                                              | 2026-10-25 |
| AD7  | Bootstrapping                      | Package depends on an older published copy of itself as a devDependency                                                                 | 2026-10-25 |
| AD9  | Manual release flow                | Version bump → PR → merge → stage → manual `npm promote`                                                                                | 2026-10-25 |
| AD12 | Self-dependency bump cadence       | Keep the self-pin; bump every few minors / each major (see S4)                                                                          | 2026-11-28 |
| AD15 | Scaffolding modules                | Originally "keep & mark planned" — **re-opened for v0.9** (see M2: wire/keep/delete)                                                    | 2026-11-28 |
| AD18 | OOP target system                  | Abstract `BaseTarget` + per-target subclasses; `includeFields` whitelist (drop unknown)                                                 | 2026-11-29 |
| AD19 | Conflict policy over incremental   | `sync.conflict` (`overwrite`/`warn`/`backup`) replaces `--incremental`; `warn` = no-wipe                                                | 2026-11-29 |
| AD20 | Per-file coverage floor            | Global 80% + per-file floor (60% at v0.8, ratchet up)                                                                                   | 2026-11-29 |
| AD21 | TS7.1 tsgo lint backend            | typescript-eslint via `projectService.EXPERIMENTAL_backend='tsgo'`; `typescript@6` classic-API peer, `tsc` 7.1 via `@typescript/native` | 2026-11-29 |
| AD22 | Barrel-only, extensionless imports | Cross-layer via `@types`/`@utils`/`@core`/`@cli` barrels; no `@/`, no `.js`; `moduleResolution: Bundler`                                | 2026-11-29 |

---

## 7. Sprint History

| Version | Theme                                         | Status           | Notes                                           |
| ------- | --------------------------------------------- | ---------------- | ----------------------------------------------- |
| v0.6.0  | CLI Architecture & Core Hardening             | DONE             | [`TRACKER-v0.6.md`](./trackers/TRACKER-v0.6.md) |
| v0.7.0  | DX & Release Hardening                        | DONE             | Folded into the v0.8 tracker                    |
| v0.8.0  | Selective Sync, Conflict Policy & OOP Targets | DONE (published) | [`TRACKER-v0.8.md`](./trackers/TRACKER-v0.8.md) |
| v0.9.0  | Production Hardening & Release Readiness      | IN PROGRESS      | This tracker                                    |

---

_Prior sprints: [`TRACKER-v0.8.md`](./trackers/TRACKER-v0.8.md) · [`TRACKER-v0.6.md`](./trackers/TRACKER-v0.6.md). Release history: [`CHANGELOG.md`](../CHANGELOG.md)._
