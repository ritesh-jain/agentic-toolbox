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
branches, and statements (see `vitest.config.ts`). `npm run test:coverage` fails
if any threshold is not met.

## Where tests live

Tests are colocated with source as `src/**/*.test.ts`, e.g.:

```
src/smoke.test.ts
src/cli/args/args.test.ts
src/core/config/config.test.ts
src/core/sync/sync.test.ts
src/core/sync/sync.integration.test.ts
src/core/transform/transform.test.ts
src/utils/logging/console.test.ts
```

The `@` alias (→ `src/`) is configured in `vitest.config.ts`, so tests import
via `@/...` just like the source.

> **Note:** `tsconfig.json` excludes `**/*.test.ts` from the build — tests are
> **not** compiled into `dist/`. They run exclusively through Vitest.

## Adding a test

1. Create a file next to the code under test, named `<name>.test.ts`
   (e.g. `src/core/sync/engine.test.ts`).
2. Import from `vitest` and write your cases:

   ```ts
   import { describe, expect, it } from 'vitest';
   import { parseArgs } from '@/cli/args/parser.js';

   describe('parseArgs', () => {
     it('parses the sync subcommand', () => {
       expect(parseArgs(['sync']).command).toBe('sync');
     });
   });
   ```

3. Run `npm test` (or `npm run test:watch` while iterating).
4. Keep coverage above the 80% thresholds — run `npm run test:coverage` before
   finishing.