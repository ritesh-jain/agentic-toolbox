// @ts-check
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';
import importX from 'eslint-plugin-import-x';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import fs from 'node:fs';
import path from 'node:path';

// Inline rule: bans '../' relative imports. Checks the raw import specifier
// string, not the resolved path, so '@types', '@core', etc. aliases are
// never flagged. Same-directory ('./…') and '@' aliases pass through.
const noRelativeParentImportRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'disallow relative imports that go up parent directories',
    },
    schema: [],
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (source.startsWith('../')) {
          context.report({
            node,
            message:
              context.options[0]?.message ||
              'Use @-prefixed path aliases or ./-relative imports instead of ../',
          });
        }
      },
    };
  },
};

// Inline rule: all '@' alias imports must resolve to a directory barrel
// (index.ts), never directly to a source .ts file. Uses tsconfig.json paths
// for resolution so arbitrary nesting depth works (e.g. @core/sync/targets).
const tsconfigPaths = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, 'tsconfig.json'), 'utf8'),
).compilerOptions.paths;

function resolveAliasSpecifier(source) {
  if (tsconfigPaths[source]) {
    // Exact aliases map to barrel files (e.g. "@types": ["./src/types/index.ts"]).
    // Resolve to the containing directory so the barrel check works uniformly.
    const target = tsconfigPaths[source][0].replace(/\.ts$/, '');
    return path.resolve(import.meta.dirname, target);
  }
  const wildcardKeys = Object.keys(tsconfigPaths)
    .filter((key) => key.endsWith('/*'))
    .sort((a, b) => b.length - a.length);
  for (const key of wildcardKeys) {
    const prefix = key.slice(0, -1);
    if (source.startsWith(prefix)) {
      const rest = source.slice(prefix.length);
      return path.resolve(import.meta.dirname, tsconfigPaths[key][0].replace('*', rest));
    }
  }
  return null;
}

const barrelOnlyAliasImportsRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'require @ alias imports to resolve to a directory index.ts barrel',
    },
    schema: [],
    messages: {
      notBarrel:
        'Import "{{source}}" must resolve to a directory barrel (index.ts), not a source file.',
    },
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (typeof source !== 'string' || !source.startsWith('@') || source.endsWith('/index')) {
          if (typeof source === 'string' && source.startsWith('@') && source.endsWith('/index')) {
            context.report({ node: node.source, messageId: 'notBarrel', data: { source } });
          }
          return;
        }
        const resolved = resolveAliasSpecifier(source);
        if (!resolved) return;
        const resolvedFile = `${resolved}.ts`;
        if (fs.existsSync(resolvedFile)) {
          if (path.basename(resolvedFile) === 'index.ts') return; // exact root barrel, e.g. @core
          context.report({ node: node.source, messageId: 'notBarrel', data: { source } });
          return;
        }
        if (!fs.existsSync(path.join(resolved, 'index.ts'))) {
          context.report({ node: node.source, messageId: 'notBarrel', data: { source } });
        }
      },
    };
  },
};

// Inline rule: ban namespace imports (`import * as x from '...'`) so every
// import lists the exact named bindings it uses.
const noNamespaceImportsRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'disallow namespace imports; use explicit named imports',
    },
    schema: [],
    messages: {
      namespaceImport:
        'Namespace imports are banned; import only the named bindings you use from "{{source}}".',
    },
  },
  create(context) {
    return {
      ImportNamespaceSpecifier(node) {
        const declaration = node.parent;
        context.report({
          node,
          messageId: 'namespaceImport',
          data: { source: declaration?.source?.value ?? '' },
        });
      },
    };
  },
};

