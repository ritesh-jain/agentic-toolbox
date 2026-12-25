// @ts-check
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';
import importX from 'eslint-plugin-import-x';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

// Flat config (ESLint 10). typescript-eslint runs on the TS6 API (see the
// `typescript` npm alias in package.json); the `tsc` binary stays TS7.
export default defineConfig([
  globalIgnores(['dist/**', 'node_modules/**', 'coverage/**', '**/*.d.ts']),

  js.configs.recommended,

  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: {
        // TypeScript 7.1 native backend (typescript-eslint #12803): type info is
        // computed by the native `tsgo` program over IPC. `typescript` (6.x) is
        // only the classic-API peer; the compiler is `@typescript/native` (7.1).
        projectService: { EXPERIMENTAL_backend: 'tsgo' },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { 'import-x': importX },
    settings: {
      // Resolve tsconfig path aliases (@core/*, @utils/*, …) so import-x
      // rules (zones, no-cycle) see through alias specifiers, not just
      // relative ones.
      'import-x/resolver': {
        typescript: { project: './tsconfig.json' },
      },
    },
    rules: {
      // Import hygiene (no resolver required).
      'import-x/no-duplicates': 'error',
      // Command handlers are async by interface contract even when synchronous.
      '@typescript-eslint/require-await': 'off',
      // No file extensions in import specifiers (bundler resolution); only the
      // undefined `@/` alias is banned — `@core/*` etc. wildcard deep-file
      // aliases are allowed (direction is governed by the zones below).
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/*'],
              message:
                'Unknown alias `@/…`. Use a barrel (@types/@utils/@core/@cli/@agents/@skills), a wildcard deep-file alias (@core/…, @utils/…), or a relative path.',
            },
            {
              regex: '\\.(js|mjs|cjs|ts|tsx)$',
              message: 'Do not use file extensions in import specifiers.',
            },
          ],
        },
      ],
      // Layering (ADR-0001): types → utils → core → cli, with the repo-root
      // agents/skills inventories as tier-0 leaves (importable by cli only,
      // importing nothing from src). Per import-x semantics, `target` is the
      // importing files' zone and `from` the forbidden import origins;
      // enforced on resolved paths for alias and relative specifiers alike.
      'import-x/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './src/types',
              from: ['./src/utils', './src/core', './src/cli', './agents', './skills'],
              message: 'types is a leaf: it may only import types (and packages).',
            },
            {
              target: './src/utils',
              from: ['./src/core', './src/cli', './agents', './skills'],
              message:
                'utils may only import types and utils (layering: types → utils → core → cli).',
            },
            {
              target: './src/core',
              from: ['./src/cli', './agents', './skills'],
              message:
                'core may only import types, utils, and core (layering: types → utils → core → cli).',
            },
            {
              target: './agents',
              from: ['./src', './skills'],
              message: '@agents is a tier-0 leaf inventory: it must not import from src or skills.',
            },
            {
              target: './skills',
              from: ['./src', './agents'],
              message: '@skills is a tier-0 leaf inventory: it must not import from src or agents.',
            },
          ],
        },
      ],
      // NOTE: import-x/no-cycle proved non-functional in this environment
      // (silent on a deliberate 2-cycle probe), so cycle gating is done by
      // madge instead — see the `check:cycles` npm script (tsconfig-aware,
      // catches alias + relative cycles) wired into .husky/pre-commit.
      // Zones above already make cross-layer cycles structurally impossible.
    },
  },

  {
    // Tests may use casts/fixtures that trip type-aware rules.
    files: ['**/*.test.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  },

  // Prettier must be last (turns off conflicting formatting rules).
  prettier,
]);
