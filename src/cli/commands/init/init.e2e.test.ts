// End-to-end tests for the `init` command.
//
// These tests drive `initCommand` through every permutation of CLI arguments and
// assert two things for each permutation:
//   (a) which interactive prompts fired (checkbox for targets/agents/skills,
//       select for the conflict mode), and
//   (b) the exact contents of the written `agentic-toolbox.json`.
//
// `@inquirer/prompts` is mocked with `vi.fn()` spies so we can assert whether a
// prompt was shown or skipped. Each test runs in a fresh temp cwd that contains
// no pre-existing config (unless the test is explicitly exercising `--force`).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

// Hoisted spies so the `vi.mock` factory (which is hoisted above imports) can
// reference them. `checkbox` covers the targets/agents/skills multi-selects and
// `select` covers the single-select conflict prompt.
type CheckboxFn = (opts: { message: string }) => Promise<string[]>;
type SelectFn = (opts: { message: string }) => Promise<string>;

const { checkboxMock, selectMock } = vi.hoisted(() => ({
  checkboxMock: vi.fn<CheckboxFn>(),
  selectMock: vi.fn<SelectFn>(),
}));

vi.mock('@inquirer/prompts', () => ({
  checkbox: checkboxMock,
  select: selectMock,
}));

import { initCommand } from './init.js';
import { DEFAULT_CONFIG_NAME } from '@/utils/fs/paths.js';
import type { CliArgs } from '@/types/index.js';

/** Shape of the persisted config we care about for assertions. */
interface WrittenConfig {
  targets: string[];
  agents: string[];
  skills: string[];
  sync: {
    backup: boolean;
    conflict: string;
  };
}

let originalCwd: string;
let tempDir: string;

/** Default interactive behavior: targets/agents/skills checkboxes + conflict select. */
function installDefaultPrompts(): void {
  checkboxMock.mockImplementation(async (opts: { message: string }): Promise<string[]> => {
    const message = opts.message;
    if (message.includes('target')) return ['opencode', 'claude'];
    if (message.includes('agent')) return ['agent-creator'];
    if (message.includes('skill')) return ['skill-creator'];
    return [];
  });
  selectMock.mockResolvedValue('warn');
}

beforeEach(() => {
  // Fresh spies + fresh temp cwd (no existing config) for every test.
  checkboxMock.mockReset();
  selectMock.mockReset();
  installDefaultPrompts();

  originalCwd = process.cwd();
  tempDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'atx-init-e2e-')));
  process.chdir(tempDir);
});

afterEach(() => {
  process.chdir(originalCwd);
  fs.rmSync(tempDir, { recursive: true, force: true });
});

const configPath = (): string => path.join(tempDir, DEFAULT_CONFIG_NAME);

const readConfig = (): WrittenConfig =>
  JSON.parse(fs.readFileSync(configPath(), 'utf8')) as WrittenConfig;

/** Messages passed to each checkbox call, in order. */
const checkboxMessages = (): string[] =>
  checkboxMock.mock.calls.map((call) => call[0].message);

