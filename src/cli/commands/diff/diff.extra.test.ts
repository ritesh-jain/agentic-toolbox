import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { diffCommand } from './diff';
import { DEFAULT_CONFIG_NAME } from '@utils';
import type { DiffArgs } from '@types';

let originalCwd: string;
let tempDir: string;
beforeEach(() => {
  originalCwd = process.cwd();
  tempDir = realpathSync(mkdtempSync(join(tmpdir(), 'atx-diff-extra-')));
  process.chdir(tempDir);
});
afterEach(() => {
  process.chdir(originalCwd);
  rmSync(tempDir, { recursive: true, force: true });
});
const wc = (t: string[]): void =>
  writeFileSync(
    join(tempDir, DEFAULT_CONFIG_NAME),
    JSON.stringify({ targets: t }, null, 2),
    'utf8',
  );

describe('diffCommand extra branches', () => {
  it('verbose printDiff: old-undefined (target longer) and new-undefined (toolkit longer)', async () => {
    wc(['agents']);
    const ta = join(tempDir, '.agents', 'agents');
    mkdirSync(ta, { recursive: true });
    writeFileSync(join(ta, 'longer-target.md'), 'a\nb\nc\n');
    writeFileSync(join(ta, 'longer-toolkit.md'), 'a\n');
    mkdirSync(join(tempDir, 'agents'), { recursive: true });
    writeFileSync(join(tempDir, 'agents', 'longer-target.md'), 'a\n');
    writeFileSync(join(tempDir, 'agents', 'longer-toolkit.md'), 'a\nb\nc\n');
    expect((await diffCommand({ verbose: true } satisfies DiffArgs)).success).toBe(true);
  });

  it('unchanged agent (=) and skill present (=)', async () => {
    wc(['agents']);
    const ta = join(tempDir, '.agents', 'agents');
    mkdirSync(ta, { recursive: true });
    writeFileSync(join(ta, 'same.md'), '# Same\n');
    mkdirSync(join(tempDir, 'agents'), { recursive: true });
    writeFileSync(join(tempDir, 'agents', 'same.md'), '# Same\n');
    mkdirSync(join(tempDir, 'skills', 's'), { recursive: true });
    mkdirSync(join(tempDir, '.agents', 'skills', 's'), { recursive: true });
    expect((await diffCommand({} satisfies DiffArgs)).success).toBe(true);
  });
});
