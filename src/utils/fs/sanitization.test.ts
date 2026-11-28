import { describe, it, expect } from 'vitest';
import * as path from 'path';

import { sanitizePath, sanitizeConfigPath } from './sanitization.js';
import { ValidationError } from '@/utils/errors/index.js';

const ROOT = path.resolve('/project');

describe('sanitizePath', () => {
  it('returns the resolved absolute path for a valid relative path', () => {
    const result = sanitizePath('agents/foo.md', ROOT);
    expect(result).toBe(path.resolve(ROOT, 'agents/foo.md'));
  });

  it('accepts a path that resolves to the root itself', () => {
    const result = sanitizePath('.', ROOT);
    expect(result).toBe(ROOT);
  });

  it('throws ValidationError for an empty string', () => {
    expect(() => sanitizePath('', ROOT)).toThrow(ValidationError);
  });

  it('throws ValidationError for a path containing a null byte', () => {
    expect(() => sanitizePath('bad\0path', ROOT)).toThrow(ValidationError);
  });

  it('throws ValidationError for a traversal outside the root', () => {
    expect(() => sanitizePath('../secrets', ROOT)).toThrow(ValidationError);
  });

  it('throws ValidationError for an absolute path outside the root', () => {
    expect(() => sanitizePath('/etc/passwd', ROOT)).toThrow(ValidationError);
  });
});

describe('sanitizeConfigPath', () => {
  it('defaults to <root>/agentic-toolbox.json when no path is given', () => {
    const result = sanitizeConfigPath(undefined, ROOT);
    expect(result).toBe(path.join(ROOT, 'agentic-toolbox.json'));
  });

  it('returns the resolved path for a valid .json file', () => {
    const result = sanitizeConfigPath('config/custom.json', ROOT);
    expect(result).toBe(path.resolve(ROOT, 'config/custom.json'));
    expect(result.endsWith('.json')).toBe(true);
  });

  it('throws ValidationError when the file is not .json', () => {
    expect(() => sanitizeConfigPath('config/custom.yaml', ROOT)).toThrow(ValidationError);
  });

  it('throws ValidationError for a traversal outside the root', () => {
    expect(() => sanitizeConfigPath('../evil.json', ROOT)).toThrow(ValidationError);
  });
});