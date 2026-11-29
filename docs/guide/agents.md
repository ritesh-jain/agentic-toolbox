# Creating New Agents

## Option A — Creation pipeline (recommended)

The toolkit ships an orchestration agent `agentic-tools-creator` that uses three skills:

1. **agentic-resource-gatherer** — finds similar agents in public repos
2. **agent-creator** — generates the agent file
3. **agentic-tools-creator** — orchestrates the flow

Invoke it via your AI assistant (Claude/OpenCode).

## Option B — Manual

1. Copy the template:
   ```bash
   cp node_modules/agentic-toolbox/dist/agents/Agent.md.sample agents/MyAgent.md
   ```
2. Edit the file's frontmatter + system prompt.
3. Sync:
   ```bash
   agentic-toolbox sync        # Option B (npx): npx agentic-toolbox sync
   ```

## Description format

Every agent `description` MUST be a free-flowing paragraph covering:

- What the agent does (capability)
- When to call it (triggers)
- What NOT to use it for (exclusions)
- What it returns (for subagents; omit for primary agents)

See `agents/Agent.md.sample` for the full cross-platform field reference.
