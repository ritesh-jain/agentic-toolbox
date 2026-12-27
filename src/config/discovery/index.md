# src/core/config/discovery — Zero-configuration target guessing

## What this is

Discovery answers one forgiving question: _"The user never wrote an
`agentic-toolbox.json` — can we still do something sensible?"_ Instead of
erroring on a missing config, the loader falls back here, which inspects the
project root for hints of which platform the user is on and synthesizes a
minimal config targeting it. It exists so a first run (`agentic-toolbox sync`
in a fresh project) does the obvious thing rather than demanding setup first.

This is deliberately the _shallowest_ logic in `core/config`: three existence
checks and a default. It guesses; it never tries to be clever.

## Contents

### `discovery.ts` — the guesses

`discoverConfig(projectRoot)` checks, in order:

1. **`opencode.json` present → target `opencode`.** An OpenCode config at the
   root is the strongest signal the user lives in OpenCode.
2. **`claude.json` or `.clauderc` present → target `claude`.** Either Claude
   flavor marker selects the Claude target.
3. **Otherwise → target `agents`** (the neutral standard directory). This is
   also the loader's final default, so a totally empty project syncs to
   `.agents/` rather than failing.

`getDiscoveredTargets()` is a thin convenience returning just the target list.

The returned config contains _only_ `targets` — no agent/skill selection, no
sync options. That's intentional: discovery is a bootstrap heuristic, and the
loader's defaults (empty selection = sync none, conflict = warn) fill the rest.
In practice this means a discovered config syncs nothing until the user adds
selections — discovery picks the _destination_, not the _content_.

### Tests

`discovery.test.ts` covers each branch (opencode marker, both claude markers,
and the empty-project default) using temp directories. It protects the
priority order: opencode wins over claude when both markers exist.

## How it fits together

Discovery is a fallback inside `loadConfig` (see [loader](../loader/index.md)):
the loader sanitizes the config path, and _only if the file doesn't exist_
calls `discoverConfig`. Any real `agentic-toolbox.json` always takes
precedence — discovery never overrides an explicit config. The synthesized
config then flows through the same schema validation and target resolution as
a hand-written one, so there's exactly one path for "what config do we act on."

## Key ideas & gotchas

- **Root-only, shallow heuristics.** It looks at the project root only and
  checks mere file _existence_ — it never parses `opencode.json`. A stray
  empty `opencode.json` therefore selects the opencode target. Acceptable for
  a bootstrap guess; don't build features on its precision.
- **Empty selection is the safety net.** Because discovery returns no
  `agents`/`skills`, a first sync into a guessed target writes nothing until
  selections exist. The guess chooses _where_, never _what_.
- **Precedence is fixed:** opencode > claude > agents. If you add a platform,
  add its marker check here _in the right position_ — order is behavior.
