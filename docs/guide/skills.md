# Creating New Skills

## Option A — Creation pipeline

Use the `agentic-tools-creator` agent with type="skill" (same pipeline as agents).

## Option B — Manual

1. Create the skill directory:
   ```bash
   mkdir -p skills/my-skill
   ```
2. Copy the template:
   ```bash
   cp node_modules/agentic-toolbox/dist/skills/SKILL.md.sample skills/my-skill/SKILL.md
   ```
3. Edit the file's frontmatter + instructions.
4. Sync:
   ```bash
   agentic-toolbox sync        # Option B (npx): npx agentic-toolbox sync
   ```

## File structure

```
skills/my-skill/
├── SKILL.md           # required entrypoint
├── template.md        # optional
├── examples/          # optional
└── scripts/           # optional
```

## Description format

Every skill `description` MUST be a free-flowing paragraph covering:

- What it does (purpose)
- When to invoke it (triggers)
- What NOT to use it for (exclusions)
- What it returns (output structure)

See `skills/SKILL.md.sample` for the full field reference.
