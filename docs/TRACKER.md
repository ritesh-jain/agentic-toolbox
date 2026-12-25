# Unified Tracker: Agentic Toolbox — v0.10.0 (Import Hygiene & Transform Unification)

**Sprint:** v0.10.0 — clean up import hygiene, unify the dual transform engines, and carry forward open v0.9 items.
**Branch:** `feature/v0.10.x` (to be created from `main`)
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
├── types/         # Shared types & target definitions. Never imports from utils/, core/, cli/
├── utils/         # Infrastructure (fs, logging, errors). May import from types/
├── core/          # Domain logic (config, sync, transform). May import from types/, utils/
└── cli/           # CLI interface. May import from types/, utils/, core/
```

**Import rules (strictly one-directional: `types` → `utils` → `core` → `cli`).** Per-feature folders with a barrel `index.ts` at every level; relative imports within a module; no circular deps. Enforced by ESLint `import-x/no-restricted-paths` (error) + madge cycle gate (`npm run check:cycles`, error).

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

| #   | Item                          | Description                                                                                                                                                                                                                                                                       | Status | Notes                                                                                                                                                                                                                 |
| --- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M2  | Resolve scaffolding modules ⚑ | Decide the fate of the four unused scaffolding modules — **wire, keep, or delete** — so the surface is honest: `core/sync/merger/merger.ts`, `core/sync/manifest/manifest.ts`, `utils/fs/atomic.ts`, `utils/fs/operations.ts`. Carried from audit "The Bad" / v0.6 `AD15`, `TD7`. | TODO   | **Verified 2026-12-13:** all four module files still exist; no wire/keep/delete decision made. `manifest.ts`/`merger.ts` live under subdirectories (`manifest/`, `merger/`), not flat files. Addressed in part by T7. |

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

| #   | Item                                                                            | Description                                                                                                                                                                                                                                                                                                             | Status   | Notes                                                                                                                                                                         |
| --- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | Lint guardrails: layer zones + cycle gate                                       | Add error-level `import-x/no-restricted-paths` zones (`types`→`utils`→`core`→`cli`; agents/skills as tier-0 leaves) + `madge --circular --ts-config` cycle gate wired into `pre-commit`. Removed non-functional import-x `no-cycle` rule.                                                                               | **DONE** | **Completed 2026-12-13:** `eslint.config.mjs` zones probe-verified (deliberate violations fire); `madge` confirms 0 cycles on 118-file graph; pre-commit runs `check:cycles`. |
| T2  | Cheap kill: `schema.ts` → `@types`                                              | `core/config/schema/schema.ts` imports `getTargetNames` from lateral `sync/targets/index`; reroute to `@types` (already exports it), then dedupe/delete sync's duplicate `getTargetNames`.                                                                                                                              | TODO     | Part of M2 scaffolding cleanup.                                                                                                                                               |
| T3  | Cheap kill: relocate `sanitization`                                             | Move `utils/fs/sanitization.ts` → `utils/sanitization.ts` (parent→child imports within `utils/`); callers keep using `@utils` barrel unchanged.                                                                                                                                                                         | TODO     | Removes a same-layer lateral.                                                                                                                                                 |
| T4  | Respell deep relatives → aliases/barrels                                        | Reroute `base-target`→`transform/parser` deep import to `@core/transform/parser/parser` (done in spike); `args/subcommands`→`commands/*` (5 handlers) to `@cli/commands` barrel; `help/*`→`args/{flags,subcommands}` to `@cli/args` barrel. Ban `../../`-depth relatives.                                               | TODO     | Spike (T0) proved wildcard aliases resolve in tsc/Vite/Vitest; base-target respell done as part of spike.                                                                     |
| T5  | Unification Stage A: `diff` → OOP                                               | Point `diff` command at `getTarget(name).transform(...)` (same as sync) so preview ≡ write; drop `transformAgentContent` + `transformAgents` flag read. Converges field-policy outcomes between diff and sync.                                                                                                          | TODO     | Fixtures where whitelist≠blacklist outcomes differ will need expectation updates — intentional convergence.                                                                   |
| T6  | Unification Stages B–D: delete functional pipeline + collapse policy/types/docs | Delete `transform-agent/pipeline/stripper/reassembler` (+ tests); delete map-path parser fns (keep Document-path); remove `stripFields`/`getStripFields`/`transformAgents`/`transformSkills`; remove dead types; update barrels/tests/docs; retire the 4 leaf `index.md` files + rewrite transform docs as parser-only. | TODO     | Likely 2–3 atomic commits. Grep-verify each deletion; coverage gate guards against over-deletion.                                                                             |
| T7  | Lock-in: lateral depth-ban + M2 dead-code                                       | Ban `../../`-depth relative specifiers via `no-restricted-imports` (now provably zero); delete M2 scaffolding leftovers (`manifest.ts`/`merger.ts`/`atomic.ts`/`operations.ts`) per the wire/keep/delete decision.                                                                                                      | TODO     | M2 decision still pending (wire/keep/delete); T7 executes it once decided.                                                                                                    |
| T8  | Final verification                                                              | Build + lint (all error rules incl. depth-ban) + tests + coverage thresholds; census re-run proving 0 cross-subdomain laterals / 0 deep relatives / 0 violations; temp-project smoke (`sync`/`diff`/`doctor`).                                                                                                          | TODO     | Pre-commit already runs lint + cycles + format + coverage.                                                                                                                    |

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

## 5. Sprint History

| Version | Theme                                         | Status           | Notes                                           |
| ------- | --------------------------------------------- | ---------------- | ----------------------------------------------- |
| v0.6.0  | CLI Architecture & Core Hardening             | DONE             | [`TRACKER-v0.6.md`](./trackers/TRACKER-v0.6.md) |
| v0.7.0  | DX & Release Hardening                        | DONE             | Folded into the v0.8 tracker                    |
| v0.8.0  | Selective Sync, Conflict Policy & OOP Targets | DONE (published) | [`TRACKER-v0.8.md`](./trackers/TRACKER-v0.8.md) |
| v0.9.0  | Production Hardening & Release Readiness      | DONE (0.9.0)     | [`TRACKER-v0.9.md`](./trackers/TRACKER-v0.9.md) |
| v0.10.0 | Import Hygiene & Transform Unification        | IN PROGRESS      | This tracker                                    |

---

_Important state notes captured 2026-12-13:_

- **v0.9.0 is released (tag `71e16b5` on `main`).** Everything below is post-v0.9 work on the working tree; nothing here is committed yet.
- **Uncommitted work already in tree** (not yet in this tracker): import-hygiene spikes (T0/T1 done), backup relocation to `.opencode/backups/<ts>/`, bin-executable `chmodBin` in `vite.config.ts`, frontmatter glue fix across 3 reassembly sites, full `src/` documentation pass (`index.md` in all 43 directories), and the project-planning suite (`project-planner` agent + 4 skills). These are reflected in task statuses above.
- **Toolbox is consumed by UdyogOS via `file:./toolbox`** (local path dep — never committed). `agentic-toolbox.json` targets only `opencode`; `project-planner` and the 4 planning skills are registered there.
