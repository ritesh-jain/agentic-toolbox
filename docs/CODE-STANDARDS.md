# Coding Standards

Formal, concise standards for `src/` in `agentic-toolbox`. Grounded in the
current `tsconfig.json`, `package.json`, `vite.config.ts`, `vitest.config.ts`,
and existing source layout. New code must conform.

---

## 1. TypeScript & Modules

| Rule                           | Detail                                                                                                                                                                                        |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Strict mode**                | `strict: true` in `tsconfig.json`. No implicit `any`, no `strictNullChecks` opt-outs.                                                                                                         |
| **No `any`**                   | Use `unknown` at boundaries and narrow. `as` casts are allowed only where the type is provably correct.                                                                                       |
| **Explicit types**             | Annotate exported function params and return types. Inference is fine for local variables.                                                                                                    |
| **ESM**                        | `package.json` is `"type": "module"`. Source is ESM (`import`/`export`).                                                                                                                      |
| **Module resolution**          | `module`/`moduleResolution` = `ESNext`/`Bundler`; `target`/`lib` = `ES2022`.                                                                                                                  |
| **No import extensions**       | Import specifiers MUST NOT end in `.js`/`.ts`/`.mjs`/`.cjs` (e.g. `import { runCli } from './run-cli'`). Vite/Rolldown resolves extensionless; enforced by ESLint (`no-restricted-imports`).  |
| **Barrels only (cross-layer)** | Import cross-layer via the layer barrel: `@types`, `@utils`, `@core`, `@cli`, `@agents`, `@skills`. No `@/`, no barrel subpaths (enforced by ESLint). Intra-layer imports use relative paths. |

### Path aliases (`tsconfig.json`)

| Alias     | Target                 |
| --------- | ---------------------- |
| `@types`  | `./src/types/index.ts` |
| `@utils`  | `./src/utils/index.ts` |
| `@core`   | `./src/core/index.ts`  |
| `@cli`    | `./src/cli/index.ts`   |
| `@agents` | `./agents/index.ts`    |
| `@skills` | `./skills/index.ts`    |

> Cross-layer imports use these barrels; intra-layer (same layer) imports are relative (e.g. `../transform/parser`). No wildcard (`@/…`, `@utils/…`) aliases — enforced by ESLint (`no-restricted-imports`) and Prettier.

---

## 2. Layering

One-directional dependencies. Each layer may import only from layers above it
in this list:

```
types  →  utils  →  core  →  cli
```

| Layer   | May import               | Notes                                                                             |
| ------- | ------------------------ | --------------------------------------------------------------------------------- |
| `types` | _(nothing internal)_     | Pure types/constants/errors definitions. Never imports `utils`, `core`, or `cli`. |
| `utils` | `types`                  | Low-level primitives: `fs`, `logging`, `errors`. No `core`/`cli`.                 |
| `core`  | `types`, `utils`         | Domain logic: `config`, `sync`, `transform`. No `cli`.                            |
| `cli`   | `types`, `utils`, `core` | Argument parsing, command handlers, help. Top layer.                              |

Violations are import cycles or upward imports and must be rejected in review.

---

## 3. Naming

| Kind                         | Convention          | Example                              |
| ---------------------------- | ------------------- | ------------------------------------ |
| Variables / functions        | `camelCase`         | `syncToTargets`, `targetConfig`      |
| Types / interfaces / classes | `PascalCase`        | `SyncOptions`, `AgenticToolboxError` |
| Constants (module-level)     | `UPPER_SNAKE_CASE`  | `ERROR_CODES`, `FILE_EXTENSION`      |
| Files                        | `kebab-case.ts`     | `run-cli.ts`, `sync-target.ts`       |
| Barrels                      | `index.ts`          | `src/core/index.ts`                  |
| Tests                        | `<subject>.test.ts` | `sync.test.ts`                       |

---

## 4. Error Handling

- **No bare `throw`** of strings or plain `Error`. Throw structured subclasses
  of `AgenticToolboxError` (`ConfigError`, `SyncError`, `TransformError`,
  `ParseError`, `FsError`, `CliError`, `ValidationError`).
- **Canonical codes** live in `ERROR_CODES` (`src/types/errors.ts`). Never
  duplicate string literals; reference code groups (`SyncErrorCode`, etc.).
- Construct with an `ErrorContext` (`code`, `message`, optional `details`,
  `path`, `target`).
- **CLI boundary** returns `CommandResult` (`{ success, exitCode, message?, error? }`)
  instead of throwing across the command layer. Catch at the edge, log, return.

```ts
// Good
throw new SyncError({
  code: SyncErrorCode.SYNC_FILE_WRITE_FAILED,
  message: MESSAGES.writeFailed(path),
  path,
  target,
});
```

---

## 5. Async

- Use `async`/`await`; avoid `.then()` chains and floating promises (`void p`).
- Per-target work is **sequential** by design (see `syncToTargets`); this is
  acceptable and intentional.
- Don't block the event loop with sync I/O in hot paths; sync wrappers exist in
  `utils/fs` for CLI one-shot operations.

---

## 6. File Organization

- **Single responsibility** per file; split by concern (see `utils/` split into
  `fs`, `logging`, `errors`).
- **Barrels are thin** — `index.ts` only `export * from './x.js'`. No logic.
- **Feature-local constants** live next to their feature, not in a global grab-bag.
- Keep type-only modules free of runtime logic (excluded from coverage).

---

## 7. Testing

| Rule            | Detail                                                                                             |
| --------------- | -------------------------------------------------------------------------------------------------- |
| Framework       | **Vitest** (`vitest run`).                                                                         |
| Location        | Co-located: `src/**/*.test.ts`.                                                                    |
| Imports         | Use `@` / `@/…` aliases (configured in `vitest.config.ts`).                                        |
| Build exclusion | Tests are excluded from the build (`tsconfig.json` `exclude: ["**/*.test.ts"]`); Vitest runs them. |
| Coverage gate   | Global 80% lines / functions / branches / statements + per-file floor 60% (`vitest.config.ts`).    |
| Isolation       | Use temp dirs + `afterEach` cleanup; no shared mutable state.                                      |

```bash
npm test             # run once
npm run test:watch   # watch
npm run test:coverage
```

---

## 8. Build

- **Bundler:** Vite (rolldown). Single build emits **both** formats:
  - `dist/esm/*.js` (ESM)
  - `dist/cjs/*.cjs` (CommonJS)
- **Declarations:** `unplugin-dts` emits `.d.mts`/`.d.cts` into each folder.
- **Assets:** `agents/` and `skills/` (`.md` + skill dirs, excluding `.ts` and
  `.DS_Store`) are copied to `dist/` by an inline Vite plugin.
- **Entry points:** `src/index.ts`, `agents/index.ts`, `skills/index.ts`.
- Run `npm run build` (clean + `vite build`); `npm run typecheck` for a
  no-emit check. Do not commit `dist/`.

---

## 9. Commits & PRs

Follow [`CONTRIBUTING.md`](../CONTRIBUTING.md):

- **Conventional Commits:** `<type>(<scope>): <description>`.
- **Branches:** `feat/`, `fix/`, `docs/`, `refactor/` prefixes.
- Reference the tracking issue/PR; keep changes scoped to one concern.
