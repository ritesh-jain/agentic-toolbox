import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { diffCommand } from './diff.js';
import { DEFAULT_CONFIG_NAME } from '@/utils/fs/paths.js';
import type { DiffArgs } from '@/types/index.js';

let originalCwd: string;
let tempDir: string;
beforeEach(() => {
  originalCwd = process.cwd();
  tempDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'atx-diff-')));
  process.chdir(tempDir);
});
afterEach(() => {
  process.chdir(originalCwd);
  fs.rmSync(tempDir, { recursive: true, force: true });
});
const writeConfig = (t: string[]): void =>
  fs.writeFileSync(path.join(tempDir, DEFAULT_CONFIG_NAME), JSON.stringify({ targets: t }, null, 2), 'utf8');

describe('diffCommand', () => {
  it('detects a modified project agent (verbose prints diff)', async () => {
    writeConfig(['agents']);
    fs.mkdirSync(path.join(tempDir, '.agents', 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, '.agents', 'agents', 'x.md'), '# Old\n', 'utf8');
    fs.mkdirSync(path.join(tempDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'agents', 'x.md'), '# New\n', 'utf8');
    expect((await diffCommand({ verbose: true } satisfies DiffArgs)).success).toBe(true);
  });

  it('reports a new project agent (+)', async () => {
    writeConfig(['agents']);
    fs.mkdirSync(path.join(tempDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'agents', 'fresh.md'), '# Fresh\n', 'utf8');
    expect((await diffCommand({} satisfies DiffArgs)).success).toBe(true);
  });

  it('reports a project skill present (M) vs new (+)', async () => {
    writeConfig(['agents']);
    fs.mkdirSync(path.join(tempDir, 'skills', 's'), { recursive: true });
    fs.mkdirSync(path.join(tempDir, '.agents', 'skills', 's'), { recursive: true });
    expect((await diffCommand({} satisfies DiffArgs)).success).toBe(true);
  });

  it('falls back to discovery with no config', async () => {
    expect((await diffCommand({ targets: ['agents'] } satisfies DiffArgs)).success).toBe(true);
  });

  it('verbose printDiff old/new undefined branches', async () => {
    writeConfig(['agents']);
    const ta = path.join(tempDir, '.agents', 'agents');
    fs.mkdirSync(ta, { recursive: true });
    fs.writeFileSync(path.join(ta, 'longer-target.md'), 'a\nb\nc\n');
    fs.writeFileSync(path.join(ta, 'longer-toolkit.md'), 'a\n');
    fs.mkdirSync(path.join(tempDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'agents', 'longer-target.md'), 'a\n');
    fs.writeFileSync(path.join(tempDir, 'agents', 'longer-toolkit.md'), 'a\nb\nc\n');
    expect((await diffCommand({ verbose: true } satisfies DiffArgs)).success).toBe(true);
  });

  it('unchanged agent (=) and skill present (=)', async () => {
    writeConfig(['agents']);
    fs.mkdirSync(path.join(tempDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'agents', 'same.md'), '# Same\n');
    fs.mkdirSync(path.join(tempDir, '.agents', 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, '.agents', 'agents', 'same.md'), '# Same\n');
    fs.mkdirSync(path.join(tempDir, 'skills', 's'), { recursive: true });
    fs.mkdirSync(path.join(tempDir, '.agents', 'skills', 's'), { recursive: true });
    expect((await diffCommand({} satisfies DiffArgs)).success).toBe(true);
  });
});