# 4. Superset Master Files with Per-Target Strip

- **Status:** Accepted
- **Date:** 2026-10-25 (AD1/AD10/CR2)

## Context

A single agent definition must work across Claude and OpenCode, but each tool
supports a different set of frontmatter fields. Maintaining separate files per
target would duplicate content and drift.

## Decision

Author **superset** master files containing the union of all fields, then strip
target-unsupported fields during transform:

- `TARGET_DEFINITIONS` (in `src/types/targets.ts`) is the single source of truth
  for each target's `directory`, `stripFields`, and transform flags.
- The transform layer reads `stripFields` from the target definition rather than
  hardcoding strip lists (fixes CR2/SRP violation).
- `core/sync/targets/target-configs.ts` re-exports `TARGET_DEFINITIONS` so there
  is exactly one definition, no duplication.

## Consequences

- One master file per agent/skill; no per-target copies to maintain.
- Adding a target = adding one `TARGET_DEFINITIONS` entry.
- Strip logic stays declarative and co-located with target metadata.
- Authors must know the superset field set; unsupported fields are silently
  removed per target (intentional).
