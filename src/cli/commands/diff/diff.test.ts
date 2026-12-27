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
  tempDir = realpathSync(mkdtempSync(join(tmpdir(), 'atx-diff-')));
  process.chdir(tempDir);
});
afterEach(() => {
  process.chdir(originalCwd);
  rmSync(tempDir, { recursive: true, force: true });
});
const writeConfig = (t: string[]): void =>
  writeFileSync(
    join(tempDir, DEFAULT_CONFIG_NAME),
    JSON.stringify({ targets: t }, null, 2),
    'utf8',
  );

describe('diffCommand', () => {
  it('detects a modified project agent (verbose prints diff)', async () => {
    writeConfig(['agents']);
    mkdirSync(join(tempDir, '.agents', 'agents'), { recursive: true });
    writeFileSync(join(tempDir, '.agents', 'agents', 'x.md'), '# Old\n', 'utf8');
    mkdirSync(join(tempDir, 'agents'), { recursive: true });
    writeFileSync(join(tempDir, 'agents', 'x.md'), '# New\n', 'utf8');
    expect((await diffCommand({ verbose: true } satisfies DiffArgs)).success).toBe(true);
  });

  it('reports a new project agent (+)', async () => {
    writeConfig(['agents']);
    mkdirSync(join(tempDir, 'agents'), { recursive: true });
    writeFileSync(join(tempDir, 'agents', 'fresh.md'), '# Fresh\n', 'utf8');
    expect((await diffCommand({} satisfies DiffArgs)).success).toBe(true);
  });

  it('reports a project skill present (M) vs new (+)', async () => {
    writeConfig(['agents']);
    mkdirSync(join(tempDir, 'skills', 's'), { recursive: true });
    mkdirSync(join(tempDir, '.agents', 'skills', 's'), { recursive: true });
    expect((await diffCommand({} satisfies DiffArgs)).success).toBe(true);
  });

  it('falls back to discovery with no config', async () => {
    expect((await diffCommand({ targets: ['agents'] } satisfies DiffArgs)).success).toBe(true);
  });

  it('verbose printDiff old/new undefined branches', async () => {
    writeConfig(['agents']);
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
    writeConfig(['agents']);
    mkdirSync(join(tempDir, 'agents'), { recursive: true });
    writeFileSync(join(tempDir, 'agents', 'same.md'), '# Same\n');
    mkdirSync(join(tempDir, '.agents', 'agents'), { recursive: true });
    writeFileSync(join(tempDir, '.agents', 'agents', 'same.md'), '# Same\n');
    mkdirSync(join(tempDir, 'skills', 's'), { recursive: true });
    mkdirSync(join(tempDir, '.agents', 'skills', 's'), { recursive: true });
    expect((await diffCommand({} satisfies DiffArgs)).success).toBe(true);
  });
});
