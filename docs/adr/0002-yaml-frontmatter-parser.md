# 2. YAML Frontmatter Parser

- **Status:** Accepted
- **Date:** 2026-10-25 (AD4)

## Context

Agent and skill files embed YAML frontmatter between `---` delimiters. A naive
regex-only extraction cannot reliably handle nested structures, quoting,
multiline scalars, or comments, and gives poor error messages.

## Decision

Use the `yaml` package for frontmatter parsing instead of regex-based parsing:

- `parse()` for plain frontmatter → `FrontmatterData`.
- `parseDocument()` when comments/formatting must survive (preserveComments path).
- `stringify()` / `doc.toString()` for serialization.

A minimal regex is still used only to locate the `---` fences and split off the
body; the YAML content between them is always handed to `yaml`. Parse failures
are surfaced as `ParseError` with line/column from `linePos`.

## Consequences

- Robust handling of real-world YAML and precise error locations.
- Comments and formatting can be preserved round-trip via `Document`.
- Adds a runtime dependency (`yaml ^2.5.0`).
- The fence regex is intentionally narrow; malformed fences fall back to
  "no frontmatter" rather than throwing.
