# Architecture Overview — Agentic Toolbox

> **High-level technical blueprint** for the Agentic Toolbox sync engine.
> This is a short index; the detail lives in the split documents below.

---

## Contents

| Document | What's inside |
|----------|---------------|
| [docs/architecture/overview.md](architecture/overview.md) | System map, module structure, dependency hierarchy, principles, data flow, module responsibilities, key algorithms, security, extensibility, **adding a new target**, testing strategy, deployment/distribution. |
| [docs/architecture/audit-findings.md](architecture/audit-findings.md) | Codebase & documentation audit findings (Good/Bad/Ugly, evidence index, open questions). |

## Quick map

- **Layers:** `types → utils → core → cli` (strictly one-directional).
- **Entry:** `src/index.ts` → `runCli` → command handler.
- **Core idea:** one master agent/skill file → per-target field stripping → copy into each tool's directory; project files override package templates.
- **Build:** Vite → `dist/esm` + `dist/cjs`; assets at `dist/{agents,skills}`.

## Where to go next

| Task | Start here |
|------|------------|
| Understand the system | `docs/architecture/overview.md` |
| Modify sync/transform | `src/core/sync/sync-engine.md`, `src/core/transform/transform-pipeline.md` |
| Add a target | `docs/architecture/overview.md` → "Adding a New Target Platform" |
| Audit history | `docs/architecture/audit-findings.md` |
| Active tasks | `docs/TRACKER.md` |