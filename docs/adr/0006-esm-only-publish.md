# 6. ESM-Only Package

- **Status:** Accepted
- **Date:** 2026-11-28 (supersedes AD13 CJS plan)

## Context

The package is built with `typescript@^7` using `module`/`moduleResolution`:
`NodeNext`. TypeScript 7 has no CJS-compatible `moduleResolution` combination that
also satisfies the codebase's ESM usage, so producing a dual ESM+CJS build under
a `require` condition is not viable without significant friction. The earlier plan
(AD13) to ship a real CJS build was dropped.

## Decision

Publish as an **ESM-only** package:

- `"type": "module"`; the `exports` map exposes only the `import` condition (no
  `require` condition).
- `main`, `module`, and `types` all point at `dist/` (`dist/index.js`,
  `dist/index.d.ts`).
- Build is `tsc` + `tsc-alias`; source maps and declarations emitted to `dist/`.

## Consequences

- Consumers must use ESM (`import`) or a Node ESM-compatible loader; `require()`
  of the package is unsupported.
- Simpler, single-format build and distribution.
- Aligns with `engines.node >= 20`.
- Any tooling that still assumes CJS `require` interop must be updated.
