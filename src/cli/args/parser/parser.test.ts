import { describe, it, expect } from 'vitest';
import { parseArgs } from '@/cli/args/parser/parser.js';
import {
  getFlagStrategy,
  booleanStrategy,
  stringStrategy,
  stringArrayStrategy,
} from '@/cli/args/strategies/strategies.js';
import { subcommands } from '@/cli/args/subcommands/subcommands.js';
import type { FlagDefinition } from '@/types/index.js';

describe('parseArgs', () => {
  it('parses a command name', () => {
    const args = parseArgs(['sync']);
    expect(args.command).toBe('sync');
  });

  it('parses a long boolean flag (--dry-run)', () => {
    const args = parseArgs(['sync', '--dry-run']);
    expect(args.dryRun).toBe(true);
  });

  it('parses a long string flag (--config <path> -> configPath)', () => {
    const args = parseArgs(['sync', '--config', './custom.json']);
    expect(args.configPath).toBe('./custom.json');
  });

  it('parses a long string[] flag (--targets a,b -> [a, b])', () => {
    const args = parseArgs(['sync', '--targets', 'a,b']);
    expect(args.targets).toEqual(['a', 'b']);
  });

  it('parses a short boolean flag (-d)', () => {
    const args = parseArgs(['sync', '-d']);
    expect(args.dryRun).toBe(true);
  });

  it('parses a short string flag (-c <path>)', () => {
    const args = parseArgs(['sync', '-c', './short.json']);
    expect(args.configPath).toBe('./short.json');
  });

  it('parses a short string[] flag (-t a,b)', () => {
    const args = parseArgs(['sync', '-t', 'a,b']);
    expect(args.targets).toEqual(['a', 'b']);
  });

  it('throws on an unknown long flag', () => {
    expect(() => parseArgs(['sync', '--bogus'])).toThrow(/Unknown flag/);
  });

  it('throws on an unknown short flag', () => {
    expect(() => parseArgs(['sync', '-z'])).toThrow(/Unknown flag/);
  });

  it('accumulates repeated string[] flags and splits on commas', () => {
    const args = parseArgs(['sync', '--targets', 'a,b', '--targets', 'c']);
    expect(args.targets).toEqual(['a', 'b', 'c']);
  });

  it('merges flags before and after the command', () => {
    const args = parseArgs(['-d', 'sync', '--verbose']);
    expect(args.command).toBe('sync');
    expect(args.dryRun).toBe(true);
    expect(args.verbose).toBe(true);
  });
});

describe('getFlagStrategy', () => {
  it('returns the boolean strategy for boolean flags', () => {
    expect(getFlagStrategy('boolean')).toBe(booleanStrategy);
  });

  it('returns the string strategy for string flags', () => {
    expect(getFlagStrategy('string')).toBe(stringStrategy);
  });

  it('returns the string[] strategy for string[] flags', () => {
    expect(getFlagStrategy('string[]')).toBe(stringArrayStrategy);
  });

  it('throws for an unsupported flag type', () => {
    expect(() => getFlagStrategy('bogus' as FlagDefinition['type'])).toThrow(
      /Unsupported flag type/,
    );
  });
});

describe('subcommands', () => {
  const names = subcommands.map((c) => c.name);

  it('contains the sync subcommand', () => {
    expect(names).toContain('sync');
  });

  it('contains the validate subcommand', () => {
    expect(names).toContain('validate');
  });

  it('contains the diff subcommand', () => {
    expect(names).toContain('diff');
  });

  it('contains the init subcommand', () => {
    expect(names).toContain('init');
  });

  it('exposes exactly the expected subcommand names', () => {
    expect(names).toEqual(['sync', 'validate', 'diff', 'init', 'doctor']);
  });
});