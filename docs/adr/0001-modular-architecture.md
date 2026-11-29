# 1. Modular Architecture (One-Directional Layering)

- **Status:** Accepted
- **Date:** 2026-10-25 (AD1)

## Context

The sync engine grew from a single-file script into a multi-concern codebase
(config loading, transform, sync, CLI). Without enforced boundaries, imports
drifted in every direction, making the dependency graph hard to reason about and
easy to break.

## Decision

Organize `src/` into four layers with strictly one-directional imports:

```
types  →  utils  →  core  →  cli
```

- `types/` — shared types and constants (no runtime logic; leaf layer).
- `utils/` — reusable helpers (fs, logging, errors); may import `types`.
- `core/` — engine, transform, config, sync; may import `utils` and `types`.
- `cli/` — argument parsing, commands, help; may import `core`, `utils`, `types`.

A layer may only import from layers below it. Reverse or same-layer sideways
imports are disallowed.

## Consequences

- Dependencies flow one way; the graph stays acyclic and predictable.
- Lower layers are testable in isolation without the CLI.
- New features slot into a clear layer, reducing "where does this go?" friction.
- Discipline is by convention (no automated import-boundary lint yet); violations
  are caught in review.
