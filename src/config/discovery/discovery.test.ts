import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import { discoverConfig, getDiscoveredTargets } from './discovery';

let projectRoot: string;

beforeEach(() => {
  projectRoot = mkdtempSync(join(tmpdir(), 'atx-discovery-'));
});

afterEach(() => {
  rmSync(projectRoot, { recursive: true, force: true });
});

describe('discoverConfig (discovery.ts)', () => {
  it('detects opencode.json', () => {
    writeFileSync(join(projectRoot, 'opencode.json'), '{}');

    expect(discoverConfig(projectRoot)).toEqual({ targets: ['opencode'] });
  });

  it('detects claude.json', () => {
    writeFileSync(join(projectRoot, 'claude.json'), '{}');

    expect(discoverConfig(projectRoot)).toEqual({ targets: ['claude'] });
  });

  it('detects .clauderc', () => {
    writeFileSync(join(projectRoot, '.clauderc'), '{}');

    expect(discoverConfig(projectRoot)).toEqual({ targets: ['claude'] });
  });

  it('prefers opencode.json when both opencode and claude configs exist', () => {
    writeFileSync(join(projectRoot, 'opencode.json'), '{}');
    writeFileSync(join(projectRoot, 'claude.json'), '{}');

    expect(discoverConfig(projectRoot)).toEqual({ targets: ['opencode'] });
  });

  it('defaults to agents when no config files exist (empty dir)', () => {
    expect(discoverConfig(projectRoot)).toEqual({ targets: ['agents'] });
  });
});

describe('getDiscoveredTargets (discovery.ts)', () => {
  it('returns the discovered targets for an opencode project', () => {
    writeFileSync(join(projectRoot, 'opencode.json'), '{}');

    expect(getDiscoveredTargets(projectRoot)).toEqual(['opencode']);
  });

  it('returns the default agents target for an empty directory', () => {
    expect(getDiscoveredTargets(projectRoot)).toEqual(['agents']);
  });
});
