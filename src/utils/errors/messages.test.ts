import { describe, it, expect } from 'vitest';

import { MESSAGES } from './messages.js';

describe('MESSAGES builders', () => {
  it('invalidArgs interpolates the detail', () => {
    expect(MESSAGES.invalidArgs('bad flag')).toBe('Invalid arguments: bad flag');
  });

  it('unknownFlag interpolates the flag', () => {
    expect(MESSAGES.unknownFlag('--nope')).toBe('Unknown flag: --nope');
  });

  it('flagRequiresValue interpolates the flag', () => {
    expect(MESSAGES.flagRequiresValue('--config')).toBe('Flag --config requires a value');
  });

  it('unsupportedFlagType interpolates the type', () => {
    expect(MESSAGES.unsupportedFlagType('number')).toBe('Unsupported flag type: number');
  });

  it('configInvalidJson interpolates the path', () => {
    expect(MESSAGES.configInvalidJson('/etc/config.json')).toBe(
      'Failed to parse config file: /etc/config.json',
    );
  });

  it('configValidationFailed is a fixed string', () => {
    expect(MESSAGES.configValidationFailed).toBe('Config validation failed');
  });

  it('pathTraversal interpolates the path and root', () => {
    expect(MESSAGES.pathTraversal('../etc', '/project')).toBe(
      'Path traversal detected: "../etc" resolves outside project root "/project"',
    );
  });

  it('configMustBeJson interpolates the offending path', () => {
    expect(MESSAGES.configMustBeJson('/project/config.yaml')).toBe(
      'Config file must be a JSON file (.json), got: "/project/config.yaml"',
    );
  });
});