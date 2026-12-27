// Inventory of custom skills shipped by the toolkit — the single source of truth.
// Add an entry here whenever you add `skills/<name>/SKILL.md`; the `init` command
// reads SKILL_OPTIONS to render the skill-selection screen.
export const SKILLS = {
  'agent-creator': { description: 'Creates new agent definitions from requirements' },
  'agentic-resource-gatherer': { description: 'Searches public repos for similar agents/skills' },
  'git-release': { description: 'Drafts releases and changelogs from merged PRs' },
  'skill-creator': { description: 'Creates new skill definitions following the spec' },
  'requirements-gatherer': { description: 'Gathers and clarifies project requirements' },
  'task-breakdown': { description: 'Decomposes work into verifiable tasks' },
  'milestone-planner': { description: 'Groups tasks into shippable milestones' },
  'scope-cutter': { description: 'Identifies scope to cut or defer' },
} as const satisfies Record<string, { description: string }>;

/** Union of skill names, derived from the inventory (no manual sync). */
export type SkillName = keyof typeof SKILLS;

/** Checkbox options (name/value/description) for the `init` skill selection. */
export const SKILL_OPTIONS = (Object.keys(SKILLS) as SkillName[]).map((name) => ({
  name,
  value: name,
  description: SKILLS[name].description,
}));
