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
    rules: {
      // Import hygiene (no resolver required).
      'import-x/no-duplicates': 'error',
      // Command handlers are async by interface contract even when synchronous.
      '@typescript-eslint/require-await': 'off',
      // No file extensions in import specifiers (bundler resolution) + barrels
      // only (no `@/` and no subpath of a barrel alias).
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/*', '@{types,utils,core,cli,agents,skills}/*'],
              message:
                'Import from the barrel (@types/@utils/@core/@cli/@agents/@skills) or use a relative path — no `@/` or barrel subpaths.',
            },
            {
              regex: '\\.(js|mjs|cjs|ts|tsx)$',
              message: 'Do not use file extensions in import specifiers.',
            },
          ],
        },
      ],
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
