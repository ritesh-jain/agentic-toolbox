# Unified Tracker: Agentic Toolbox — v0.10.0 (Import Hygiene & Transform Unification)

**Sprint:** v0.10.0 — clean up import hygiene, unify the dual transform engines, and carry forward open v0.9 items.
**Branch:** `feature/v0.10.x-import-hygiene` (created from `main`)
**Started:** 2026-12-13
**Prior sprints:** [`docs/trackers/TRACKER-v0.9.md`](./trackers/TRACKER-v0.9.md) · [`docs/trackers/TRACKER-v0.8.md`](./trackers/TRACKER-v0.8.md) · [`docs/trackers/TRACKER-v0.6.md`](./trackers/TRACKER-v0.6.md)
**Audit input:** [`docs/trackers/audit-findings.md`](./trackers/audit-findings.md) · **Plan:** [`docs/ROADMAP.md`](./ROADMAP.md)

> This tracker carries forward every **open** item from v0.9 that is still genuinely open
> (verified against current code), and adds the current sprint's import-hygiene +
> transform-unification tasks (T1–T8). Completed v0.9 items are archived in
> `TRACKER-v0.9.md`.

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
├── types/    # Pure type contracts & constants (leaf). Never imports from other src domains.
├── utils/    # Infrastructure (fs, logging, errors). May import from types/.
├── targets/  # OOP target classes, registry, frontmatter transform, layout/discovery. May import types/, utils/.
├── config/   # Config load/schema/discovery. May import types/, utils/, targets/.
├── sync/     # Sync engine. May import types/, utils/, targets/. Independent of config/.
└── cli/      # CLI interface. May import all lower domains.
```

**Import rules (strictly one-directional: `types` → `utils` → `targets` → `{ config, sync }` → `cli`).** Six peer domains with 1:1 barrel aliases (`@types`, `@utils`, `@targets`, `@config`, `@sync`, `@cli`); explicit-named-export `index.ts` barrel in every directory; `./` for same-directory relative imports; `@` aliases always resolve to a directory barrel; no `../`, no `export * from`, no `import * as`, no circular deps. Enforced by inline ESLint rules (`local/no-relative-parent-imports`, `local/barrel-only-alias-imports`, `local/no-namespace-imports`, `local/no-star-exports`) + `import-x/no-restricted-paths` + madge cycle gate (`npm run check:cycles`).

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

## 1. Carried-forward open items from v0.9 (verified against current code)

Items marked `DONE` in v0.9 are **not** repeated here — they live in `TRACKER-v0.9.md`. Each item below was re-verified against the working tree before being carried forward.

### 1.1 Must — Release-blocking (carried forward)

| #   | Item                          | Description                                                                                                                                                                                                                                                                      | Status   | Notes                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| M2  | Resolve scaffolding modules ⚑ | Decide the fate of the four scaffolding modules — **wire, keep, or delete** — so the surface is honest: `src/sync/merger/merger.ts`, `src/sync/manifest/manifest.ts`, `src/utils/fs/atomic.ts`, `src/utils/fs/operations.ts`. Carried from audit "The Bad" / v0.6 `AD15`, `TD7`. | **DONE** | **Completed 2026-12-27:** All four are already wired and actively used — `merger` (mergeAgents/mergeSkills from sync-target), `manifest` (loadManifest/saveManifest from sync-target + doctor), `atomic` (writeFileAtomic from sync-target), `operations` (copy/copyPath/removeDirectory/ensureDirectory from merger/sync-target/conflict). Decision: **KEEP all four**; none are unused scaffolding. Addressed in part by T7. |

### 1.2 Should — High-value DX (carried forward)

| #   | Item                            | Description                                                                                                                                                                    | Status | Notes                                                                                                                     |
| --- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------- |
| S1  | Shell completions               | Add bash/zsh/fish completion scripts + install guidance (commands, flags, subcommands). Carried from v0.8 `S1` / v0.6 `F8`.                                                    | TODO   | Not started.                                                                                                              |
| S2  | Watch mode (`--watch`)          | Re-sync on file changes (debounced). Carried from v0.8 `S4` / v0.6 `F6`.                                                                                                       | TODO   | Low priority; needs a file-watch dep or `fs.watch`.                                                                       |
| S3  | Per-file coverage ratchet       | Ratchet the per-file floor from **60% → 70% → 80%** (global stays 80%); raise the currently-low files. Carried from audit "The Bad" + v0.8 `T6`.                               | TODO   | `vitest.config.ts` `thresholds['src/**']` = 60 today. Related to TD2.                                                     |
| S4  | Bump self-dependency pin (AD12) | Bump devDep `agentic-toolbox` from `0.7.0` → `0.8.0` (now published); keep the bootstrapping loop healthy. Carried from v0.6 `AD12`.                                           | TODO   | `package.json` devDep is `0.8.0` target; current is `0.7.0` (local pin is `file:./toolbox` in UdyogOS, not this repo).    |
| S5  | Programmatic / `--stdout` API   | Small parse→strip→emit API (and/or `--stdout`) so the package `exports` entry is useful without disk writes. Confirm the surface. Carried from v0.6 `F11` (open question B-4). | TODO   | Open design question; scope to confirm with user. Partially addressed by unification (T5–T6) but surface not yet defined. |

### 1.3 Technical Debt & Code Quality (carried forward)

| #   | Item                                   | Description                                                                                                     | Status | Notes                                   |
| --- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------ | --------------------------------------- |
| TD1 | Async execution for large asset blocks | `AGENTS.md` backlog: parallelize/stream large copy blocks instead of sequential `for…of`.                       | TODO   | Perf/robustness; pairs with M3.         |
| TD2 | Low-coverage branch ratchet            | Specific sub-80% branches: `init`/`diff`/`sync` command branches, `parser` edge cases, `utils/errors/messages`. | TODO   | Overlaps S3; track concrete files here. |
| TD3 | Error-pattern consistency (CR8)        | Confirm no residual raw-string/`console.*` throw paths remain after the E3/E4/CLI6 work.                        | TODO   | Mostly resolved in v0.6; verify-only.   |

### 1.4 Documentation (keep in sync)

| #   | Item                   | Description                                                                                                                                           | Status | Notes                                                            |
| --- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------------------------------------------------------- |
| D1  | Refresh audit findings | Update `docs/trackers/audit-findings.md` to v0.9/v0.10 reality (remove `incremental`/`engine-internal` refs; per-file floor 60%; scaffolding status). | TODO   | Audit still references removed `incremental` + old module names. |
| D2  | CHANGELOG discipline   | Maintain `[Unreleased]` → `[0.9.0]` (and onward); keep "Migration Notes (pre-1.0)" accurate (add `version` once M1 lands).                            | TODO   | `[Unreleased]` added at sprint start.                            |
| D3  | `docs/index.md` sync   | Keep the master index in sync as trackers/docs change (archive links, new files).                                                                     | TODO   | Ongoing; v0.9 tracker archived here, new index.md files added.   |

---

## 2. Current sprint — Import Hygiene & Transform Unification (T1–T8)

New work undertaken since v0.9.0. Items T2–T4 complete the "cheap kills" and respell deep relatives; T5–T8 unify the dual transform engines onto the OOP whitelist path (diff preview always matches sync writes; field policy lives in one source).

| #   | Item                                                                            | Description                                                                                                                                                                                                                                                                                                                                                                                     | Status   | Notes                                                                                                                                                                                                                                                                                                                                                                                                 |
| --- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | Lint guardrails: layer zones + cycle gate                                       | Add error-level `import-x/no-restricted-paths` zones (`types`→`utils`→`core`→`cli`; agents/skills as tier-0 leaves) + `madge --circular --ts-config` cycle gate wired into `pre-commit`. Removed non-functional import-x `no-cycle` rule.                                                                                                                                                       | **DONE** | **Completed 2026-12-13:** `eslint.config.mjs` zones probe-verified (deliberate violations fire); `madge` confirms 0 cycles on 118-file graph; pre-commit runs `check:cycles`.                                                                                                                                                                                                                         |
| T2  | Cheap kill: `schema.ts` → `@types`                                              | `core/config/schema/schema.ts` imports `getTargetNames` from lateral `sync/targets/index`; reroute to `@types` (already exports it), then dedupe/delete sync's duplicate `getTargetNames`.                                                                                                                                                                                                      | **DONE** | **Completed 2026-12-25:** committed `a157c67`; `getTargetNames` now single source in `@types/targets.ts`, duplicate removed from `sync/targets/index.ts`.                                                                                                                                                                                                                                             |
| T3  | Cheap kill: relocate `sanitization`                                             | Move `utils/fs/sanitization.ts` → `utils/sanitization.ts` (parent→child imports within `utils/`); callers keep using `@utils` barrel unchanged.                                                                                                                                                                                                                                                 | N/A      | Superseded by the `../` ban + directory-barrel model (T4/T9–T12): `utils/fs/sanitization` stays where it is and will be reached via `@utils/fs` barrel.                                                                                                                                                                                                                                               |
| T4  | Respell deep relatives → aliases + ban `../` imports                            | Replace all `../` relative imports with `@`-prefixed aliases (31 files), and add an inline `local/no-relative-parent-imports` rule checking raw specifier strings (works with `@` aliases; avoids import-x false positives).                                                                                                                                                                    | **DONE** | **Completed 2026-12-25:** 0 `../` imports remain; inline rule probe-verified; all resolved aliases fixed after typecheck caught directory-shorthand mistakes; typecheck/lint/tests/build clean.                                                                                                                                                                                                       |
| T5  | Unification Stage A: `diff` → OOP                                               | Point `diff` command at `getTarget(name).transform(...)` (same as sync) so preview ≡ write; drop `transformAgentContent` + `transformAgents` flag read. Converges field-policy outcomes between diff and sync.                                                                                                                                                                                  | **DONE** | **Completed 2026-12-27:** `diff` uses `@targets` `getTarget()` and passes `{ preserveComments }`; `sync` and `diff` share the single `BaseTarget.transform` path.                                                                                                                                                                                                                                     |
| T6  | Unification Stages B–D: delete functional pipeline + collapse policy/types/docs | Delete `transform-agent/pipeline/stripper/reassembler` (+ tests); delete map-path parser fns (keep Document-path); remove `stripFields`/`getStripFields`/`transformAgents`/`transformSkills`; remove dead types; update barrels/tests/docs; retire the 4 leaf `index.md` files + rewrite transform docs as parser-only.                                                                         | **DONE** | **Completed 2026-12-27:** `src/core/transform` deleted; Document utilities absorbed into `src/targets/base-target/frontmatter.ts`; `src/types/transform.ts` and `stripFields` policy removed.                                                                                                                                                                                                         |
| T13 | Target encapsulation + six-domain flat layout                                   | Promote `src/core/sync/targets` → `src/targets` (first-class tier); move `config`/`sync` → `src/config`, `src/sync`; delete `src/core` and `@core`; add `@targets`/`@config`/`@sync`; wire `preserveComments` (single Document path + `stripComments`), layout (`agentsDir`/`skillsDir`) and `discoveryMarkers` hooks; derive registry/metadata/validation from `INSTANCES`; ban `import * as`. | **DONE** | **Completed 2026-12-27:** 6 domains, 0 cycles on 126 files, 326 tests, 83% branches / 90% statements coverage, build & CLI diff smoke clean. Adding Copilot now needs one directory + `TARGET_NAMES` entry + `INSTANCES` line.                                                                                                                                                                        |
| T7  | Lock-in: lateral depth-ban + M2 dead-code                                       | Ban `../../`-depth relative specifiers via `no-restricted-imports` (now provably zero); delete M2 scaffolding leftovers (`manifest.ts`/`merger.ts`/`atomic.ts`/`operations.ts`) per the wire/keep/delete decision.                                                                                                                                                                              | **DONE** | **Completed 2026-12-27:** Census confirms 0 `../` imports and 0 `../../` imports (T4's `local/no-relative-parent-imports` catches both). M2 decision = KEEP all four, so there are no scaffolding leftovers to delete. T7 is a confirmation-only item.                                                                                                                                                |
| T8  | Final verification                                                              | Build + lint (all error rules) + tests + coverage thresholds; census re-run proving 0 cross-subdomain laterals / 0 deep relatives / 0 violations; temp-project smoke (`sync`/`diff`/`doctor`).                                                                                                                                                                                                  | **DONE** | **Completed 2026-12-27:** Full gate green (typecheck, lint, cycles=0 on 126 files, format, 326 tests, coverage 83% branches/90% statements, build). Census: 0 deep relatives, 0 cross-subdomain laterals, 0 non-barrel @ imports. Temp-project smoke: sync/diff/doctor all pass end-to-end against dist/esm/index.js for opencode/claude/agents targets with correct per-target whitelist transforms. |
| T9  | ESLint rules: barrel-only alias imports + no star exports                       | Add two inline ESLint rules in `eslint.config.mjs` (virtual `local` plugin): (1) `@` imports must resolve to a directory `index.ts` barrel, never a source `.ts` file (uses tsconfig `paths` for resolution); (2) ban `export * from` (`ExportAllDeclaration`). Rules first — accept transient lint errors until T10–T12 fix them all.                                                          | **DONE** | **Completed 2026-12-25:** both rules registered and probe-verified; 199 transient errors driven to 0 by T10–T12.                                                                                                                                                                                                                                                                                      |
| T10 | Add explicit `index.ts` barrel to all missing `src/` directories                | Every directory under `src/` gets an `index.ts` with explicit named exports (finite whitelist, no `export * from`).                                                                                                                                                                                                                                                                             | **DONE** | **Completed 2026-12-25:** 45/45 directories have `index.ts` (incl. 2 new barrels `core/sync/conflict/` and `core/sync/targets/base-target/` created to break parent-barrel cycles).                                                                                                                                                                                                                   |
| T11 | Convert existing barrels from `export * from` to explicit whitelists            | Replace every `export * from` across `src/**/index.ts` with explicit named exports (`export type` for type-only symbols under `isolatedModules`); internal symbols stay private.                                                                                                                                                                                                                | **DONE** | **Completed 2026-12-25:** 0 `export * from` remain; `TS1205`/`TS1448` resolved; `core/sync/targets/index.ts` custom `getTarget` registry restored.                                                                                                                                                                                                                                                    |
| T12 | Rewrite all `@` imports to directory-barrel specifiers; drive lint to zero      | Replace file-path aliases with directory barrels; break 5 barrel cycles by moving `conflict.ts`/`base-target.ts` into sibling barrels; fix all violations until every gate is clean.                                                                                                                                                                                                            | **DONE** | **Completed 2026-12-25:** 30 distinct `@` specifiers all resolve to directory barrels; 0 `../` imports; typecheck/lint/cycles/384 tests/build/format all clean.                                                                                                                                                                                                                                       |

---

## 3. Deferred (later backlog — NOT this sprint)

| #   | Item                   | Notes                                                                                     |
| --- | ---------------------- | ----------------------------------------------------------------------------------------- |
| F1  | Plugin system (design) | Custom transformers/validators/targets via plugin API.                                    |
| F2  | Additional targets     | Cursor, Windsurf, Zed, VS Code extensions — after the "add a target" recipe is exercised. |
| F3  | Remote configuration   | Fetch agent/skill definitions from a remote registry.                                     |
| F4  | Web UI / dashboard     | Optional local management UI.                                                             |

---

## 4. Architecture Decisions Log (carried forward + new)

| #    | Decision                               | Chosen                                                                                                                                                                                                                                          | Date       |
| ---- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| AD1  | Modular architecture                   | `types` → `utils` → `core` → `cli`, one-directional imports                                                                                                                                                                                     | 2026-10-25 |
| AD4  | YAML parser                            | `yaml` package (not regex) for frontmatter                                                                                                                                                                                                      | 2026-10-25 |
| AD7  | Bootstrapping                          | Package depends on an older published copy of itself as a devDependency                                                                                                                                                                         | 2026-10-25 |
| AD9  | Manual release flow                    | Version bump → PR → merge → stage → manual `npm promote`                                                                                                                                                                                        | 2026-10-25 |
| AD12 | Self-dependency bump cadence           | Keep the self-pin; bump every few minors / each major (see S4)                                                                                                                                                                                  | 2026-11-28 |
| AD15 | Scaffolding modules                    | Originally "keep & mark planned" — **re-opened for v0.9** (see M2: wire/keep/delete)                                                                                                                                                            | 2026-11-28 |
| AD18 | OOP target system                      | Abstract `BaseTarget` + per-target subclasses; `includeFields` whitelist (drop unknown)                                                                                                                                                         | 2026-11-29 |
| AD19 | Conflict policy over incremental       | `sync.conflict` (`overwrite`/`warn`/`backup`) replaces `--incremental`; `warn` = no-wipe                                                                                                                                                        | 2026-11-29 |
| AD20 | Per-file coverage floor                | Global 80% + per-file floor (60% at v0.8, ratchet up)                                                                                                                                                                                           | 2026-11-29 |
| AD21 | TS7.1 tsgo lint backend                | typescript-eslint via `projectService.EXPERIMENTAL_backend='tsgo'`; `typescript@6` classic-API peer, `tsc` 7.1 via `@typescript/native`                                                                                                         | 2026-11-29 |
| AD22 | Barrel-only, extensionless imports     | Cross-layer via `@types`/`@utils`/`@targets`/`@config`/`@sync`/`@cli` barrels; no `@/`, no `.js`; `moduleResolution: Bundler`                                                                                                                   | 2026-11-29 |
| AD23 | Inline ESLint rules via `local` plugin | Project-specific import rules live as inline rules in `eslint.config.mjs` (virtual `local` plugin), no separate rule files; checks raw specifiers to avoid false positives from alias resolution                                                | 2026-12-25 |
| AD24 | Explicit directory barrels everywhere  | Every directory under `src/` has `index.ts` with explicit named-export whitelists; no `export * from`; all `@` imports resolve to a directory `index.ts`, same-dir `./` allowed, `../` banned                                                   | 2026-12-25 |
| AD25 | Six-domain flat layout & target tier   | Remove `src/core`; promote `targets` to a first-class tier (`types → utils → targets → {config, sync} → cli`); 1:1 aliases `@types/@utils/@targets/@config/@sync/@cli`; `BaseTarget` owns single Document transform, layout and discovery hooks | 2026-12-27 |
| AD26 | Named-only imports                     | Ban `import * as` via `local/no-namespace-imports`; use explicit named bindings (`import { existsSync } from 'fs'`) for deterministic treeshaking and obvious dependencies                                                                      | 2026-12-27 |

---

## 5. Sprint History

| Version | Theme                                         | Status           | Notes                                           |
| ------- | --------------------------------------------- | ---------------- | ----------------------------------------------- |
| v0.6.0  | CLI Architecture & Core Hardening             | DONE             | [`TRACKER-v0.6.md`](./trackers/TRACKER-v0.6.md) |
| v0.7.0  | DX & Release Hardening                        | DONE             | Folded into the v0.8 tracker                    |
| v0.8.0  | Selective Sync, Conflict Policy & OOP Targets | DONE (published) | [`TRACKER-v0.8.md`](./trackers/TRACKER-v0.8.md) |
| v0.9.0  | Production Hardening & Release Readiness      | DONE (0.9.0)     | [`TRACKER-v0.9.md`](./trackers/TRACKER-v0.9.md) |
| v0.10.0 | Import Hygiene & Transform Unification        | IN PROGRESS      | This tracker                                    |

---

_Important state notes (updated 2026-12-27):_

- **v0.9.0 is released (tag `71e16b5` on `main`).** Branch `feature/v0.10.x-import-hygiene` has the import-hygiene commits plus the v0.10.0 target encapsulation refactor (T5/T6/T9–T13, AD23–AD26).
- **Architecture:** `src/` has six peer domains (`types`, `utils`, `targets`, `config`, `sync`, `cli`); no `src/core`. `preserveComments` works in both modes via `BaseTarget.transform` (single Document path + `stripComments`).
- **Verification baseline:** typecheck, lint, check:cycles (0 cycles), format:check, 326 tests / 83% branches / 90% statements coverage, build all clean.
- **Toolbox is consumed by UdyogOS via `file:./toolbox`** (local path dep — never committed). `agentic-toolbox.json` targets only `opencode`; `project-planner` and the 4 planning skills are registered there.
