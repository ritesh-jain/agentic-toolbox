# Security & Dependency Audit

**Last run:** 2026-11-29 (`npm audit`) — **v0.9.0**

## Summary

`npm audit` reports **0 vulnerabilities**. Both runtime `dependencies` and `devDependencies` are clean, so consumers of the published package and contributors alike are unaffected.

The earlier `vitest` → `tinypool`/`esbuild` findings (previously 10 vulns) are resolved by the **Vitest 5** upgrade shipped in v0.9.0.

## Posture

| Area                   | Detail                                                                                                                                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime `dependencies` | `@inquirer/prompts` (`^8.8.1`), `yaml` (`^2.9.1`) — minimal, actively maintained                                                                                                                     |
| `devDependencies`      | `vitest` `^5.1.2`, `vite` `^8.4.0`, `typescript` `^6.0.2` (classic-API peer), `@typescript/native` (tsc 7.1), `eslint` + `typescript-eslint` + `prettier`, `unplugin-dts`, `husky`, coverage tooling |
| Node engine            | `engines.node` `>=20.0.0`                                                                                                                                                                            |
| Module system          | ESM-only (`"type": "module"`); no `require()` — `import` only                                                                                                                                        |
| TS7 peer workaround    | `overrides` pins `@volar/typescript` → `typescript` (`$typescript`) so TS7 satisfies the peer without a second copy                                                                                  |
| Self-pin (dev)         | `agentic-toolbox` `0.7.0` devDependency used to exercise the published binary locally                                                                                                                |

## Findings

No advisories to report — `npm audit` exits clean (0 vulnerabilities, exit code 0).

## Assessment

- **Runtime risk: none** — audit is clean across the board.
- **Toolchain note:** the `overrides` block is a deliberate TS7 peer-resolution workaround, not a security patch; keep it until `@volar/typescript` declares TS7 peer support natively.
- **Dev-only surface:** `devDependencies` (build/test/lint) are not shipped in the published tarball (`files` allowlists `dist/`, `AGENTS.md`, `README.md`, `CHANGELOG.md`), so any future dev-only advisory would not reach consumers.

## Recommendation

- [ ] Re-run `npm audit` (and `npm audit --json`) on each release; update the **Last run** date above.
- [ ] If a future audit reports vulns, do **not** auto-fix — triage severity, prefer non-breaking upgrades, and validate breaking bumps (e.g. major framework bumps) in a dedicated PR with the full test suite.
- [ ] Revisit the `overrides` TS7 workaround when `@volar/typescript` supports TypeScript 7 peers natively.

## See also

- `docs/dev/testing.md` (Vitest setup)
- `package.json` (dependencies, devDependencies, `overrides`, `engines`)
