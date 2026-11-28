# Unified Tracker: Agentic Toolbox — v0.8.0 (Selective Sync & Build Optimization)

**Sprint:** v0.7.0 — Developer experience, coverage, security, and release-readiness toward 1.0
**Branch:** `feat/v0.7.0-dx-hardening`
**Started:** 2026-11-28
**Prior sprint:** archived at [`docs/trackers/TRACKER-v0.6.md`](./trackers/TRACKER-v0.6.md)

---

## Status Key
| Status | Meaning |
| --- | --- |
| `DONE` | Completed and verified |
| `IN PROGRESS` | Currently being worked on |
| `TODO` | Not started |
| `BLOCKED` | Blocked by another item |
| `N/A` | No longer applicable |

> **⚑** marks high-risk / breaking-change / security items.

---

## Approach (per item)
Work through items **one at a time**, in order. For each item:
1. **Discuss** — present the item, show current code, set `IN PROGRESS`.
2. **Finalize** — ask questions (MCP question tool), agree on implementation.
3. **Go-ahead** — user approves.
4. **Implement** — code changes only, no commit.
5. **Review** — user reviews.
6. **Approval** — user approves commit.
7. **Verify** — `npm run build` (+ `npm test`).
8. **Commit** — Conventional Commits; club same-file items; never push.
9. **Update tracker** — mark `DONE`.
10. **Next item.**

**One item at a time. No skipping ahead. Never push — the user handles push/PR/release.**

---

## 1. Must — Release-blocking (toward 1.0)

| # | Item | Description | Status | Notes |
| --- | --- | --- | --- | --- |
| M1 | Raise test coverage toward 80% | Add unit/integration tests to meet the configured v8 thresholds (lines/functions/branches/statements). | DONE | **Completed 2026-11-28:** 180 tests / 20 files; coverage lines 81.97 / branches 82.18 / functions 86.71 / statements 81.97 — all pass. Added 13 test files; excluded type-only/barrel files in vitest.config. |
| M2 | CI coverage gate | Run `npm run test:coverage` in CI so coverage regressions fail the build. | DONE | **Completed 2026-11-28:** added a "Coverage gate" step to `validate.yml` (`npm run test:coverage`); thresholds live in `vitest.config.ts` (single source). Husky pre-commit runs the same gate locally. |
| M3 | Security: remediate npm audit ⚑ | Address the reported dependency vulnerabilities (1 high, 3 critical, 6 moderate) via safe upgrades. | DONE | **Completed 2026-11-28:** `npm audit fix --force` (vitest 5) → **0 vulnerabilities**; residual dev-only; documented in `docs/dev/SECURITY.md`. |
| M4 | CODE-STANDARDS.md | Formal coding conventions (naming, file org, TS patterns, imports, error handling). | DONE | **Completed 2026-11-28:** `docs/CODE-STANDARDS.md`. |
| M5 | sync-engine-spec.md | Detailed sync engine spec (syncToTarget, merge, transform, errors). | DONE | **Completed 2026-11-28:** split & co-located as `src/core/sync/sync-engine.md` + `src/core/transform/transform-pipeline.md`. |
| M6 | Config schema `version` + migration | Add `version` to config; validate/handle version upgrades. | TODO | Enables future migrations (ROADMAP F7). |

## 2. Should — High-value DX

| # | Item | Description | Status | Notes |
| --- | --- | --- | --- | --- |
| S1 | Shell completions | Add bash/zsh/fish completion scripts + install guidance. | TODO | ROADMAP F8. |
| S2 | Extend `--incremental` | Cover non-transform `agents` target + skills (currently transform-target agents only). | TODO | Manifest already exists; broaden coverage. |
| S3 | `--check` alias for `doctor` | Add an alias so `agentic-toolbox --check` maps to `doctor`. | DONE | **Completed 2026-11-28:** `alias?: string` on SubcommandDefinition; doctor alias `check`; `--check`/`check`/`doctor` route to doctor (normalized). |
| S4 | Watch mode (`--watch`) | Re-sync on file changes. | TODO | ROADMAP F6. |
| PK6 | Avoid duplicating agents/skills content in dist | Currently `copyAssets` copies `agents/`+`skills/` into BOTH `dist/esm` and `dist/cjs` (Markdown duplicated). Copy once to `dist/agents` + `dist/skills` and have `getToolkitDir()` resolve one level up (`..`) from the build dir. Safe for npm-dep usage (relative to module dir). | DONE | **Completed 2026-11-28:** assets copied once to `dist/{agents,skills}`; `getToolkitDir()` resolves `dist` for esm/cjs. Verified: 0 `.md` under esm/cjs, 22 at dist root. |

## 3. Documentation (discovered during the sprint)

| # | Item | Description | Status | Notes |
| --- | --- | --- | --- | --- |
| D17 | Document `npm run toolbox -- <cmd>` flag caveat | The `toolbox` npm script needs a `--` separator before flags (e.g. `npm run toolbox -- init --force --targets opencode`); without it npm consumes `--force`/mangles `--targets`. Add a note to README (Commands/Installation). | DONE | **Completed 2026-11-28:** README documents the scripts + `--` caveat; added `toolbox:init`/`toolbox:init:force`/`toolbox:sync` scripts (routing via `npm run toolbox -- …`). |
| D18 | Add SKILL.md for the `git-release` skill | `skills/git-release/` is empty (no `SKILL.md`), yet it's listed in `skills/index.ts` and `SKILL.md.sample`. Add a real `skills/git-release/SKILL.md` (and update the inventory if the name changes). | DONE | **Completed 2026-11-28:** added `skills/git-release/SKILL.md`. |

## 4. Deferred (post-1.0 backlog — not this sprint)

| # | Item | Notes |
| --- | --- | --- |
| F2 | Plugin system (design) | Custom transformers/validators/targets. |
| F3 | Additional targets (Cursor, etc.) | After "add a target" recipe is exercised. |
| F4 | Remote configuration | Fetch defs from a registry. |
| F5 | Web UI / dashboard | Local management UI. |

---

## Sprint History
| Version | Theme | Status |
| --- | --- | --- |
| v0.6.0 | CLI Architecture & Core Hardening | DONE (see `docs/trackers/TRACKER-v0.6.md`) |
| v0.7.0 | DX & Release Hardening | IN PROGRESS |

---
*Completed v0.6 work: [`docs/trackers/TRACKER-v0.6.md`](./trackers/TRACKER-v0.6.md). Release history: [CHANGELOG.md](../CHANGELOG.md).*