// Inline rule: ban `export * from ...` so every barrel is a finite named whitelist.
const noStarExportsRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'disallow star exports; use explicit named exports',
    },
    schema: [],
    messages: {
      starExport: 'Use explicit named exports instead of "export * from \'{{source}}\'".',
    },
  },
  create(context) {
    return {
      ExportAllDeclaration(node) {
        context.report({
          node,
          messageId: 'starExport',
          data: { source: node.source.value },
        });
      },
    };
  },
};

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
    plugins: {
      'import-x': importX,
      local: {
        rules: {
          'no-relative-parent-imports': noRelativeParentImportRule,
          'barrel-only-alias-imports': barrelOnlyAliasImportsRule,
          'no-namespace-imports': noNamespaceImportsRule,
          'no-star-exports': noStarExportsRule,
        },
      },
    },
    settings: {
      // Resolve tsconfig path aliases (@targets/*, @config/*, @sync/*, @transform/*, @utils/*, …)
      // so import-x rules (zones, no-cycle) see through alias specifiers, not just
      // relative ones.
      'import-x/resolver': {
        typescript: { project: './tsconfig.json' },
      },
    },
    rules: {
      // All imports must start with '@' (alias) or './' (same-directory
      // relative). Bare package imports (fs, path, yaml, vitest, …) are
      // allowed. Going up directories ('../…') is banned — deep lateral
      // imports must use '@' aliases instead.
      'import-x/no-duplicates': 'error',
      // Command handlers are async by interface contract even when synchronous.
      '@typescript-eslint/require-await': 'off',
      // Inline rule: bans '../' relative imports. Checks the raw import
      // specifier string, not the resolved path, so '@types', '@core', etc.
      // aliases are never flagged. Same-directory ('./…') and '@' aliases
      // pass through.
      'local/no-relative-parent-imports': 'error',
      // Inline rules: all '@' imports must resolve to a directory index.ts
      // barrel; export * from is banned so barrels are explicit whitelists.
      'local/barrel-only-alias-imports': 'error',
      'local/no-namespace-imports': 'error',
      'local/no-star-exports': 'error',
      // Layering (ADR-0001): types → utils → targets → { config, sync } → cli
      // agents/skills inventories as tier-0 leaves (importable by cli only,
      // importing nothing from src). Per import-x semantics, `target` is the
      // importing files' zone and `from` the forbidden import origins;
      // enforced on resolved relative paths for alias and relative specifiers alike.
      // (Alias specifiers are not resolved by import-x for zone checking, so
      // cross-layer alias imports — which all flow downward — are not caught
      // here; madge --circular covers cycle detection for alias edges.)
      //
      // Least privilege: zones only exist for layers that actually import from
      // other layers. For each target, `from` lists every layer it does NOT
      // import from — anything not explicitly allowed is forbidden.
      //
      // types/agents/skills import nothing from src, so everything in src is
      // forbidden for them. cli imports from everything below, so nothing is
      // forbidden and it needs no zone.
      'import-x/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './src/types',
              from: [
                './src/utils',
                './src/targets',
                './src/config',
                './src/sync',
                './src/transform',
                './src/cli',
                './agents',
                './skills',
              ],
              message: 'types is a leaf layer: it may only import from types (and packages).',
            },
            {
              target: './src/utils',
              from: [
                './src/targets',
                './src/config',
                './src/sync',
                './src/transform',
                './src/cli',
                './agents',
                './skills',
              ],
              message:
                'utils may only import from types (layering: types → utils → targets → config/sync → cli).',
            },
            {
              target: './src/targets',
              from: ['./src/config', './src/sync', './src/cli', './agents', './skills'],
              message:
                'targets may import from types and utils; transform is temporarily allowed until absorbed into base-target (commit T13).',
            },
            {
              target: './src/config',
              from: ['./src/sync', './src/cli', './agents', './skills'],
              message:
                'config may only import from types, utils and targets (config and sync are independent peers).',
            },
            {
              target: './src/sync',
              from: ['./src/config', './src/cli', './agents', './skills'],
              message:
                'sync may only import from types, utils and targets (config and sync are independent peers).',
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
