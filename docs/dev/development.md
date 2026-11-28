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
  cli/      # argument parsing, subcommands (sync/validate/diff/init/doctor), help
  core/     # sync engine, transform pipeline, config loading
  types/    # shared TypeScript types and constants
  utils/    # fs, logging, errors
  index.ts  # entry point (shebang) → dist/esm/index.js
agents/     # agent templates (copied to dist on build)
skills/     # skill definitions (copied to dist on build)
```

The import hierarchy is one-directional: `types` → `utils` → `core` → `cli`.
Path aliases (`@/`, `@agents`, `@skills`) are configured in `tsconfig.json` (and
mirrored in `vitest.config.ts`) and resolved at build time by Vite.

## Sync after changes

```bash
node dist/esm/index.js sync --verbose
# or, if installed via npm: npx agentic-toolbox
```

This syncs the toolkit's agents and skills to the target directories
configured in `agentic-toolbox.json`.