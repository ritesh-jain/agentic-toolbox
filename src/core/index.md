# src/core — Domain logic: config, transform, sync

## What this is

`core` is the toolkit's brain: everything that is _about agents, skills,
config, and platforms_, as opposed to terminal plumbing (`cli`) or raw
infrastructure (`utils`). Given a loaded config and master files, `core`
decides what to sync, rewrites each platform's frontmatter correctly, writes
target trees safely (backups, conflicts, atomicity), and records what it did.
It may import `types` and `utils` only — never `cli` — so the same engine
could be driven by a different front-end (tests drive it directly, for one).

Its three subdomains form a pipeline of increasing specificity: [config](config/index.md)
decides _what the user asked for_, [transform](transform/index.md) knows _how
a file changes per platform_, and [sync](sync/index.md) _orchestrates writing
it all_ with backups, conflicts, and manifests. The one structural wart to
know about: the transform concept is implemented twice (functional pipeline
here vs. OOP targets under sync) — each subdomain's index documents its side
and the reconciliation debt.

## Contents

### [`config/`](config/index.md) — load · validate · discover

**Purpose:** turn a JSON file (or its absence) into a config the rest of the
system can trust without re-checking.
**Responsible for:** the full config lifecycle — sanitized loading
([loader](config/loader/index.md)), collective hand-rolled validation +
versioning + defaults ([schema](config/schema/index.md)), zero-config
auto-discovery ([discovery](config/discovery/index.md)), and target
resolution. Every command starts here; nothing downstream re-validates.

### [`transform/`](transform/index.md) — the functional pipeline

**Purpose:** rewrite a master file's frontmatter for one platform (the engine
behind `diff` previews).
**Responsible for:** the parse → strip (blacklist) → reassemble pipeline plus
the comment-preserving Document path, exposed as `transformAgentContent`.
⚠ Duplicates the sync engine's OOP whitelist transform — shared `yaml`
parser, divergent field policy and reassembly (see its index's debt note).

### [`sync/`](sync/index.md) — the engine

**Purpose:** turn masters + config into correct per-platform output trees,
safely and repeatably — this is where sync behavior actually lives.
**Responsible for:** orchestration ([sync-orchestrator](sync/sync-orchestrator/index.md):
fan-out per target) and the per-target lifecycle in
[sync-target](sync/sync-target/index.md) (`prepareTarget`: backup
`agents/`+`skills/` → `backups/<ts>`, cleanup preserving `backups/`, mkdir),
writing agents via OOP [`targets/`](sync/targets/index.md) or
[`merger`](sync/merger/index.md) copy, skills via merger, gating every write
by [`selection`](sync/selection/index.md) + [`conflict`](sync/conflict.ts),
and recording the [`manifest`](sync/manifest/index.md).

### `index.ts`

Barrel re-exporting sync, transform, and config — the `@core` surface `cli`
imports (`loadConfig`, `syncToTargets`, `transformAgentContent`,
`createDefaultConfig`, `getTargetConfig`, `loadManifest`, …).

## How it fits together

A run flows: `cli` loads config ([config](config/index.md)) → `sync`
orchestrates per-target writes, consulting
[selection](sync/selection/index.md)/[conflict](sync/conflict.ts) and using
[targets](sync/targets/index.md)/[merger](sync/merger/index.md) +
[manifest](sync/manifest/index.md) → `transform` serves `diff` previews.
Filesystem and logging are consumed from `@utils`; all shapes from `@types`.
Error values (`ConfigError`, parse errors) propagate up to `cli` for rendering.

## Key ideas & gotchas

- **Config is validated once, here.** Downstream code trusts `LoadedConfig`;
  put new config rules in [schema](config/schema/index.md), not in consumers.
- **Two transforms, one parser.** Field-policy changes need both the OOP
  whitelist ([targets](sync/targets/index.md)) and the functional blacklist
  (`@types` + [transform](transform/index.md)) — or better, unify them.
- **Sync safety lives in [sync-target](sync/sync-target/index.md):** backups
  snapshot only `agents/`+`skills/`, cleanup preserves only `backups/`,
  `warn` never clobbers. Most "sync did X" surprises explain themselves there.
