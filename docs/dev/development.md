# Development

Local setup, build, and the dev loop for `agentic-toolbox`.

## Prerequisites

- **Node.js >= 20** (`engines.node` is `>=20.0.0`)
- **npm** (ships with Node)

## Install

```bash
npm install
```

## Build

```bash
npm run build
```

`build` runs `clean` → `vite build` (Vite/Rolldown). JS is emitted to
`dist/esm/*.js` (ESM) and `dist/cjs/*.cjs` (CommonJS) with declarations; the
`agents/` and `skills/` assets are copied once into `dist/{agents,skills}` so they
ship with the package.

## Lint & format

```bash
npm run lint          # ESLint (typescript-eslint, type-aware)
npm run lint:fix      # auto-fix safe issues
npm run format        # Prettier --write
npm run format:check  # Prettier --check (used in CI)
```

ESLint (flat config in `eslint.config.mjs`) enforces: no `any`, no import
extensions, barrel-only cross-layer imports, and type-aware rules. typescript-eslint
runs on the **TypeScript 7.1 native backend** (`projectService.EXPERIMENTAL_backend:
'tsgo'`) — the `typescript` package is 6.x only as the classic-API peer, while the
`tsc` you run is **7.1** via `@typescript/native`. Prettier handles formatting
(`.prettierrc`); `eslint-config-prettier` disables conflicting ESLint rules. Both run
in CI (`.github/workflows/validate.yml`).

## Dev loop

```bash
npm run dev
```

`dev` builds and then runs the CLI once against the current directory
(`node dist/esm/index.js sync --verbose`) — handy for quick iteration on the sync
engine and transforms.

## Run the CLI locally

After a build, run the compiled entry point directly:

```bash
node dist/esm/index.js --help
node dist/esm/index.js sync
node dist/esm/index.js validate
```

Or via the package binary name:

```bash
npx agentic-toolbox sync
```

## Project structure

```
src/
  types/    # shared TypeScript types and constants (leaf)
  utils/    # fs, logging, errors
  targets/  # OOP BaseTarget, per-target subclasses, registry, frontmatter Document utilities
  config/   # config loading, schema validation, discovery
  sync/     # sync orchestrator, per-target executor, conflict, selection, merger, manifest
  cli/      # argument parsing, subcommands (sync/validate/diff/init/doctor), help
  index.ts  # entry point (shebang) → dist/esm/index.js
agents/     # agent templates (copied to dist on build)
skills/     # skill definitions (copied to dist on build)
```

The import hierarchy is one-directional: `types` → `utils` → `targets` → `{ config, sync }` → `cli`
(`config` and `sync` are independent peers).
Path aliases (`@types`, `@utils`, `@targets`, `@config`, `@sync`, `@cli`, `@agents`, `@skills`) are configured in `tsconfig.json` (and
mirrored in `vitest.config.ts`) and resolved at build time by Vite.

## Sync after changes

```bash
node dist/esm/index.js sync --verbose
# or, if installed via npm: npx agentic-toolbox
```

This syncs the toolkit's agents and skills to the target directories
configured in `agentic-toolbox.json`.
