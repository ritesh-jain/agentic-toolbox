# Security & Dependency Audit

**Last run:** 2026-11-28 (`npm audit`)

## Summary

`npm audit` reports **10 vulnerabilities** (6 moderate, 1 high, 3 critical). **All are in `devDependencies`** (the `vitest` → `tinypool` chain, plus `esbuild`/`fsevents`); **no runtime `dependencies` are affected**, so consumers of the published package are not exposed.

`npm audit fix` (non-breaking) resolves **0** — every fix requires `--force` (a breaking `vitest` 2.x → 5.x upgrade).

## Findings

| Package | Severity | Type | Notes |
|---------|----------|------|-------|
| `tinypool` (≤2.1.1) | critical | dev (via vitest) | Prototype-pollution → RCE in worker options (GHSA-5gmw-xhrv-c9v3, GHSA-85c8-ppgw-ccpr). Fix needs vitest 5.x. |
| `esbuild` (≤0.24.2) | moderate | dev (via vite/vitest) | Dev-server request leak (GHSA-67mh-4wv8-2j99). Fix via newer esbuild. |
| `fsevents`, others | moderate | dev | Transitive. |

(Full list: run `npm audit`.)

## Assessment

- **Runtime risk: none** — affected packages are dev-only.
- **Fix requires breaking changes:** `npm audit fix --force` would install `vitest@5` (major bump), which changes the test runner/config and must be validated separately.

## Recommendation

- [ ] **Deferred:** upgrade `vitest` 2 → 5 (and transitive `tinypool`/`esbuild`) in a dedicated PR, then re-run `npm audit` and the full test suite.
- [ ] Re-audit after the upgrade; close this file when clean or when residuals are dev-only and accepted.

## See also
- `docs/dev/testing.md` (Vitest setup)
- `package.json` (devDependencies)