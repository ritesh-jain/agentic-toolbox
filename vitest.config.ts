import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'url';

export default defineConfig({
  resolve: {
    alias: [
      { find: '@agents', replacement: fileURLToPath(new URL('./agents/index.ts', import.meta.url)) },
      { find: '@skills', replacement: fileURLToPath(new URL('./skills/index.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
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
        'src/types/cli.ts',
        'src/types/config.ts',
        'src/types/sync.ts',
        'src/types/transform.ts',
        'src/utils/logging/levels.ts',
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
});