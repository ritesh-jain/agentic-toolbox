# 3. Structured Errors

- **Status:** Accepted
- **Date:** 2026-10-25 (AD5)

## Context

Early code mixed raw `throw new Error(...)`, `console.*`, and ad-hoc strings.
This made errors impossible to branch on programmatically and produced
inconsistent output (CR8).

## Decision

Adopt a structured error hierarchy with a single source of truth for codes:

- `AgenticToolboxError` base class carries `code`, `context`, optional `path`,
  and `target`, plus a `toJSON()` for machine-readable output.
- Subclasses per domain: `ConfigError`, `SyncError`, `TransformError`,
  `ParseError`, `FsError`, `CliError`, `ValidationError`.
- `ERROR_CODES` (in `src/types/errors.ts`) is the canonical enum; per-domain code
  groups re-export values from it (no duplicate literals).
- `ValidationErrorDetail` (`{ field, message, value? }`) gives field-level
  validation feedback.

## Consequences

- Callers can switch on `error.code` / `instanceof` instead of parsing strings.
- One place to add or rename a code; groups can't drift.
- Consistent, serializable error output (`toJSON`) enables future `--json`.
- Migration from legacy string errors is incremental (some raw strings remain,
  tracked as CR8/E3/E4).
