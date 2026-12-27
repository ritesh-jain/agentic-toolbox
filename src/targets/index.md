# src/targets — Platform targets & the OOP transform (whitelist)

## What this is

A "target" is a platform the toolkit syncs _to_ — OpenCode (`.opencode/`),
Claude Code (`.claude/`), or the neutral standard (`.agents/`). This folder
defines each target as a small `BaseTarget` subclass whose only job is to
declare the platform's frontmatter **whitelist**: the fields that platform
keeps when an agent is transformed for it. The shared [`BaseTarget`](base-target/index.md)
implements the actual filtering once, so adding or tweaking a platform is a
data change, not new logic.

This OOP whitelist is the transform **both `sync` and `diff` actually use** —
there is no separate functional pipeline (`src/transform` was absorbed
into `targets/base-target/frontmatter.ts`). Preview always equals write.

## Contents

### `base-target/` — the shared transform engine

**Purpose:** implement platform frontmatter filtering once, so each platform
only declares _what it keeps_ instead of reimplementing the transform.
**Responsible for:** the shared whitelist mechanics — subclasses supply
`name`, `directory`, `description`, `includeFields` (readonly whitelist),
optional `agentsDir`/`skillsDir` (destination layout) and `discoveryMarkers`;
`BaseTarget` applies them. Two behaviors define it:

- **`transforms` getter** — `true` iff the whitelist is non-empty. `syncTarget`
  reads this to route agents: transform targets go through
  read→transform→atomic-write; the passthrough target goes through the merger
  copy. Emptiness is _meaning_, not absence.
- **`transform(content, { preserveComments })`** — parses frontmatter into a
  `yaml` Document (comment-safe), `delete`s every key not in the whitelist,
  optionally strips comment/blank-line metadata (`preserveComments=false`),
  re-stringifies, and reassembles with the closing delimiter on its own line
  (the separator invariant). No frontmatter, an empty whitelist, or missing
  delimiters ⇒ content returned unchanged.

### `index.ts` — the registry

**Purpose:** hand out the right target instance by name, so callers never
construct targets themselves.
**Responsible for:** the `INSTANCES` registry mapping each `Target` to its
singleton class instance, enforced at compile time by
`satisfies Record<Target, BaseTarget>` (omitting a target, or adding one not
in `TARGET_NAMES`, is a type error). `getTarget(name)` returns it (throwing
a structured `ConfigError` on unknown names) and `getTargetNames()` lists the
keys. Singletons are safe because targets are stateless declarations. Also
derives `getTargetConfig`, `TARGET_CONFIGS`, `TARGET_OPTIONS`, `getAllTargetConfigs`,
`isValidTarget`, `validateTarget`, `validateTargets` from the instances — one
source of truth for target identity and metadata.

### Subfolders (one per platform)

- [`opencode/`](opencode/index.md) — `.opencode/`. **Purpose:** declare
  OpenCode's field policy. **Responsible for:** keeping OpenCode fields (mode,
  permission, temperature, steps, color, …) and dropping Claude-only ones.
- [`claude/`](claude/index.md) — `.claude/`. **Purpose:** declare Claude
  Code's field policy (mirror image of opencode). **Responsible for:** keeping
  Claude fields (tools, permissionMode, maxTurns, …), dropping OpenCode-isms.
- [`agents/`](agents/index.md) — `.agents/`. **Purpose:** provide the neutral
  standard output (and universal default). **Responsible for:** declaring an
  **empty whitelist = passthrough** (no transform; merger copy path) — keeps
  every field verbatim.

### Tests

`base-target/base-target.test.ts` pins the OOP contract: whitelist keeps/drops
correctly, the closing delimiter is never glued to the body, both
`preserveComments` modes behave, and layout/discovery hooks are exposed.
`base-target/frontmatter.test.ts` + `frontmatter.edge.test.ts` cover the
Document-path utilities. `targets.test.ts` covers the registry and validation
helpers. End-to-end whitelist behavior is further exercised by the sync suites
in [sync](../sync/index.md).

## How it fits together

`syncTarget` obtains the instance via `getTarget(targetName)`, reads
`transforms` for routing, calls `transform(content, { preserveComments })` per
agent file, and uses `agentsDir`/`skillsDir` for destination paths. `diff`
calls the same method — the same transform — so preview always equals write.
Target metadata (directory, description, discovery markers) is derived from the
instances; all keyed off the `Target` union defined via `TARGET_NAMES` in
`@types`, so platforms can't drift in identity.

## Key ideas & gotchas

- **Whitelist semantics:** unlisted = dropped (except empty list = keep all).
  A new master field vanishes from opencode/claude output until allow-listed
  here, but survives untouched in `.agents/`.
- **One policy, not two.** `includeFields` (these classes) is the single
  source of field policy for both `sync` and `diff` — the old `stripFields`
  blacklist / `transformAgents` flag in `@types` is gone. Change the whitelist
  here and both commands move together.
- **Reassembly invariant applies here too.** `BaseTarget.transform` joins
  `opening + yaml + closing + "\n\n" + body` — the separator fix lives in one
  place (`reassembleFrontmatter` in `frontmatter.ts`). Touch the join, check
  all consumers.
