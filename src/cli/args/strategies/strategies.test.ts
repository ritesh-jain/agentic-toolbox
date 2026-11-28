import { describe, it, expect } from 'vitest';

import {
  booleanStrategy,
  stringStrategy,
  stringArrayStrategy,
  getFlagStrategy,
} from './strategies.js';
import { CliError } from '@/utils/errors/classes.js';
import type { FlagDefinition } from '@/types/index.js';

const boolDef: FlagDefinition = { name: 'verbose', description: '', type: 'boolean' };
const strDef: FlagDefinition = { name: 'config', description: '', type: 'string' };
const arrDef: FlagDefinition = { name: 'targets', description: '', type: 'string[]' };

describe('booleanStrategy', () => {
  it('returns true and keeps the current index', () => {
    const result = booleanStrategy.parse(boolDef, '--verbose', ['--verbose'], 0);
    expect(result.value).toBe(true);
    expect(result.nextIndex).toBe(0);
  });
});

describe('stringStrategy', () => {
  it('consumes the next argv token as the value', () => {
    const result = stringStrategy.parse(strDef, '--config', ['--config', 'file.json'], 0);
    expect(result.value).toBe('file.json');
    expect(result.nextIndex).toBe(1);
  });

  it('throws CliError when no value follows', () => {
    expect(() => stringStrategy.parse(strDef, '--config', ['--config'], 0)).toThrow(CliError);
  });
});

describe('stringArrayStrategy', () => {
  it('splits a comma-separated value into an array', () => {
    const result = stringArrayStrategy.parse(arrDef, '--targets', ['--targets', 'a, b ,c'], 0);
    expect(result.value).toEqual(['a', 'b', 'c']);
    expect(result.nextIndex).toBe(1);
  });

  it('merges with an existing array value', () => {
    const result = stringArrayStrategy.parse(
      arrDef,
      '--targets',
      ['--targets', 'a,b', '--targets', 'c,d'],
      2,
      ['a', 'b'],
    );
    expect(result.value).toEqual(['a', 'b', 'c', 'd']);
    expect(result.nextIndex).toBe(3);
  });

  it('throws CliError when no value follows', () => {
    expect(() => stringArrayStrategy.parse(arrDef, '--targets', ['--targets'], 0)).toThrow(CliError);
  });
});

describe('getFlagStrategy', () => {
  it('returns the matching strategy for each known type', () => {
    expect(getFlagStrategy('boolean')).toBe(booleanStrategy);
    expect(getFlagStrategy('string')).toBe(stringStrategy);
    expect(getFlagStrategy('string[]')).toBe(stringArrayStrategy);
  });

  it('throws CliError for an unknown type', () => {
    expect(() => getFlagStrategy('number' as unknown as FlagDefinition['type'])).toThrow(CliError);
  });
});