describe('initCommand (E2E)', () => {
  it('1. no args → ALL prompts shown and config uses prompted values', async () => {
    const result = await initCommand({} satisfies CliArgs);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);

    // (a) All four prompts fired: 3 checkboxes (targets, agents, skills) + 1 select.
    expect(checkboxMock).toHaveBeenCalledTimes(3);
    expect(selectMock).toHaveBeenCalledTimes(1);
    const messages = checkboxMessages();
    expect(messages[0]).toContain('target');
    expect(messages[1]).toContain('agent');
    expect(messages[2]).toContain('skill');
    expect((selectMock.mock.calls[0][0]).message).toMatch(/already exists/i);

    // (b) Config reflects prompted answers.
    const cfg = readConfig();
    expect(cfg.targets).toEqual(['opencode', 'claude']);
    expect(cfg.agents).toEqual(['agent-creator']);
    expect(cfg.skills).toEqual(['skill-creator']);
    expect(cfg.sync.conflict).toBe('warn'); // select default mock
  });

  it('2. --targets only → targets prompt skipped, NO prompts at all (non-interactive)', async () => {
    // NOTE: implementation treats ANY selection flag (including --targets) as
    // non-interactive, so agents/skills/conflict are NOT prompted. See report.
    const result = await initCommand({ targets: ['opencode', 'claude'] } satisfies CliArgs);

    expect(result.success).toBe(true);

    // (a) No prompts fired.
    expect(checkboxMock).not.toHaveBeenCalled();
    expect(selectMock).not.toHaveBeenCalled();

    // (b) Targets from flag; agents/skills empty; conflict defaulted to 'warn'.
    const cfg = readConfig();
    expect(cfg.targets).toEqual(['opencode', 'claude']);
    expect(cfg.agents).toEqual([]);
    expect(cfg.skills).toEqual([]);
    expect(cfg.sync.conflict).toBe('warn');
  });

  it('3. all flags → NO prompts and config set entirely from flags', async () => {
    const result = await initCommand({
      targets: ['opencode'],
      agents: ['a', 'b'],
      skills: ['s1', 's2'],
      conflict: 'backup',
    } satisfies CliArgs);

    expect(result.success).toBe(true);

    // (a) Fully non-interactive.
    expect(checkboxMock).not.toHaveBeenCalled();
    expect(selectMock).not.toHaveBeenCalled();

    // (b) Everything sourced from flags.
    const cfg = readConfig();
    expect(cfg.targets).toEqual(['opencode']);
    expect(cfg.agents).toEqual(['a', 'b']);
    expect(cfg.skills).toEqual(['s1', 's2']);
    expect(cfg.sync.conflict).toBe('backup');
  });

  it('4. --agents only (no --targets) → INTERACTIVE (targets prompted), agents from flag', async () => {
    const result = await initCommand({ agents: ['x'] } satisfies CliArgs);

    expect(result.success).toBe(true);

    // (a) Interactivity is driven by --targets: absent ⇒ prompts fire. Agents come
    // from the flag, so only the targets + skills checkboxes and the conflict
    // select are shown (2 checkboxes, 1 select).
    expect(checkboxMock).toHaveBeenCalledTimes(2);
    expect(selectMock).toHaveBeenCalledTimes(1);
    const messages = checkboxMessages();
    expect(messages[0]).toContain('target');
    expect(messages[1]).toContain('skill');

    // (b) targets/skills/conflict from prompts; agents from the flag.
    const cfg = readConfig();
    expect(cfg.targets).toEqual(['opencode', 'claude']);
    expect(cfg.agents).toEqual(['x']);
    expect(cfg.skills).toEqual(['skill-creator']);
    expect(cfg.sync.conflict).toBe('warn');
  });

  it('5. --force overwrites an existing config (no existence error, no prompts)', async () => {
    // Pre-existing config with sentinel content.
    fs.writeFileSync(configPath(), JSON.stringify({ targets: ['claude'] }), 'utf8');

    const result = await initCommand({
      force: true,
      targets: ['opencode'],
    } satisfies CliArgs);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);

    // No prompts (non-interactive via --targets); existence check bypassed by --force.
    expect(checkboxMock).not.toHaveBeenCalled();
    expect(selectMock).not.toHaveBeenCalled();

    // Old content replaced.
    const cfg = readConfig();
    expect(cfg.targets).toEqual(['opencode']);
  });

  it('5b. existing config WITHOUT --force → error, no prompts, file untouched', async () => {
    const sentinel = JSON.stringify({ targets: ['claude'] });
    fs.writeFileSync(configPath(), sentinel, 'utf8');

    const result = await initCommand({ targets: ['opencode'] } satisfies CliArgs);

    expect(result.success).toBe(false);
    expect(result.exitCode).toBe(1);
    expect(checkboxMock).not.toHaveBeenCalled();
    expect(selectMock).not.toHaveBeenCalled();
    // File unchanged.
    expect(fs.readFileSync(configPath(), 'utf8')).toBe(sentinel);
  });

  it('6. prompt cancel (checkbox throws ExitPromptError) → success:false, exit 0, no config', async () => {
    checkboxMock.mockImplementation(async (): Promise<string[]> => {
      const err = new Error('cancelled');
      err.name = 'ExitPromptError';
      throw err;
    });

    const result = await initCommand({} satisfies CliArgs);

    expect(result.success).toBe(false);
    expect(result.exitCode).toBe(0);
    // Only the first (targets) checkbox fired before the throw; select never reached.
    expect(checkboxMock).toHaveBeenCalledTimes(1);
    expect(selectMock).not.toHaveBeenCalled();
    // No config written.
    expect(fs.existsSync(configPath())).toBe(false);
  });

  it('7. writes valid JSON to <cwd>/agentic-toolbox.json', async () => {
    const result = await initCommand({ targets: ['opencode'] } satisfies CliArgs);
    expect(result.success).toBe(true);

    const target = path.join(process.cwd(), DEFAULT_CONFIG_NAME);
    expect(target).toBe(configPath());
    expect(fs.existsSync(target)).toBe(true);

    // Valid JSON (parse does not throw) and has the expected top-level keys.
    const raw = fs.readFileSync(target, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    expect(parsed).toHaveProperty('targets');
    expect(parsed).toHaveProperty('agents');
    expect(parsed).toHaveProperty('skills');
    expect(parsed).toHaveProperty('sync');
    expect(parsed).toHaveProperty('transform');
    expect(parsed).toHaveProperty('paths');
  });
});