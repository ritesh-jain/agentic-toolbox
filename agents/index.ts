// Inventory of custom agents shipped by the toolkit — the single source of truth.
// Add an entry here whenever you add `agents/<name>.md`; the `init` command reads
// AGENT_OPTIONS to render the agent-selection screen.
export const AGENTS: Record<string, { description: string }> = {
  'agentic-tools-creator': {
    description: 'Creates agents and skills via the resource-gatherer → creator pipeline',
  },
  'project-planner': {
    description: 'Orchestrates end-to-end project planning',
  },
} as const satisfies Record<string, { description: string }>;

/** Union of agent names, derived from the inventory (no manual sync). */
export type AgentName = keyof typeof AGENTS;

/** Checkbox options (name/value/description) for the `init` agent selection. */
export const AGENT_OPTIONS = Object.keys(AGENTS).map((name) => ({
  name,
  value: name,
  description: AGENTS[name].description,
}));
