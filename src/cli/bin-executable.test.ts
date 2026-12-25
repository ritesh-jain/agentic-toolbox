// Guard: the published bin entry must be executable, otherwise the installed
// `agentic-toolbox` bin symlink fails with "Permission denied". The build marks
// it +x (see the chmodBin plugin in vite.config.ts); this test catches a
// regression whenever a build artifact is present. Skips when dist/ is absent
// (e.g. a fresh checkout before the first build).
import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const binPath = resolve(import.meta.dirname, '../../dist/esm/index.js');

describe('published bin is executable', () => {
  it.skipIf(!existsSync(binPath))('dist/esm/index.js has an executable bit', () => {
    expect(statSync(binPath).mode & 0o111).not.toBe(0);
  });
});
