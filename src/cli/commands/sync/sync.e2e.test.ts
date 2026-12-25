// End-to-end tests for the `sync` CLI command (syncCommand).
//
// Each test runs inside a fresh fs.mkdtempSync() cwd (process.chdir), writes an
// `agentic-toolbox.json` there, invokes syncCommand(args), and then inspects the
// generated target directories/files on disk. The repo itself is never touched.
//
// IMPORTANT BEHAVIORAL NOTE (conflict = 'warn'):
//   With the removal of incremental mode, `conflict === 'warn'` now PRESERVES
//   existing files: `prepareTarget()` skips cleanup, and the per-file warn branch
//   in `writeAgent`/`copyAgent` leaves a pre-existing destination untouched (and
//   logs a warning). The warn test below therefore asserts that the stale content
//   survives unchanged rather than being replaced from the project source.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { Writable } from 'stream';
import { syncCommand } from './sync';
import { logger } from '@utils';
import type { Config } from '@types';

const CONFIG_NAME = 'agentic-toolbox.json';

/** Canonical agent body used for the (passthrough) `agents` target. */
const AGENT_A = ['---', 'name: a', 'description: Agent A', '---', 'Body of agent A', ''].join('\n');

/** Minimal writable that captures everything written to it. */
interface Capture {
  stream: Writable;
  text(): string;
}

function createCapture(): Capture {
  let buffer = '';
  const stream = new Writable({
    write(
      chunk: Buffer | string,
      _encoding: BufferEncoding,
      callback: (error?: Error | null) => void,
    ): void {
      buffer += chunk.toString();
      callback();
    },
  });
  return { stream, text: () => buffer };
}

/** Write `agentic-toolbox.json` into the current working directory. */
function writeConfig(config: Config): void {
  fs.writeFileSync(path.join(process.cwd(), CONFIG_NAME), JSON.stringify(config, null, 2), 'utf8');
}

/** Write a raw (possibly invalid) config file into the current working directory. */
function writeRawConfig(raw: string): void {
  fs.writeFileSync(path.join(process.cwd(), CONFIG_NAME), raw, 'utf8');
}

/** Create a project agent file at <cwd>/agents/<name>.md and return its path. */
function writeProjectAgent(name: string, content: string): string {
  const dir = path.join(process.cwd(), 'agents');
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, `${name}.md`);
  fs.writeFileSync(filePath, content, 'utf8');
  return filePath;
}

/** Absolute path to a target's top-level directory (e.g. <cwd>/.agents). */
function targetDir(target: 'agents' | 'opencode' | 'claude'): string {
  const dir = target === 'agents' ? '.agents' : target === 'opencode' ? '.opencode' : '.claude';
  return path.join(process.cwd(), dir);
}

