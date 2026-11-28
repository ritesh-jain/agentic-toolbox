import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { initCommand } from '@/cli/commands/init.js';
import { validateCommand } from '@/cli/commands/validate.js';
import { diffCommand } from '@/cli/commands/diff.js';
import { doctorCommand } from '@/cli/commands/doctor.js';
import { syncCommand } from '@/cli/commands/sync.js';
import { DEFAULT_CONFIG_NAME } from '@/utils/fs/paths.js';
import type { InitArgs, ValidateArgs, DiffArgs, CliArgs, SyncArgs } from '@/types/index.js';

let originalCwd: string;
let tempDir: string;

beforeEach(() => {
  originalCwd = process.cwd();
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentic-toolbox-commands-'));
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

describe('initCommand', () => {
  it('writes a valid config with the provided targets', async () => {
    const args: InitArgs = { targets: ['opencode', 'claude'] };

    const result = await initCommand(args);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);

    const written = JSON.parse(fs.readFileSync(configPath(), 'utf8')) as {
      targets: string[];
    };
    expect(written.targets).toEqual(['opencode', 'claude']);
  });

  it('returns success false and exitCode 1 when config exists without force', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

    const result = await initCommand({ targets: ['agents'] });

    expect(result.success).toBe(false);
    expect(result.exitCode).toBe(1);
  });

  it('overwrites an existing config when force is set', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

    const result = await initCommand({ targets: ['claude'], force: true });

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);

    const written = JSON.parse(fs.readFileSync(configPath(), 'utf8')) as {
      targets: string[];
    };
    expect(written.targets).toEqual(['claude']);
  });
});

describe('validateCommand', () => {
  it('reports success for a valid config', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

    const result = await validateCommand({} satisfies ValidateArgs);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
  });

  it('reports failure for invalid JSON config', async () => {
    writeConfig('{ not valid json');

    const result = await validateCommand({} satisfies ValidateArgs);

    expect(result.success).toBe(false);
    expect(result.exitCode).toBe(1);
  });
});

describe('diffCommand', () => {
  it('returns success true when a project agent produces changes', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

    // A project agent that does not yet exist in the target -> hasChanges path.
    fs.mkdirSync(path.join(tempDir, 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'agents', 'sample.md'), '# Sample\n', 'utf8');

    const result = await diffCommand({} satisfies DiffArgs);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
  });

  it('succeeds gracefully with no config (discovery fallback targets)', async () => {
    // No config file present; discovery defaults to the 'agents' target.
    const result = await diffCommand({ targets: ['agents'] } satisfies DiffArgs);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
  });
});

describe('doctorCommand', () => {
  it('reports success and the not present path when the target dir is absent', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

    const result = await doctorCommand({} satisfies CliArgs);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
    // The .agents target directory was never created.
    expect(fs.existsSync(path.join(tempDir, '.agents'))).toBe(false);
  });

  it('reports success and warns when the target dir has a foreign file', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

    // Target dir exists with an entry the toolkit does not manage.
    const targetAgents = path.join(tempDir, '.agents', 'agents');
    fs.mkdirSync(targetAgents, { recursive: true });
    fs.writeFileSync(path.join(targetAgents, 'foreign.md'), '# Foreign\n', 'utf8');

    const result = await doctorCommand({} satisfies CliArgs);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
    expect(fs.existsSync(path.join(targetAgents, 'foreign.md'))).toBe(true);
  });
});

describe('syncCommand', () => {
  it('performs a dry run without writing the target directory', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

    const args: SyncArgs = { dryRun: true };
    const result = await syncCommand(args);

    expect(result.success).toBe(true);
    expect(fs.existsSync(path.join(tempDir, '.agents'))).toBe(false);
  });

  it('succeeds with quiet logging enabled', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

    const result = await syncCommand({ dryRun: true, quiet: true } satisfies SyncArgs);

    expect(result.success).toBe(true);
  });

  it('succeeds with verbose logging enabled', async () => {
    writeConfig(JSON.stringify({ targets: ['agents'] }, null, 2));

    const result = await syncCommand({ dryRun: true, verbose: true } satisfies SyncArgs);

    expect(result.success).toBe(true);
  });
});