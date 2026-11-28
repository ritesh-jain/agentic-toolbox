import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { doctorCommand } from './doctor.js';
import { DEFAULT_CONFIG_NAME } from '@/utils/fs/paths.js';
import type { CliArgs } from '@/types/index.js';

let originalCwd: string;
let tempDir: string;
beforeEach(() => {
  originalCwd = process.cwd();
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atx-doctor-'));
  process.chdir(tempDir);
});
afterEach(() => {
  process.chdir(originalCwd);
  fs.rmSync(tempDir, { recursive: true, force: true });
});
const writeConfig = (): void =>
  fs.writeFileSync(path.join(tempDir, DEFAULT_CONFIG_NAME), JSON.stringify({ targets: ['agents'] }, null, 2), 'utf8');

describe('doctorCommand', () => {
  it('reports not-present when the target dir is absent', async () => {
    writeConfig();
    const r = await doctorCommand({} satisfies CliArgs);
    expect(r.success).toBe(true);
    expect(fs.existsSync(path.join(tempDir, '.agents'))).toBe(false);
  });

  it('reports managed entries and warns on foreign ones (read-only)', async () => {
    writeConfig();
    fs.mkdirSync(path.join(tempDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'agents', 'foo.md'), '# Foo\n', 'utf8');
    fs.mkdirSync(path.join(tempDir, 'skills', 's'), { recursive: true });
    const ta = path.join(tempDir, '.agents', 'agents');
    fs.mkdirSync(ta, { recursive: true });
    fs.writeFileSync(path.join(ta, 'foo.md'), '# Foo\n', 'utf8');
    fs.writeFileSync(path.join(ta, 'foreign.md'), '# Foreign\n', 'utf8');
    const ts = path.join(tempDir, '.agents', 'skills');
    fs.mkdirSync(path.join(ts, 's'), { recursive: true });
    fs.mkdirSync(path.join(ts, 'foreigndir'), { recursive: true });
    const r = await doctorCommand({ targets: ['agents'] } satisfies CliArgs);
    expect(r.success).toBe(true);
    expect(fs.existsSync(path.join(ta, 'foreign.md'))).toBe(true);
  });

  it('reports agents present but skills absent', async () => {
    writeConfig();
    fs.mkdirSync(path.join(tempDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'agents', 'foo.md'), '# Foo\n', 'utf8');
    const ta = path.join(tempDir, '.agents', 'agents');
    fs.mkdirSync(ta, { recursive: true });
    fs.writeFileSync(path.join(ta, 'foo.md'), '# Foo\n', 'utf8');
    expect((await doctorCommand({} satisfies CliArgs)).success).toBe(true);
    expect(fs.existsSync(path.join(tempDir, '.agents', 'skills'))).toBe(false);
  });
});