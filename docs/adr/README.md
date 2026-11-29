# Architecture Decision Records (ADRs)

This directory records significant architecture decisions for `agentic-toolbox`.
Each ADR uses a consistent template: **Title, Status, Context, Decision,
Consequences**. New ADRs should follow the same structure and be numbered
sequentially.

## Index

| #                                       | Title                                           | Status   |
| --------------------------------------- | ----------------------------------------------- | -------- |
| [0001](0001-modular-architecture.md)    | Modular Architecture (One-Directional Layering) | Accepted |
| [0002](0002-yaml-frontmatter-parser.md) | YAML Frontmatter Parser                         | Accepted |
| [0003](0003-structured-errors.md)       | Structured Errors                               | Accepted |
| [0004](0004-superset-master-files.md)   | Superset Master Files with Per-Target Strip     | Accepted |
| [0005](0005-project-level-merge.md)     | Project-Level Merge Overrides Package Templates | Accepted |
| [0006](0006-esm-only-publish.md)        | ESM-Only Package                                | Accepted |
| [0007](0007-vitest-testing.md)          | Vitest Testing                                  | Accepted |

## Template

```markdown
# N. Title

- **Status:** Proposed | Accepted | Superseded | Deprecated
- **Date:** YYYY-MM-DD

## Context

## Decision

## Consequences
```

## Related

- Full decision log: [`docs/TRACKER.md`](../TRACKER.md) §11 (Architecture Decisions Log).
- System design: [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md).
