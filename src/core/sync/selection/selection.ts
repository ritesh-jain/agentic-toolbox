// Selection: which agents/skills to sync (empty/omitted = sync none).
import type { LoadedConfig } from '@/types/index.js';

export interface Selector {
  /** True if the agent file (e.g. "name.md") is selected. */
  agent(file: string): boolean;
  /** True if the skill directory is selected. */
  skill(dir: string): boolean;
}

export function createSelector(config: LoadedConfig): Selector {
  const agents = config.agents ?? [];
  const skills = config.skills ?? [];
  return {
    agent: (file) => agents.includes(file.replace(/\.md$/, '')),
    skill: (dir) => skills.includes(dir),
  };
}