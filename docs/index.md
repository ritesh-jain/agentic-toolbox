# Documentation Index for Agentic Toolbox

This document is the master index of Agentic Toolbox documentation — what exists, where it lives, and its status.

---

## Table of Contents

- [Core Project Documentation](#core-project-documentation)
- [Guidelines & Standards](#guidelines--standards)
- [Architecture Decision Records](#architecture-decision-records)
- [Developer Guides](#developer-guides)
- [Module Reference](#module-reference)

---

## Core Project Documentation

| File                  | Location                          | Purpose (Technical)                                                                                                           | Developer's Perspective                                                                                                                                                 | Status    |
| --------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| **README.md**         | Project root                      | Project overview, features, tech stack, quick start commands, installation (npm), usage, and links to other docs.             | The entry point for anyone landing on the repo. Should make them immediately understand what the toolkit is, why they should care, and how to get started in 5 minutes. | completed |
| **AGENTS.md**         | Project root                      | AI agent guidelines: CLI flags, sync engine architecture, agent/skill creation process, frontmatter field reference, backlog. | This is the system prompt for AI assistants. When an AI starts working on this codebase, this file teleports it into the project context.                               | completed |
| **ROADMAP.md**        | `docs/ROADMAP.md`                 | Future release phases, prioritized feature backlog, technical debt, documentation tasks.                                      | The strategic plan. During sprint planning, look here to decide what comes next. No completed work — only future.                                                       | completed |
| **ARCHITECTURE.md**   | `docs/ARCHITECTURE.md`            | System design: structure, principles, data flow, modules, add-target, testing, distribution.                                  | The big-picture map.                                                                                                                                                    | completed |
| **audit-findings.md** | `docs/trackers/audit-findings.md` | Codebase & documentation audit findings.                                                                                      | Audit history and evidence.                                                                                                                                             | completed |
| **CHANGELOG.md**      | Project root                      | Curated, chronological log of notable changes per release. Follows [Keep a Changelog](https://keepachangelog.com/) format.    | The curated history of what actually changed. Unlike git log which is noisy, this highlights changes that matter.                                                       | completed |
| **TRACKER.md**        | `docs/TRACKER.md`                 | Current sprint only: unified task table with status column (Done/In Progress/Pending/Blocked), blockers, velocity.            | The active sprint state. Update daily. No backlog, no history — only what we're doing right now. Earlier sprints are archived under `docs/trackers/`.                   | completed |
| **PROJECT.md**        | `docs/PROJECT.md`                 | Product vision, target users, core use cases, domain concepts, success criteria.                                              | When needing product context or domain understanding.                                                                                                                   | completed |

---

## Guidelines & Standards

| File                  | Location                 | Purpose (Technical)                                                                                                     | Developer's Perspective                                                                                     | Status    |
| --------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------- |
| **CONTRIBUTING.md**   | Project root             | Human contributor guide: PR workflow, branch naming, commit message conventions, how to run tests/lint, review process. | The onboarding doc for other humans. If someone wants to submit a PR, this is where they learn the rituals. | completed |
| **CODE-STANDARDS.md** | `docs/CODE-STANDARDS.md` | Formal coding conventions: naming rules, file organization, TypeScript patterns, import order, error handling patterns. | My personal rulebook for code style. Write them down once so AI-generated code matches the project style.   | completed |

---

## Architecture Decision Records

| File                                | Location    | Purpose (Technical)                                                                                   | Developer's Perspective                                    | Status    |
| ----------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | --------- |
| **0001-modular-architecture.md**    | `docs/adr/` | `types → utils → core → cli` one-directional layering.                                                | Why the strict layering, and why it must not be collapsed. | completed |
| **0002-yaml-frontmatter-parser.md** | `docs/adr/` | Use the `yaml` package (`parse`/`parseDocument`) over regex.                                          | Why regex parsing was abandoned for robustness.            | completed |
| **0003-structured-errors.md**       | `docs/adr/` | `AgenticToolboxError` hierarchy, `ERROR_CODES` single source, `ValidationErrorDetail`.                | How errors/codes are organized and why.                    | completed |
| **0004-superset-master-files.md**   | `docs/adr/` | Superset frontmatter + per-target strip via `TARGET_DEFINITIONS`.                                     | The core "author once, strip per target" model.            | completed |
| **0005-project-level-merge.md**     | `docs/adr/` | Project `./agents` `./skills` override package templates (`merger.ts`).                               | The customization-without-forking strategy.                | completed |
| **0006-esm-only-publish.md**        | `docs/adr/` | ESM-only package; dropped the CJS `require` condition (TS7 has no CJS-compatible `moduleResolution`). | Why there is no CJS build.                                 | completed |
| **0007-vitest-testing.md**          | `docs/adr/` | Vitest; tests excluded from `tsc` build; `@` alias in `vitest.config.ts`.                             | How testing is wired.                                      | completed |

---

## Developer Guides

| File               | Location                  | Purpose (Technical)                                                                             | Developer's Perspective                        | Status    |
| ------------------ | ------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------- | --------- |
| **development.md** | `docs/dev/development.md` | Local setup: prerequisites, install, build, dev loop, structure, running the CLI.               | The "I just cloned the repo, now what?" guide. | completed |
| **testing.md**     | `docs/dev/testing.md`     | Vitest usage, `npm test`/`test:watch`/`test:coverage`, where tests live, how to add one.        | How to actually test the toolkit.              | completed |
| **release.md**     | `docs/dev/release.md`     | Manual release flow: version bump, CHANGELOG, CI, OIDC staging, promote.                        | The release checklist.                         | completed |
| **SECURITY.md**    | `docs/dev/SECURITY.md`    | Dependency/security audit status and remediation plan.                                          | Current audit snapshot and follow-up.          | completed |
| **usage.md**       | `docs/guide/usage.md`     | Configuration reference, auto-discovery, how it works, platform compatibility, troubleshooting. | The full usage guide.                          | completed |
| **agents.md**      | `docs/guide/agents.md`    | Creating agents (pipeline + manual).                                                            | Authoring agents.                              | completed |
| **skills.md**      | `docs/guide/skills.md`    | Creating skills (pipeline + manual).                                                            | Authoring skills.                              | completed |

---

## Module Reference

| File                      | Location                                   | Purpose (Technical)                                                                                   | Developer's Perspective                            | Status    |
| ------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------- | --------- |
| **types.md**              | `src/types/types.md`                       | `src/types` — single source of truth (config, targets, sync, transform, cli, errors, constants).      | Start here to understand the data model.           | completed |
| **utils.md**              | `src/utils/utils.md`                       | `src/utils` — fs (operations/atomic/paths/sanitization), logging, errors.                             | Infrastructure helpers.                            | completed |
| **core-config.md**        | `src/core/config/core-config.md`           | `src/core/config` — loader, schema validation, auto-discovery.                                        | How config is loaded/validated.                    | completed |
| **core-transform.md**     | `src/core/transform/core-transform.md`     | `src/core/transform` — parser/stripper/reassembler/pipeline/transform-agent.                          | The frontmatter transform pipeline.                | completed |
| **core-sync.md**          | `src/core/sync/core-sync.md`               | `src/core/sync` — orchestrator, per-target executor, OOP targets, selection; conflict/backup/dry-run. | The sync engine internals.                         | completed |
| **cli.md**                | `src/cli/cli.md`                           | `src/cli` — run-cli, args, commands (sync/init/validate/diff/doctor), help.                           | CLI wiring.                                        | completed |
| **sync-engine.md**        | `src/core/sync/sync-engine.md`             | Detailed sync engine spec: data flow, steps, manifest, merge precedence.                              | The reference spec, co-located with the engine.    | completed |
| **transform-pipeline.md** | `src/core/transform/transform-pipeline.md` | Transform pipeline spec: standard vs preserveComments paths.                                          | The reference spec, co-located with the transform. | completed |

> Module docs are **co-located with the code** (e.g. `src/cli/cli.md`), not in a separate `docs/` folder.

---

## Quick Navigation for AI Sessions

| Task                          | Start Here                                          |
| ----------------------------- | --------------------------------------------------- |
| New AI session                | `AGENTS.md` → `docs/index.md`                       |
| Sync engine work              | `docs/ARCHITECTURE.md` → `src/core/sync/`           |
| Transform logic               | `docs/ARCHITECTURE.md` → `src/core/transform/`      |
| Why a decision was made       | `docs/adr/`                                         |
| Dev setup / testing / release | `docs/dev/`                                         |
| New agent/skill               | `agents/Agent.md.sample` / `skills/SKILL.md.sample` |
| Sprint planning               | `docs/TRACKER.md` → `docs/ROADMAP.md`               |
| Release prep                  | `CHANGELOG.md` → `docs/dev/release.md`              |

---

This index is a living document. As the project evolves and new decisions are made, new ADRs will be added, new module docs may be created, and existing files will be updated.
