---
name: agent-creator
description: >
  Creates new agent definitions for AI platforms (Claude and OpenCode).
  Use when asked to create a new agent, add a new AI persona, or build
  specialized assistants for specific tasks. Returns a complete agent
  file with proper frontmatter, system prompt, and cross-platform
  compatibility.
---

## What I Do

I create new agent definitions that work across multiple AI platforms. I
handle the entire workflow from requirements gathering to file creation,
ensuring all specification fields are included and the system prompt is
effective.

## When to Use Me

Use this skill when:

- Creating a new agent for your project
- Building specialized AI assistants
- Adding new personas with specific capabilities
- Converting manual procedures into agent workflows

## Instructions

### Step 1: Gather Requirements

Ask the user for:

- **Agent name** (lowercase, hyphens only, must match file name)
- **Purpose** (what this agent does)
- **Trigger conditions** (when to call it)
- **Exclusions** (what NOT to use it for)
- **Expected output** (what it returns)
- **Technical domain** (languages, frameworks, specializations)
- **Permission level** (read-only, full access, etc.)
- **Target platforms** (claude, opencode, or both)

### Step 2: Write Agent Frontmatter

The agent file must contain YAML frontmatter followed by a system prompt.

Read [AGENT_TEMPLATE.md](references/AGENT_TEMPLATE.md) for the complete
agent format with all fields documented.

Read [frontmatter.md](references/frontmatter.md) for detailed field
constraints, validation rules, and the VoltAgent frontmatter pattern
(description starting with "Use this agent when...", name format,
tools, model, platform-specific fields).

Read [prompt.md](references/prompt.md) for the complete system prompt
structure (role intro, "When invoked:" steps, checklist, detailed
sections, Communication Protocol, Development Workflow, Delivery
Notification, Integration with other agents).

Based on the target platforms:

- **Single target** (`claude` or `opencode`): Include only fields for
  that platform
- **Multiple targets**: Include all fields for all targets (superset)

Follow the template to write the frontmatter for your agent.

### Step 3: Write System Prompt

The Markdown body after frontmatter contains the system prompt. Follow
the VoltAgent pattern documented in [prompt.md](references/prompt.md):

- **1. Role/Persona intro** — "You are a senior [role] with expertise in..."
- **2. "When invoked:" section** — Numbered steps (1-4) for what happens
  on invocation
- **3. Checklist** — Emoji-prefixed items
- **4. Detailed topic sections** — Headers with sub-bullets for each
  domain area
- **5. Communication Protocol** — JSON context query for required inputs
- **6. Development Workflow** — 3 phases (Analysis, Implementation,
  Excellence/Review)
- **7. Progress tracking** — JSON status object
- **8. Delivery notification** — Template string summarizing completed
  work
- **9. Integration with other agents** — Section listing collaborators

Follow the reference to write a clear, actionable system prompt for
your agent.

### Step 4: Validate

Read [validation.md](references/validation.md) for the complete
validation checklist.

Run through the checklist to ensure your agent follows all conventions.

**Validation checklist:**

- [ ] Frontmatter: name (lowercase, hyphens), description (starts with
      "Use this agent when..."), tools, model
- [ ] System prompt: Role intro, "When invoked:" steps, checklist,
      detailed sections
- [ ] Communication Protocol: JSON context query for required inputs
- [ ] Development Workflow: 3 phases with progress tracking JSON
- [ ] Delivery notification template
- [ ] Integration with other agents section

### Step 5: Output Format

This skill returns structured content for the calling agent to write to
files. Use XML-style `<file>` tags with a `path` attribute for each
file.

**Note:** The parent agent is responsible for creating files at the
appropriate location. This skill only provides the file contents. The
parent agent will determine where to place the agent file based on its
configuration and user preferences.

**Single file output:**

````xml
<file path="/[AgentName].md">
---
name: [agent-name]
description: "Use this agent when..."
mode: subagent
model: inherit
tools: Read, Grep, Glob
---

You are a senior [role]...

## When invoked:

1. [First step]
2. [Second step]
3. [Third step]

...

## Communication Protocol

### [Context Name]

[Description of what context is needed]

```json
{
  "requesting_agent": "[agent-name]",
  "request_type": "get_[context]_context",
  "payload": {
    "query": "[specific information needed]"
  }
}
````

...

## Development Workflow

### Phase 1 — [Phase Name]

[Description]

### Phase 2 — [Phase Name]

[Description]

### Phase 3 — [Phase Name]

[Description]

...

## Integration with other agents

- [agent-name] — [collaboration description]
- [agent-name] — [collaboration description]
</file>

````

### Step 6: Summary

After returning the file content, provide a brief summary of what was
created:

```markdown
## Summary

Created agent: [agent-name]

- [AgentName].md: Agent file with frontmatter and system prompt
- Platforms: [list of supported platforms]
- Mode: [primary/subagent/all]
````

## Examples

See the [assets/examples/](assets/examples/) directory for complete
examples:

- [read-only-researcher.md](assets/examples/read-only-researcher.md) -
  Read-only code analysis agent
- [code-reviewer.md](assets/examples/code-reviewer.md) - Code review
  agent with specific tools
- [docs-writer.md](assets/examples/docs-writer.md) - Documentation
  generation agent
