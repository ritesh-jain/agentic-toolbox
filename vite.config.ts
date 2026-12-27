import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'node:path';
import { chmodSync, cpSync, statSync } from 'node:fs';
import dts from 'unplugin-dts/vite';

// Copy agents/ and skills/ content (.md + skill dirs) into dist/ ONCE,
// shared by both the ESM and CJS builds (they reference it one level up).
// Excludes the .ts inventory barrels (Vite compiles those to .js) and .DS_Store.
// Kept as an inline plugin so it lives in config (no separate copy script).
function copyAssets(): Plugin {
  const copy = (src: string, dest: string): void => {
    cpSync(src, dest, {
      recursive: true,
      filter: (source) => !source.endsWith('.ts') && !source.endsWith('.DS_Store'),
    });
  };
  return {
    name: 'agentic-toolbox:copy-assets',
    closeBundle() {
      for (const src of ['agents', 'skills']) {
        copy(src, `dist/${src}`);
      }
    },
  };
}

// Mark the published bin entry executable. npm preserves the file mode on
// install, so without +x the `agentic-toolbox` bin symlink fails with
// "Permission denied". Runs in closeBundle (after the bundle is written) and
// verifies the bit is set, failing the build if not.
function chmodBin(): Plugin {
  const binRel = 'dist/esm/index.js';
  return {
    name: 'agentic-toolbox:chmod-bin',
    closeBundle() {
      const binPath = resolve(import.meta.dirname, binRel);
      chmodSync(binPath, 0o755);
      const mode = statSync(binPath).mode;
      if ((mode & 0o111) === 0) {
        throw new Error(`Failed to mark ${binRel} executable (mode ${mode.toString(8)})`);
      }
    },
  };
}

// Single Vite build that emits BOTH module formats into segregated folders:
//   dist/esm/*.js   (ESM)
//   dist/cjs/*.cjs  (CommonJS)
// Type declarations are emitted separately via `tsc --emitDeclarationOnly`
// (see the build:types script).
const entries = {
  index: resolve(import.meta.dirname, 'src/index.ts'),
  'agents/index': resolve(import.meta.dirname, 'agents/index.ts'),
  'skills/index': resolve(import.meta.dirname, 'skills/index.ts'),
};

const external = [
  'yaml',
  '@inquirer/prompts',
  /^node:/,
  'fs',
  'path',
  'url',
  'crypto',
  'os',
  'module',
];

export default defineConfig({
  plugins: [
    dts({
      entryRoot: 'src',
      include: ['src/**/*'],
      exclude: ['**/*.test.ts'],
      outDirs: [
        { dir: 'dist/esm', moduleFormat: 'esm' },
        { dir: 'dist/cjs', moduleFormat: 'cjs' },
      ],
    }),
    copyAssets(),
    chmodBin(),
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: false,
    sourcemap: true,
    rolldownOptions: {
      input: entries,
      external,
      output: [
        { format: 'es', dir: 'dist/esm', entryFileNames: '[name].js' },
        { format: 'cjs', dir: 'dist/cjs', entryFileNames: '[name].cjs' },
      ],
    },
  },
});
