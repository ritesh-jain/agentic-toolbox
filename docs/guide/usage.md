# Usage & Configuration

> Full usage guide. The [README](../../README.md) is the quick start.

## Configuration

`agentic-toolbox.json` lives in the **project root** (alongside `package.json`).

| Field     | Description                                                  |
| --------- | ------------------------------------------------------------ |
| `targets` | Array of target platforms: `opencode`, `claude`, or `agents` |

### Examples

```json
{ "targets": ["opencode"] }                          // OpenCode only
{ "targets": ["opencode", "claude"] }                // both
{ "targets": ["opencode", "claude", "agents"] }      // all
```

### Auto-Discovery

If `agentic-toolbox.json` is missing: `opencode.json` → opencode; `claude.json`/`.clauderc` → claude; else `agents`.

### Custom Config Path

```bash
agentic-toolbox --config ./my-custom-config.json
```

## Configuration reference

All fields are optional.

| Field                        | Type       | Default              | Status | Description                                                                                                                    |
| ---------------------------- | ---------- | -------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `version`                    | `number`   | `1`                  | Wired  | Config schema version. Optional (legacy configs omit it). Rejected if newer than the supported version.                        |
| `targets`                    | `string[]` | `["agents"]`         | Wired  | Target platforms: `opencode`, `claude`, `agents`.                                                                              |
| `agents`                     | `string[]` | `[]`                 | Wired  | Agent names to sync (empty = none).                                                                                            |
| `skills`                     | `string[]` | `[]`                 | Wired  | Skill names to sync (empty = none).                                                                                            |
| `sync.backup`                | `boolean`  | `true`               | Wired  | Copies the target into `<dir>/.bak-<timestamp>` before syncing.                                                                |
| `sync.conflict`              | `enum`     | `warn`               | Wired  | When a file exists: `overwrite` (replace) / `warn` (skip + warn) / `backup` (overwrite with backup). CLI: `--conflict <mode>`. |
| `transform.preserveComments` | `boolean`  | `false`              | Wired  | Preserves YAML comments (via `parseDocument`).                                                                                 |
| `paths.agents`               | `string`   | `"agents"`           | Wired  | Master agent dir (relative to project root).                                                                                   |
| `paths.skills`               | `string`   | `"skills"`           | Wired  | Master skill dir (relative to project root).                                                                                   |
| `paths.manifest`             | `string`   | `".agentic-toolbox"` | Wired  | Directory (relative to project root) for per-target sync manifests (`<dir>/<target>.json`).                                    |

## How It Works

Master agent/skill files hold a **superset** of all platform fields; the engine transforms per target:

- **OpenCode**: strips 12 Claude-only fields (`tools`, `disallowedTools`, `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `hooks`, `memory`, `background`, `effort`, `isolation`, `initialPrompt`).
- **Claude**: strips 10 OpenCode-only fields (`permission`, `mode`, `temperature`, `steps`, `disable`, `prompt`, `hidden`, `top_p`, `reasoningEffort`, `textVerbosity`).
- **Standard (`agents`)**: no transform.

## Platform Compatibility

| Feature          | Claude           | OpenCode            |
| ---------------- | ---------------- | ------------------- |
| Tool control     | `tools`          | `permission`        |
| Model            | `model` aliases  | `provider/model-id` |
| Permission modes | `permissionMode` | `permission`        |
| Turn limits      | `maxTurns`       | `steps`             |
| Memory           | `memory`         | Not supported       |
| MCP servers      | `mcpServers`     | Not in agents       |

See `agents/Agent.md.sample` for the full field reference.

## Repository Structure (installed)

```
node_modules/agentic-toolbox/
├── package.json          # bin: agentic-toolbox → dist/esm/index.js
├── dist/                 # esm/ + cjs/ + agents/ + skills/ (assets)
├── AGENTS.md
└── README.md
```

## Troubleshooting

**Sync not working**

1. Verify `agentic-toolbox.json` exists in the project root.
2. Check the binary: `ls node_modules/agentic-toolbox/dist/esm/index.js`, then `npx agentic-toolbox --config ./agentic-toolbox.json`.

**Wrong target directory** — check `targets`, or remove the config to use auto-discovery.

**`npm run toolbox sync --dry-run` doesn't pass the flag** — npm needs `--`: `npm run toolbox -- sync --dry-run`.