describe('sync command (E2E, temp cwd)', () => {
  let originalCwd: string;
  let tempDir: string;
  let originalOut: NodeJS.WritableStream;
  let originalErr: NodeJS.WritableStream;

  beforeEach(() => {
    originalCwd = process.cwd();
    // Remember the real logger streams so we can restore them after capturing.
    originalOut = logger.getStream();
    originalErr = logger.getErrorStream();
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentic-toolbox-sync-e2e-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    // Restore cwd first so rmSync never runs against a deleted working directory.
    process.chdir(originalCwd);
    // Restore logger to a clean state (level + streams) for isolation.
    logger.setLevel('info');
    logger.setStream(originalOut);
    logger.setErrorStream(originalErr);
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('1. basic: syncs a selected project agent to .agents/agents/a.md with content', async () => {
    writeConfig({ targets: ['agents'], agents: ['a'] });
    writeProjectAgent('a', AGENT_A);

    const result = await syncCommand({});

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);

    const outFile = path.join(targetDir('agents'), 'agents', 'a.md');
    expect(fs.existsSync(outFile)).toBe(true);
    // `agents` target is passthrough (no transform) -> byte-for-byte copy.
    expect(fs.readFileSync(outFile, 'utf8')).toBe(AGENT_A);
  });

  it('2. selection filtering: empty agents selection syncs nothing', async () => {
    writeConfig({ targets: ['agents'], agents: [] });
    // A project agent exists on disk but must be skipped by the empty selection.
    writeProjectAgent('a', AGENT_A);

    const capture = createCapture();
    logger.setStream(capture.stream);
    logger.setErrorStream(capture.stream);

    const result = await syncCommand({ verbose: true });

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);

    // No per-file "synced" debug lines -> filesSynced was empty.
    expect(capture.text()).not.toContain('agents/a.md');
    // No target file was produced.
    expect(fs.existsSync(path.join(targetDir('agents'), 'agents', 'a.md'))).toBe(false);
  });

  it('3. --targets override: routes sync to the requested target (.opencode)', async () => {
    // Config targets say `agents`, but args.targets overrides to `opencode`.
    writeConfig({ targets: ['agents'], agents: ['a'] });
    writeProjectAgent('a', AGENT_A);

    const result = await syncCommand({ targets: ['opencode'] });

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);

    // Written to .opencode, NOT .agents.
    const outFile = path.join(targetDir('opencode'), 'agents', 'a.md');
    expect(fs.existsSync(outFile)).toBe(true);
    expect(fs.existsSync(targetDir('agents'))).toBe(false);

    // opencode is a transform target; name/description survive, body preserved.
    const synced = fs.readFileSync(outFile, 'utf8');
    expect(synced).toContain('name: a');
    expect(synced).toContain('Body of agent A');
  });

  describe('4. conflict modes (pre-existing target file)', () => {
    /** Pre-create <cwd>/.agents/agents/a.md with stale content. */
    function preCreateStaleTarget(): void {
      const dir = path.join(targetDir('agents'), 'agents');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'a.md'), 'STALE CONTENT', 'utf8');
    }

    it("4a. conflict 'warn' (default): existing file preserved, warn logged, not overwritten", async () => {
      // warn mode no longer wipes the target: the stale file survives untouched
      // and a conflict warning is logged instead of overwriting it.
      preCreateStaleTarget();
      writeConfig({ targets: ['agents'], agents: ['a'] });
      writeProjectAgent('a', AGENT_A);

      const capture = createCapture();
      logger.setStream(capture.stream);
      logger.setErrorStream(capture.stream);

      const result = await syncCommand({}); // no conflict flag -> default 'warn'

      expect(result.success).toBe(true);
      const outFile = path.join(targetDir('agents'), 'agents', 'a.md');
      expect(fs.existsSync(outFile)).toBe(true);
      // Existing content is preserved (not replaced by the project source).
      expect(fs.readFileSync(outFile, 'utf8')).toBe('STALE CONTENT');
      // A conflict warning was emitted.
      expect(capture.text()).toMatch(/already exists/i);
    });

    it("4b. conflict 'overwrite': existing file is replaced", async () => {
      preCreateStaleTarget();
      writeConfig({ targets: ['agents'], agents: ['a'] });
      writeProjectAgent('a', AGENT_A);

      const result = await syncCommand({ conflict: 'overwrite' });

      expect(result.success).toBe(true);
      const outFile = path.join(targetDir('agents'), 'agents', 'a.md');
      expect(fs.readFileSync(outFile, 'utf8')).toBe(AGENT_A);
    });

    it("4c. conflict 'backup': file replaced and a whole-target backups/<ts> is created", async () => {
      preCreateStaleTarget();
      writeConfig({ targets: ['agents'], agents: ['a'] });
      writeProjectAgent('a', AGENT_A);

      const result = await syncCommand({ conflict: 'backup' });

      expect(result.success).toBe(true);

      // Live file replaced with the project source.
      const outFile = path.join(targetDir('agents'), 'agents', 'a.md');
      expect(fs.readFileSync(outFile, 'utf8')).toBe(AGENT_A);

      // A timestamped backup directory exists under backups/ inside the target...
      const backupsDir = path.join(targetDir('agents'), 'backups');
      const bakDir = fs.existsSync(backupsDir)
        ? fs.readdirSync(backupsDir).find((e) => /^\d{8}-\d{6}$/.test(e))
        : undefined;
      expect(bakDir).toBeDefined();
      const bakPath = path.join(backupsDir, bakDir as string);
      expect(fs.existsSync(bakPath)).toBe(true);
      // ...and it captured the pre-sync (stale) content.
      expect(fs.readFileSync(path.join(bakPath, 'agents', 'a.md'), 'utf8')).toBe('STALE CONTENT');
    });
  });

  it('5. dryRun: no target dir created, but files are reported as planned', async () => {
    writeConfig({ targets: ['agents'], agents: ['a'] });
    writeProjectAgent('a', AGENT_A);

    const capture = createCapture();
    logger.setStream(capture.stream);
    logger.setErrorStream(capture.stream);

    const result = await syncCommand({ dryRun: true, verbose: true });

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);

    // No target directory/files were written.
    expect(fs.existsSync(targetDir('agents'))).toBe(false);
    // The planned file is reported (populated filesSynced).
    expect(capture.text()).toContain('agents/a.md');
  });

  it('6. invalid config (bad JSON): returns success:false', async () => {
    writeRawConfig('{ this is not valid json ');
    // A project agent is irrelevant here; config parsing fails first.
    writeProjectAgent('a', AGENT_A);

    const result = await syncCommand({});

    expect(result.success).toBe(false);
    expect(result.exitCode).toBe(1);
    expect(result.error).toBeInstanceOf(Error);
  });

  it('7a. --json flag: sync still succeeds', async () => {
    writeConfig({ targets: ['agents'], agents: ['a'] });
    writeProjectAgent('a', AGENT_A);

    const result = await syncCommand({ json: true });

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
    expect(fs.existsSync(path.join(targetDir('agents'), 'agents', 'a.md'))).toBe(true);
  });

  it('7b. --quiet flag: sync still succeeds', async () => {
    writeConfig({ targets: ['agents'], agents: ['a'] });
    writeProjectAgent('a', AGENT_A);

    const result = await syncCommand({ quiet: true });

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
    expect(fs.existsSync(path.join(targetDir('agents'), 'agents', 'a.md'))).toBe(true);
  });

  it('7c. --verbose flag: sync still succeeds', async () => {
    writeConfig({ targets: ['agents'], agents: ['a'] });
    writeProjectAgent('a', AGENT_A);

    const capture = createCapture();
    logger.setStream(capture.stream);
    logger.setErrorStream(capture.stream);

    const result = await syncCommand({ verbose: true });

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
    expect(fs.existsSync(path.join(targetDir('agents'), 'agents', 'a.md'))).toBe(true);
    // Verbose surfaces the synced file via debug logging.
    expect(capture.text()).toContain('agents/a.md');
  });
});
