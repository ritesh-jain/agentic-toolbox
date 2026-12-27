# Coding Standards

Formal, concise standards for `src/` in `agentic-toolbox`. Grounded in the
current `tsconfig.json`, `package.json`, `vite.config.ts`, `vitest.config.ts`,
and existing source layout. New code must conform.

---

## 1. TypeScript & Modules

| Rule                             | Detail                                                                                                                                                                                                                                  |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Strict mode**                  | `strict: true` in `tsconfig.json`. No implicit `any`, no `strictNullChecks` opt-outs.                                                                                                                                                   |
| **No `any`**                     | Use `unknown` at boundaries and narrow. `as` casts are allowed only where the type is provably correct.                                                                                                                                 |
| **Explicit types**               | Annotate exported function params and return types. Inference is fine for local variables.                                                                                                                                              |
| **ESM**                          | `package.json` is `"type": "module"`. Source is ESM (`import`/`export`).                                                                                                                                                                |
| **Module resolution**            | `module`/`moduleResolution` = `ESNext`/`Bundler`; `target`/`lib` = `ES2022`.                                                                                                                                                            |
| **No import extensions**         | Import specifiers MUST NOT end in `.js`/`.ts`/`.mjs`/`.cjs` (e.g. `import { runCli } from './run-cli'`). Vite/Rolldown resolves extensionless; enforced by ESLint (`no-restricted-imports`).                                            |
| **Barrels only for `@` imports** | Every `@` alias import resolves to a directory `index.ts` barrel with explicit named exports. Same-directory `./…` relative imports allowed; `../…`, `export * from`, and `import * as` are banned (inline ESLint rules under `local`). |

### Path aliases (`tsconfig.json`)

| Alias      | Target                   |
| ---------- | ------------------------ |
| `@types`   | `./src/types/index.ts`   |
| `@utils`   | `./src/utils/index.ts`   |
| `@targets` | `./src/targets/index.ts` |
| `@config`  | `./src/config/index.ts`  |
| `@sync`    | `./src/sync/index.ts`    |
| `@cli`     | `./src/cli/index.ts`     |
| `@agents`  | `./agents/index.ts`      |
| `@skills`  | `./skills/index.ts`      |

> Wildcard forms (`@targets/*`, `@utils/*`, …) resolve to directory barrels too.
> No `@/` aliases, no `.js`/`.ts` extensions, no namespace imports
> (`import * as fs from 'fs'` → `import { existsSync } from 'fs'`).

---

## 2. Layering

One-directional dependencies. Each layer may import only from layers above it
in this list:

```
types  →  utils  →  targets  →  { config, sync }  →  cli
```

(`config` and `sync` are independent peers.)

| Layer            | May import                  | Notes                                                                                     |
| ---------------- | --------------------------- | ----------------------------------------------------------------------------------------- |
| `types`          | _(nothing internal)_        | Pure type contracts/constants. Never imports `utils`, `targets`, `config`, `sync`, `cli`. |
| `utils`          | `types`                     | Low-level primitives: `fs`, `logging`, `errors`.                                          |
| `targets`        | `types`, `utils`            | OOP target classes, registry, frontmatter transform, layout/discovery markers.            |
| `config`, `sync` | `types`, `utils`, `targets` | Independent peers; never import each other.                                               |
| `cli`            | all lower domains           | Argument parsing, command handlers, help. Top layer.                                      |

Violations are import cycles or upward imports and must be rejected in review.

---

## 3. Naming

| Kind                         | Convention          | Example                              |
| ---------------------------- | ------------------- | ------------------------------------ |
| Variables / functions        | `camelCase`         | `syncToTargets`, `targetConfig`      |
| Types / interfaces / classes | `PascalCase`        | `SyncOptions`, `AgenticToolboxError` |
| Constants (module-level)     | `UPPER_SNAKE_CASE`  | `ERROR_CODES`, `FILE_EXTENSION`      |
| Files                        | `kebab-case.ts`     | `run-cli.ts`, `sync-target.ts`       |
| Barrels                      | `index.ts`          | `src/targets/index.ts`               |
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
- **Barrels are thin** — `index.ts` only re-exports explicit named symbols
  (`export { x } from './x'`); no logic, no `export * from`. Registry barrels
  (e.g. `src/targets/index.ts`) may hold their registry table.
- **Feature-local constants** live next to their feature, not in a global grab-bag.
- Keep type-only modules free of runtime logic (excluded from coverage).

---

## 7. Testing

| Rule            | Detail                                                                                                                                                     |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework       | **Vitest** (`vitest run`).                                                                                                                                 |
| Location        | Co-located: `src/**/*.test.ts`.                                                                                                                            |
| Imports         | Use directory barrels (`@types`/`@utils`/`@targets`/`@config`/`@sync`/`@cli`) or `./` relative paths — no `../`, no `@/`, no extensions, no `import * as`. |
| Build exclusion | Tests are typechecked but excluded from `.d.ts` emit (`unplugin-dts` `exclude`); never bundled.                                                            |
| Coverage gate   | Global 80% lines / functions / branches / statements + per-file floor 60% (`vitest.config.ts`).                                                            |
| Isolation       | Use temp dirs + `afterEach` cleanup; no shared mutable state.                                                                                              |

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
