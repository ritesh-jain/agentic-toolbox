# src/core/transform/transform-agent — The functional transform entry point

## What this is

`transformAgentContent` is the front door of the _functional_ transform
pipeline: give it a master agent file's text and a target platform, and it
returns the text rewritten for that platform (incompatible frontmatter fields
removed, everything else preserved). It is the composition point —
[parser](../parser/index.md), [stripper](../stripper/index.md),
[reassembler](../reassembler/index.md), wired by
[pipeline](../pipeline/index.md) into one call.

An honest scoping note belongs up front: **this is no longer the path `sync`
uses.** The sync engine transforms agents through the OOP whitelist in
`core/sync/targets` (`BaseTarget.transform`). This functional path survives
because `diff` previews through it and because its comment-preserving mode and
injectable pipeline have no OOP equivalent yet. Understanding that split —
and that the two can disagree on field policy — is essential context (see
[core/transform/index.md](../index.md)).

## Contents

### `transform-agent.ts` — `transformAgentContent(content, target, pipeline?, preserveComments?)`

1. Builds `TransformOptions` from the target, resolving its blacklist via
   `getStripFields(target)` (`@types`).
2. **Comment-preserving mode** (`preserveComments: true`): delegates to the
   internal `transformWithComments`, which parses into a `yaml` Document,
   `delete`s each blacklisted field _on the document_ (so comments/formatting
   survive), re-stringifies, and reassembles with the same
   closing-delimiter-on-its-own-line discipline as the standard path.
3. **Standard mode**: runs the injectable pipeline — `parse` →
   `strip` → `reassemble`. If the content has no frontmatter, or the target's
   strip list is empty (e.g. the passthrough `agents` target), the original
   content is returned **unchanged** — no gratuitous reformatting of files
   that don't need transforming.

### Tests

Two suites: `transform-agent.test.ts` (opencode stripping keeps the rest,
agents passthrough, no-frontmatter passthrough, preserveComments keeps
comments while stripping, custom-pipeline injection) and the older
`transform.test.ts` (broader transform/strip coverage incl. the Document
path). The preserveComments and custom-pipeline cases are the reason this
module exists as a separate seam from the sync path.

## How it fits together

Callers: the `diff` command (`cli/commands/diff`) previews toolkit and project
agents through this function — which is why `diff` output is only as faithful
as the blacklist in `@types/targets`. `selection`/`sync` do _not_ call it;
they use `getTarget(name).transform(...)` from `core/sync/targets`. Both paths
share the parser primitives ([parser](../parser/index.md)) for splitting and
the comment-preserving Document machinery, but they apply _different_ field
policies (blacklist here, whitelist there) and historically duplicated the
reassembly join — the source of a bug that had to be fixed in three places.

## Key ideas & gotchas

- **Two reassembly sites, one invariant.** Standard mode reassembles via
  [reassembler](../reassembler/index.md); comment mode reassembles inline
  here. Both must emit the closing `---` on its own line followed by a blank
  line — the parser `trimStart()`s the body, so the separator is on the
  reassembler. Touch one, check the other (and `base-target`).
- **Empty strip list = byte-identical passthrough.** Don't "normalize" files
  the target doesn't need transformed; `diff`/`sync` fidelity depends on it.
- **This is the path to retire or reconcile.** If/when `diff` moves onto the
  OOP `target.transform`, this module and the pipeline/stripper/reassembler
  collapse into parser-only shared utilities. Until then, field-policy changes
  must be made in _both_ `@types/targets` (here) and the OOP `includeFields`.
