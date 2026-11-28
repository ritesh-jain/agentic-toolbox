# 🚀 Cross-Platform AI Agent & Skill Sync Engine

A tool-agnostic configuration pipeline that manages your AI coding personas (`agents`) and automated utility capabilities (`skills`) across multiple projects and platforms.

---

## What This Does

Different AI coding tools expect configuration files in different locations:

| Tool | Expected Location |
|------|-------------------|
| **OpenCode** | `.opencode/` |
| **Claude Code** | `.claude/` |
| **Standard** | `.agents/` |

This package acts as a **single source of truth** that syncs your agents and skills to whatever tool each project uses. No broken symlinks, no cross-platform issues.

---

## Installation

**Published on npm** as `agentic-toolbox`. Requires Node.js `>=20`.

There are **two ways** to use it:

### Option A — Install as a dev dependency (recommended)

```bash
npm install --save-dev agentic-toolbox
# or pin a specific version
npm install --save-dev agentic-toolbox@0.6.0
```

This adds to your `package.json`:

```json
{
  "devDependencies": {
    "agentic-toolbox": "^0.6.0"
  }
}
```

Installing locally adds the `agentic-toolbox` **binary** to your path
(`node_modules/.bin`, and runnable via npm scripts). Every command below can
then call `agentic-toolbox` **directly** — no `npx` needed.

You can optionally add convenience scripts:

```json
{
  "scripts": {
    "toolbox": "agentic-toolbox",
    "toolbox:init": "agentic-toolbox init",
    "toolbox:sync": "agentic-toolbox sync"
  }
}
```

> **Passing flags to an npm script needs a `--` separator.** `npm run toolbox sync --dry-run`
> does **not** work (npm consumes `--dry-run`). Use `npm run toolbox -- sync --dry-run`,
> or the dedicated scripts for the common cases (`npm run toolbox:init`, `npm run toolbox:sync`).

### Option B — Run directly with `npx` (no install)

If you'd rather not add a dependency, invoke it straight from the registry:

```bash
npx agentic-toolbox --help
```

The examples below assume **Option A** (bare `agentic-toolbox`). If you're using
**Option B**, prefix the same command with `npx` (e.g. `npx agentic-toolbox init`).

### Create Config File

Create `agentic-toolbox.json` in your project root:

```json
{
  "targets": ["opencode", "claude"]
}
```

Or let the library generate one for you — `init` writes a default config
(interactively prompting for targets, or `--targets` to skip the prompt):

```bash
agentic-toolbox init             # Option B: npx agentic-toolbox init
agentic-toolbox init --force     # overwrite an existing config
```

### Run Sync

```bash
agentic-toolbox sync                              # Option B: npx agentic-toolbox sync
agentic-toolbox sync --config ./agentic-toolbox.json
agentic-toolbox sync --dry-run                     # preview without writing
```

> Running `agentic-toolbox` with **no command** prints help and exits non-zero —
> it does not implicitly sync.

### Updating

```bash
npm update agentic-toolbox
# or reinstall specific version
npm install --save-dev agentic-toolbox@latest
```

---

## Commands

| Command | Description |
|---------|-------------|
| `agentic-toolbox sync` | Sync agents/skills from toolkit to target dirs |
| `agentic-toolbox` | No command: print help + available commands (non-zero exit) |
| `agentic-toolbox init` | Create a default `agentic-toolbox.json` (`--force` to overwrite) |
| `agentic-toolbox validate` | Validate the config and agent/skill definitions |
| `agentic-toolbox diff` | Show what would change without applying |
| `agentic-toolbox doctor` | Report target-dir contents vs tool-managed files (read-only) |
| `agentic-toolbox --dry-run` | Preview what would be synced without making changes |
| `agentic-toolbox --json` | Emit machine-readable JSON (JSONL) output |
| `agentic-toolbox --config <path>` | Use a non-default config file |
| `agentic-toolbox --targets <list>` | Comma-separated targets to sync |
| `agentic-toolbox --verbose` / `--quiet` | Increase / suppress output |
| `agentic-toolbox --version` / `--help` | Show version / help |

Via optional npm scripts (if you added them above):

```bash
npm run toolbox:init    # → agentic-toolbox init
npm run toolbox:sync    # → agentic-toolbox sync
npm run toolbox -- sync --dry-run   # flags need the `--` separator
```

> These commands assume **Option A** (local dev dependency), so `agentic-toolbox`
> is on your path. Using **Option B** (no install)? Prefix with `npx`, e.g.
> `npx agentic-toolbox sync`.

---

## Configuration

### `agentic-toolbox.json`

Located in the **parent project root** (alongside `package.json`).

| Field | Description |
|-------|-------------|
| `targets` | Array of target platforms: `opencode`, `claude`, or `agents` |

### Example Configurations

Sync to OpenCode only:
```json
{ "targets": ["opencode"] }
```

Sync to both OpenCode and Claude:
```json
{ "targets": ["opencode", "claude"] }
```

Sync to all platforms:
```json
{ "targets": ["opencode", "claude", "agents"] }
```

### Auto-Discovery

If `agentic-toolbox.json` is missing, the engine auto-detects:
- `opencode.json` → targets `.opencode/`
- `claude.json` or `.clauderc` → targets `.claude/`
- Otherwise → targets `.agents/`

### Custom Config Path

```bash
agentic-toolbox --config ./my-custom-config.json
```

---

## Configuration reference

All fields in `agentic-toolbox.json` are optional. The table below lists every
supported field, its type, default value, whether it is currently wired into the
sync engine, and what it does.

