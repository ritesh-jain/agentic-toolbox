# 7. Vitest Testing

- **Status:** Accepted
- **Date:** 2026-11-28 (AD16)

## Context

The project had no automated test runner, so regressions (e.g. path-traversal
sanitization, transform correctness) could slip through. The codebase is ESM with
`@/` path aliases, which the runner must resolve.

## Decision

Use **Vitest** as the test runner:

- `vitest.config.ts` defines a `@` → `./src` alias so tests resolve the same
  import specifiers as the source.
- Tests live beside code as `*.test.ts` and are **excluded from the `tsc` build**
  (`tsconfig.json` `exclude: ["**/*.test.ts"]`), so test types don't leak into
  the published `dist/`.
- Scripts: `test` (`vitest run`), `test:watch`, `test:coverage` (v8 provider,
  80% thresholds).
- Initial smoke coverage: transform, config, and temp-dir sync; CI fails on red.

## Consequences

- Fast, ESM-native tests with the same alias resolution as production code.
- Test files never ship in `dist/` and don't affect the build.
- Coverage thresholds enforce a baseline (80%).
- Vitest config must be kept in sync with `tsconfig` path aliases if aliases change.
