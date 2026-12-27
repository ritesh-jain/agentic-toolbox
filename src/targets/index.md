# src/core/sync/targets — Platform targets & the OOP transform (whitelist)

## What this is

A "target" is a platform the toolkit syncs _to_ — OpenCode (`.opencode/`),
Claude Code (`.claude/`), or the neutral standard (`.agents/`). This folder
defines each target as a small class whose only job is to declare the
platform's frontmatter **whitelist**: the fields that platform keeps when an
agent is transformed for it. The shared [`BaseTarget`](#basetargetts--the-shared-transform-engine)
implements the actual filtering once, so adding or tweaking a platform is a
data change, not new logic.

This OOP whitelist is the transform **`sync` actually uses**. It is the mirror
image of the functional pipeline in [`core/transform`](../../transform/index.md),
which expresses the same policy as a _blacklist_ (`stripFields` in `@types`)
for the `diff` command. Two implementations of one idea — the codebase's main
known duplication. This folder documents the whitelist side; the parent
indexes cross-reference the other.

## Contents

### `base-target.ts` — the shared transform engine

**Purpose:** implement platform frontmatter filtering once, so each platform
only declares _what it keeps_ instead of reimplementing the transform.
**Responsible for:** the shared whitelist mechanics — subclasses supply
`name`, `directory`, and `includeFields` (readonly whitelist); this class
applies them. Two behaviors define it:

- **`transforms` getter** — `true` iff the whitelist is non-empty. `syncTarget`
  reads this to route agents: transform targets go through
  read→transform→atomic-write; the passthrough target goes through the merger
  copy. Emptiness is _meaning_, not absence.
- **`transform(content, preserveComments)`** — parses frontmatter into a
  `yaml` Document (comment-safe), `delete`s every key not in the whitelist,
  re-stringifies, and reassembles with the closing delimiter on its own line
  (the separator invariant — see [reassembler](../../transform/reassembler/index.md)).
  No frontmatter, an empty whitelist, or missing delimiters ⇒ content returned
  unchanged. The `preserveComments` parameter is accepted for signature
  compatibility with the functional path but intentionally unused here (the
  Document path always preserves formatting anyway).

### `index.ts` — the registry

**Purpose:** hand out the right target instance by name, so callers never
construct targets themselves.
**Responsible for:** the `INSTANCES` registry mapping each `Target` to its
singleton class instance; `getTarget(name)` returns it (throwing on unknown
names) and `getTargetNames()` lists the keys. Singletons are safe because
targets are stateless declarations. The file also re-exports the config view
from [`config/`](config/index.md) (`getTargetConfig`, `TARGET_CONFIGS`, …) —
data and behavior registries, side by side, keyed by the same union.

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
- [`config/`](config/index.md) — the _derived_ config view. **Purpose:**
  bridge `@types` definitions into the sync layer. **Responsible for:**
  re-exporting `TARGET_CONFIGS = TARGET_DEFINITIONS` (directory + flags +
  blacklists) and `getTargetConfig` — data, not behavior, distinct from the
  instances here.

### Tests

`base-target.test.ts` (new with the glue fix) pins the OOP contract:
whitelist keeps/drops correctly and the closing delimiter is never glued to
the body; `targets.test.ts` covers the registry and `getStripFields` bridge.
End-to-end whitelist behavior is further exercised by the sync suites in
[sync-target](../sync-target/index.md).

## How it fits together

`syncTarget` obtains the instance via `getTarget(targetName)`, reads
`transforms` for routing, and calls `transform()` per agent file. The
_metadata_ side (directory, functional blacklists) comes from
[`config/`](config/index.md) ← `@types`; the _behavior_ side (transform) comes
from these classes. Both key off the `Target` union, so platforms can't drift
in identity — only field policy can (whitelist here vs blacklist in
`@types`/functional pipeline), which is the unification debt to unwind.

## Key ideas & gotchas

- **Whitelist semantics:** unlisted = dropped (except empty list = keep all).
  A new master field vanishes from opencode/claude output until allow-listed
  here, but survives untouched in `.agents/`.
- **Policy lives in two places.** `includeFields` (these classes) governs
  `sync`; `stripFields` (`@types`) governs `diff`. Change one without the
  other and the two commands diverge. Derived view:
  [`config/`](config/index.md).
- **Reassembly invariant applies here too.** `BaseTarget.transform` joins
  `opening + yaml + closing + "\n\n" + body` — the same separator fix as the
  functional reassembler. Touch the join, check all three sites.
