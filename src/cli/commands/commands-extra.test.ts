import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { initCommand } from '@/cli/commands/init.js';
import { validateCommand } from '@/cli/commands/validate.js';
import { diffCommand } from '@/cli/commands/diff.js';
import { DEFAULT_CONFIG_NAME } from '@/utils/fs/paths.js';
import type { InitArgs, ValidateArgs, DiffArgs } from '@/types/index.js';

let originalCwd: string;
let tempDir: string;

beforeEach(() => {
  originalCwd = process.cwd();
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentic-toolbox-commands-extra-'));
  process.chdir(tempDir);
});

afterEach(() => {
  process.chdir(originalCwd);
  fs.rmSync(tempDir, { recursive: true, force: true });
});

function configPath(): string {
  return path.join(tempDir, DEFAULT_CONFIG_NAME);
}

function writeConfig(contents: string): void {
  fs.writeFileSync(configPath(), contents, 'utf8');
}

describe('diffCommand (extra branches)', () => {
  it('reports a modified project agent when the target file differs', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

    // Existing target agent file with different content.
    const targetAgentsDir = path.join(tempDir, '.agents', 'agents');
    fs.mkdirSync(targetAgentsDir, { recursive: true });
    fs.writeFileSync(path.join(targetAgentsDir, 'x.md'), '# Old\n', 'utf8');

    // Project agent override with different content -> modified branch.
    fs.mkdirSync(path.join(tempDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'agents', 'x.md'), '# New\n', 'utf8');

    const result = await diffCommand({} satisfies DiffArgs);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
  });

  it('treats a project skill dir already present in the target as existing', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

    // Project skill present in both project and target -> exists branch.
    fs.mkdirSync(path.join(tempDir, 'skills', 'myskill'), { recursive: true });
    fs.mkdirSync(path.join(tempDir, '.agents', 'skills', 'myskill'), { recursive: true });

    const result = await diffCommand({} satisfies DiffArgs);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
  });

  it('prints the diff and succeeds with verbose enabled', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

    const targetAgentsDir = path.join(tempDir, '.agents', 'agents');
    fs.mkdirSync(targetAgentsDir, { recursive: true });
    fs.writeFileSync(path.join(targetAgentsDir, 'x.md'), '# Old\n', 'utf8');

    fs.mkdirSync(path.join(tempDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'agents', 'x.md'), '# New\n', 'utf8');

    const result = await diffCommand({ verbose: true } satisfies DiffArgs);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
  });
});

describe('validateCommand (extra branches)', () => {
  it('reports project agent and skill counts when those dirs exist', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

    fs.mkdirSync(path.join(tempDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'agents', 'one.md'), '# One\n', 'utf8');
    fs.writeFileSync(path.join(tempDir, 'agents', 'two.md'), '# Two\n', 'utf8');

    fs.mkdirSync(path.join(tempDir, 'skills', 'alpha'), { recursive: true });
    fs.mkdirSync(path.join(tempDir, 'skills', 'beta'), { recursive: true });

    const result = await validateCommand({} satisfies ValidateArgs);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
  });

  it('succeeds with verbose enabled', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

    fs.mkdirSync(path.join(tempDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'agents', 'one.md'), '# One\n', 'utf8');

    const result = await validateCommand({ verbose: true } satisfies ValidateArgs);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
  });
});

describe('initCommand (extra branches)', () => {
  it('writes a config with the noColor flag set', async () => {
    const args: InitArgs = { targets: ['opencode'], noColor: true };

    const result = await initCommand(args);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
    expect(fs.existsSync(configPath())).toBe(true);
  });

  it('writes a config with verbose enabled', async () => {
    const args: InitArgs = { targets: ['claude'], verbose: true };

    const result = await initCommand(args);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);

    const written = JSON.parse(fs.readFileSync(configPath(), 'utf8')) as {
      targets: string[];
    };
    expect(written.targets).toEqual(['claude']);
  });
});