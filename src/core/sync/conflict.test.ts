// Tests for the per-file conflict policy (conflict.ts).
// Covers every branch: warn+exists (skip + warn), warn+missing (write),
// overwrite (always write) and backup (always write).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { decideConflict } from '@/core/sync/index.js';
import { logger } from '@/utils/logging/index.js';

let tempDir: string;

beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atx-conflict-'));
});

afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('decideConflict (conflict.ts)', () => {
  it('warn + existing destination skips and logs a warning', () => {
    const dest = path.join(tempDir, 'agent.md');
    fs.writeFileSync(dest, 'existing', 'utf8');
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);

    const decision = decideConflict('warn', dest, "agent 'agent.md'");

    expect(decision).toBe('skip');
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy.mock.calls[0][0]).toContain("agent 'agent.md'");
    expect(warnSpy.mock.calls[0][0]).toContain('conflict=warn');
  });

  it('warn + missing destination writes without warning', () => {
    const dest = path.join(tempDir, 'missing.md');
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);

    const decision = decideConflict('warn', dest, "agent 'missing.md'");

    expect(decision).toBe('write');
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('overwrite always writes even when the destination exists', () => {
    const dest = path.join(tempDir, 'agent.md');
    fs.writeFileSync(dest, 'existing', 'utf8');
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);

    const decision = decideConflict('overwrite', dest, "agent 'agent.md'");

    expect(decision).toBe('write');
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('backup always writes even when the destination exists', () => {
    const dest = path.join(tempDir, 'agent.md');
    fs.writeFileSync(dest, 'existing', 'utf8');

    const decision = decideConflict('backup', dest, "agent 'agent.md'");

    expect(decision).toBe('write');
  });
});