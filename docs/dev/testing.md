# Testing

Tests use [Vitest](https://vitest.dev/) (config in `vitest.config.ts`).

## Commands

```bash
npm test              # vitest run — single pass (used in CI)
npm run test:watch    # vitest — watch mode
npm run test:coverage # vitest run --coverage (v8 provider)
```

## Coverage

Coverage uses the **v8** provider with **80% thresholds** on lines, functions,
branches, and statements, plus a **per-file floor of 60%** (ratchet up over time)
on `src/**` (see `vitest.config.ts`). Type-only modules (`src/types/*`) and barrel
`index.ts` files are excluded. `npm run test:coverage` fails if any threshold is
not met.

## Where tests live

Tests are colocated with source as `src/**/*.test.ts` (one per logic file), e.g.:

```
src/cli/args/parser/parser.test.ts
src/config/schema/schema.test.ts
src/targets/base-target/base-target.test.ts
src/targets/base-target/frontmatter.test.ts
src/sync/sync-target/sync-target.test.ts
src/sync/sync-orchestrator/sync.test.ts
src/utils/logging/console.test.ts
src/cli/commands/init/init.e2e.test.ts
```

The barrel aliases (`@types`/`@utils`/`@targets`/`@config`/`@sync`/`@cli`) are configured in
`vitest.config.ts`; tests import via directory barrels or `./` relative paths.

> **Note:** tests are **typechecked** (included in `tsconfig.json`) but excluded
> from `.d.ts` emit (`unplugin-dts` `exclude`) and never bundled into `dist/`. They
> run exclusively through Vitest.

## Adding a test

1. Create a file next to the code under test, named `<name>.test.ts`
   (e.g. `src/sync/sync-target/sync-target.test.ts`).
2. Import from `vitest` and write your cases:

   ```ts
   import { describe, expect, it } from 'vitest';
   import { parseArgs } from '@cli';

   describe('parseArgs', () => {
     it('parses the sync subcommand', () => {
       expect(parseArgs(['sync']).command).toBe('sync');
     });
   });
   ```

3. Run `npm test` (or `npm run test:watch` while iterating).
4. Keep coverage above the 80% thresholds — run `npm run test:coverage` before
   finishing.
