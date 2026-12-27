import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { doctorCommand } from './doctor';
import { DEFAULT_CONFIG_NAME } from '@utils';
import type { CliArgs } from '@types';

let originalCwd: string;
let tempDir: string;
beforeEach(() => {
  originalCwd = process.cwd();
  tempDir = mkdtempSync(join(tmpdir(), 'atx-doctor-'));
  process.chdir(tempDir);
});
afterEach(() => {
  process.chdir(originalCwd);
  rmSync(tempDir, { recursive: true, force: true });
});
const writeConfig = (): void =>
  writeFileSync(
    join(tempDir, DEFAULT_CONFIG_NAME),
    JSON.stringify({ targets: ['agents'] }, null, 2),
    'utf8',
  );

describe('doctorCommand', () => {
  it('reports not-present when the target dir is absent', async () => {
    writeConfig();
    const r = await doctorCommand({} satisfies CliArgs);
    expect(r.success).toBe(true);
    expect(existsSync(join(tempDir, '.agents'))).toBe(false);
  });

  it('reports managed entries and warns on foreign ones (read-only)', async () => {
    writeConfig();
    mkdirSync(join(tempDir, 'agents'), { recursive: true });
    writeFileSync(join(tempDir, 'agents', 'foo.md'), '# Foo\n', 'utf8');
    mkdirSync(join(tempDir, 'skills', 's'), { recursive: true });
    const ta = join(tempDir, '.agents', 'agents');
    mkdirSync(ta, { recursive: true });
    writeFileSync(join(ta, 'foo.md'), '# Foo\n', 'utf8');
    writeFileSync(join(ta, 'foreign.md'), '# Foreign\n', 'utf8');
    const ts = join(tempDir, '.agents', 'skills');
    mkdirSync(join(ts, 's'), { recursive: true });
    mkdirSync(join(ts, 'foreigndir'), { recursive: true });
    const r = await doctorCommand({ targets: ['agents'] } satisfies CliArgs);
    expect(r.success).toBe(true);
    expect(existsSync(join(ta, 'foreign.md'))).toBe(true);
  });

  it('reports agents present but skills absent', async () => {
    writeConfig();
    mkdirSync(join(tempDir, 'agents'), { recursive: true });
    writeFileSync(join(tempDir, 'agents', 'foo.md'), '# Foo\n', 'utf8');
    const ta = join(tempDir, '.agents', 'agents');
    mkdirSync(ta, { recursive: true });
    writeFileSync(join(ta, 'foo.md'), '# Foo\n', 'utf8');
    expect((await doctorCommand({} satisfies CliArgs)).success).toBe(true);
    expect(existsSync(join(tempDir, '.agents', 'skills'))).toBe(false);
  });
});