| Field | Type | Default | Status | Description |
|-------|------|---------|--------|-------------|
| `targets` | `string[]` | `["agents"]` | Wired | Array of target platforms to sync to: `opencode`, `claude`, or `agents`. |
| `sync.incremental` | `boolean` | `false` | Partial | Manifest-based; skips unchanged files on transform targets (opt-in). |
| `sync.backup` | `boolean` | `true` | Wired | Copies the target directory to `<dir>.bak-<timestamp>` before syncing. |
| `transform.preserveComments` | `boolean` | `false` | Wired | Preserves YAML comments when transforming files (via `parseDocument`). |
| `paths.agents` | `string` | `"agents"` | Wired | Directory (relative to the project root) holding master agent definitions. |
| `paths.skills` | `string` | `"skills"` | Wired | Directory (relative to the project root) holding master skill definitions. |

---

## Repository Structure

### When installed via npm

```
parent-project/
├── package.json
├── agentic-toolbox.json
├── node_modules/agentic-toolbox/
│   ├── package.json         # CLI binary: agentic-toolbox → dist/index.js
│   ├── dist/                # Compiled output + copied assets (generated)
│   │   ├── index.js         # Sync engine entrypoint
│   │   ├── cli/             # CLI command handlers
│   │   ├── core/            # Core sync logic
│   │   ├── agents/          # Agent definitions (copied at build)
│   │   │   ├── Agent.md.sample
│   │   │   └── *.md
│   │   └── skills/          # Skill definitions (copied at build)
│   │       ├── SKILL.md.sample
│   │       └── */           # Skill dirs with SKILL.md
│   ├── AGENTS.md            # Instructions for AI models
│   └── README.md            # This file
├── .opencode/               # Generated (gitignored)
├── .claude/                 # Generated (gitignored)
└── .agents/                 # Generated (gitignored)
```

---

## Creating New Agents

### Option A: Use the Creation Pipeline (Recommended)

The toolkit includes an orchestration agent `agentic-tools-creator` that uses three skills to create agents:

1. **agentic-resource-gatherer** — Searches public repos for similar agents
2. **agent-creator** — Generates the agent file
3. **agentic-tools-creator** — Orchestrates the workflow

Invoke via your AI assistant (Claude/OpenCode) with the agentic-tools-creator agent.

### Option B: Manual Creation

1. Copy the template:

   ```bash
   cp node_modules/agentic-toolbox/dist/agents/Agent.md.sample agents/MyAgent.md
   ```

2. Edit the new file with your agent's configuration

3. Run sync:

   ```bash
   agentic-toolbox            # Option B: npx agentic-toolbox
   ```

### Agent Description Format

Every agent description MUST be a free-flowing paragraph that includes:
- What this agent does (its core capability)
- When to call this agent (trigger conditions)
- What NOT to use it for (exclusions)
- What it returns (for subagents, omit for primary agents)

---

## Creating New Skills

### Option A: Use the Creation Pipeline

Same as agents — use the `agentic-tools-creator` agent with type="skill".

### Option B: Manual Creation

1. Create a directory for the skill:
   ```bash
   mkdir -p skills/my-skill
   ```

2. Copy the template:

   ```bash
   cp node_modules/agentic-toolbox/dist/skills/SKILL.md.sample skills/my-skill/SKILL.md
   ```

3. Edit the new file with your skill's configuration

4. Run sync:

   ```bash
   agentic-toolbox            # Option B: npx agentic-toolbox
   ```

### Skill File Structure

Skills must be placed in a directory with `SKILL.md` as the entrypoint:

```
skills/
└── my-skill/
    ├── SKILL.md           # Main instructions (required)
    ├── template.md        # Optional template
    ├── examples/
    │   └── sample.md      # Optional examples
    └── scripts/
        └── helper.sh      # Optional scripts
```

### Skill Description Format

Every skill description MUST be a free-flowing paragraph that includes:
- What this skill does (its purpose)
- When to invoke it (trigger conditions)
- What NOT to use it for (exclusions)
- What it returns (output structure)

---

## Gitignore

Add these to your parent project's `.gitignore`:

```gitignore
# AI Agent Toolkit - Generated directories
.opencode/
.claude/
.agents/
```

---

## Platform Compatibility

This toolkit works with both Claude and OpenCode. Agent files use a superset of both platforms' configuration options:

| Feature | Claude | OpenCode |
|---------|--------|----------|
| Tool control | `tools` field | `permission` field |
| Model selection | `model` aliases | `provider/model-id` |
| Permission modes | `permissionMode` | `permission` object |
| Turn limits | `maxTurns` | `steps` |
| Memory | `memory` field | Not supported |
| MCP servers | `mcpServers` field | Not in agents |

For detailed field documentation, see `agents/Agent.md.sample`.

---

## How It Works

The sync engine (`dist/index.js`, published as `agentic-toolbox` binary) reads your master agent/skill files (which contain a **superset** of all platform fields), then **transforms** them per target:

- **For OpenCode**: Strips Claude-only fields (`tools`, `disallowedTools`, `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `hooks`, `memory`, `background`, `effort`, `isolation`, `initialPrompt`)
- **For Claude**: Strips OpenCode-only fields (`permission`, `mode`, `temperature`, `steps`, `disable`, `prompt`, `hidden`, `top_p`, `reasoningEffort`, `textVerbosity`)
- **For Standard**: No transformation (keeps all fields)

This means you maintain **one master file** per agent/skill, and get platform-optimized configs automatically.

---

## Troubleshooting

### Sync not working

1. Verify `agentic-toolbox.json` exists in project root
2. Check the toolkit is installed:
   ```bash
   ls node_modules/agentic-toolbox/dist/index.js
   npx agentic-toolbox --config ./agentic-toolbox.json
   ```

### Wrong target directory

Check your `agentic-toolbox.json` `targets` value, or let auto-discovery work by removing the config file.

---

## License

MIT — See LICENSE for details.