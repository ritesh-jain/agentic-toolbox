import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'url';

export default defineConfig({
  resolve: {
    alias: [
      // Wildcard deep-file aliases (must precede the exact barrel finds below;
      // a string find would prefix-match `@core/...` onto the barrel file).
      {
        find: /^@agents\/(.*)$/,
        replacement: fileURLToPath(new URL('./agents/$1', import.meta.url)),
      },
      {
        find: /^@skills\/(.*)$/,
        replacement: fileURLToPath(new URL('./skills/$1', import.meta.url)),
      },
      {
        find: /^@types\/(.*)$/,
        replacement: fileURLToPath(new URL('./src/types/$1', import.meta.url)),
      },
      {
        find: /^@targets\/(.*)$/,
        replacement: fileURLToPath(new URL('./src/targets/$1', import.meta.url)),
      },
      {
        find: /^@config\/(.*)$/,
        replacement: fileURLToPath(new URL('./src/config/$1', import.meta.url)),
      },
      {
        find: /^@sync\/(.*)$/,
        replacement: fileURLToPath(new URL('./src/sync/$1', import.meta.url)),
      },
      {
        find: /^@transform\/(.*)$/,
        replacement: fileURLToPath(new URL('./src/transform/$1', import.meta.url)),
      },
      {
        find: /^@utils\/(.*)$/,
        replacement: fileURLToPath(new URL('./src/utils/$1', import.meta.url)),
      },
      {
        find: /^@cli\/(.*)$/,
        replacement: fileURLToPath(new URL('./src/cli/$1', import.meta.url)),
      },
      {
        find: '@agents',
        replacement: fileURLToPath(new URL('./agents/index.ts', import.meta.url)),
      },
      {
        find: '@skills',
        replacement: fileURLToPath(new URL('./skills/index.ts', import.meta.url)),
      },
      {
        find: '@types',
        replacement: fileURLToPath(new URL('./src/types/index.ts', import.meta.url)),
      },
      {
        find: '@targets',
        replacement: fileURLToPath(new URL('./src/targets/index.ts', import.meta.url)),
      },
      {
        find: '@config',
        replacement: fileURLToPath(new URL('./src/config/index.ts', import.meta.url)),
      },
      {
        find: '@sync',
        replacement: fileURLToPath(new URL('./src/sync/index.ts', import.meta.url)),
      },
      {
        find: '@transform',
        replacement: fileURLToPath(new URL('./src/transform/index.ts', import.meta.url)),
      },
      {
        find: '@utils',
        replacement: fileURLToPath(new URL('./src/utils/index.ts', import.meta.url)),
      },
      { find: '@cli', replacement: fileURLToPath(new URL('./src/cli/index.ts', import.meta.url)) },
    ],
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      // Type-only modules and barrel re-exports have no executable logic to test.
      exclude: [
        'node_modules/**',
        'dist/**',
        '**/*.test.ts',
        '**/*.d.ts',
        'vite.config.ts',
        'vitest.config.ts',
        'agents/index.ts',
        'skills/index.ts',
        'src/**/index.ts',
        'src/types/*',
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
        // Per-file floor (ratchet up over time); type-only + barrels excluded below.
        'src/**': {
          lines: 60,
          functions: 60,
          branches: 60,
          statements: 60,
        },
      },
    },
  },
});
