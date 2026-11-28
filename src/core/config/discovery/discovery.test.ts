import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { discoverConfig, getDiscoveredTargets } from '@/core/config/discovery/discovery.js';

let projectRoot: string;

beforeEach(() => {
  projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'atx-discovery-'));
});

afterEach(() => {
  fs.rmSync(projectRoot, { recursive: true, force: true });
});

describe('discoverConfig (discovery.ts)', () => {
  it('detects opencode.json', () => {
    fs.writeFileSync(path.join(projectRoot, 'opencode.json'), '{}');

    expect(discoverConfig(projectRoot)).toEqual({ targets: ['opencode'] });
  });

  it('detects claude.json', () => {
    fs.writeFileSync(path.join(projectRoot, 'claude.json'), '{}');

    expect(discoverConfig(projectRoot)).toEqual({ targets: ['claude'] });
  });

  it('detects .clauderc', () => {
    fs.writeFileSync(path.join(projectRoot, '.clauderc'), '{}');

    expect(discoverConfig(projectRoot)).toEqual({ targets: ['claude'] });
  });

  it('prefers opencode.json when both opencode and claude configs exist', () => {
    fs.writeFileSync(path.join(projectRoot, 'opencode.json'), '{}');
    fs.writeFileSync(path.join(projectRoot, 'claude.json'), '{}');

    expect(discoverConfig(projectRoot)).toEqual({ targets: ['opencode'] });
  });

  it('defaults to agents when no config files exist (empty dir)', () => {
    expect(discoverConfig(projectRoot)).toEqual({ targets: ['agents'] });
  });
});

describe('getDiscoveredTargets (discovery.ts)', () => {
  it('returns the discovered targets for an opencode project', () => {
    fs.writeFileSync(path.join(projectRoot, 'opencode.json'), '{}');

    expect(getDiscoveredTargets(projectRoot)).toEqual(['opencode']);
  });

  it('returns the default agents target for an empty directory', () => {
    expect(getDiscoveredTargets(projectRoot)).toEqual(['agents']);
  });
});