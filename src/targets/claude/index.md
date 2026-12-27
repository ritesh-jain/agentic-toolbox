# src/core/sync/targets/claude — The Claude Code target definition

## What this is

The Claude counterpart to the [opencode target](../opencode/index.md): a pure
declaration of where Claude files go (`.claude/`) and which frontmatter fields
Claude Code keeps when an agent is transformed for it. Like its sibling, it
holds no logic — [`BaseTarget`](../base-target.ts) does the filtering, this
class just supplies the data. Reading the two whitelists side by side is the
fastest way to understand the superset-frontmatter model: one master file,
each platform keeping its own slice.

## Contents

### `claude.target.ts` — `ClaudeTarget`

- `name = 'claude'`, `directory = '.claude'`.
- `includeFields`: `name`, `description`, `model`, `color`, `tools`,
  `disallowedTools`, `permissionMode`, `maxTurns`, `skills`, `mcpServers`,
  `hooks`, `memory`, `background`, `effort`, `isolation`, `initialPrompt`.
  These are Claude Code's subagent frontmatter knobs. Notably _absent_ are
  the OpenCode-isms (`mode`, `permission`, `temperature`, `steps`, `top_p`,
  `disable`, `hidden`, `prompt`) — an agent synced to `.claude/` loses them,
  just as an opencode-bound agent loses the Claude-only ones here. That
  symmetry is the whole point of per-target stripping.
- Non-empty whitelist ⇒ `transforms` is true ⇒ `syncTarget` uses the transform
  write path (read → transform → atomic write) for claude agents; skills copy
  via the merger as on every target.

### Tests

No dedicated suite in this folder; coverage comes from
[`base-target.test.ts`](../../base-target.test.ts) (generic whitelist behavior
via the opencode/agents targets) and registry assertions in `targets.test.ts`.
The Claude list itself is verified indirectly by sync integration tests when
the claude target is exercised.

## How it fits together

[`getTarget('claude')`](../index.ts) returns the `ClaudeTarget` singleton.
`syncTarget` consults `transforms` for routing and calls
`target.transform(...)` per agent; `directory` must match
`TARGET_DEFINITIONS.claude` in `@types/targets`. The functional pipeline's
blacklist for claude (in `@types`) is the mirror image of this whitelist —
again, two expressions of one policy (see [targets/index.md](../index.md)).

## Key ideas & gotchas

- **Mirror-image policy.** OpenCode keeps `permission`/`mode`/`temperature`;
  Claude keeps `tools`/`permissionMode`/`maxTurns`. When adding a field to a
  master agent, decide which platform(s) own it and update the matching
  whitelist(s) — a field in neither list is dropped _everywhere_ by sync.
- **`color` is kept by both.** It's the one "cosmetic" field both platforms
  accept; harmless, and consistent with the frontmatter samples.
- **Claude has no central agent-registry config** (unlike OpenCode's
  `opencode.json` `agents`), so for Claude the synced `.claude/agents/*.md`
  files _are_ the registration — markdown discovery only. Any future
  config-generation work is OpenCode-specific by necessity.
