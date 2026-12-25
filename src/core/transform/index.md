# src/core/transform — The functional frontmatter pipeline (parse → strip → reassemble)

## What this is

This folder implements the toolkit's original agent-transform engine: take a
master agent/skill markdown file (superset frontmatter for all platforms) and
produce a per-platform copy with that platform's incompatible fields removed.
The mechanism is a three-stage pipeline — **parse** the YAML frontmatter,
**strip** blacklisted fields, **reassemble** the file — plus a
comment-preserving variant for when formatting must survive. [`transform-agent`](transform-agent/index.md)
is the entry point; the other four folders are its stages.

**The important honest caveat (read first):** the codebase now has _two_
transform implementations. This functional pipeline (blacklist-driven, in this
folder) powers the **`diff`** command and direct `transformAgentContent`
callers. The **`sync`** engine uses a separate OOP whitelist transform in
[`core/sync/targets`](../sync/targets/index.md) (`BaseTarget.transform`, keep
only `includeFields`). They share the YAML parser but apply different field
policies and each had its own reassembly join — a duplication that already
caused one bug to need fixing in three places, and that can make `diff`
disagree with what `sync` actually writes. This folder documents the
functional path on its own terms; the debt is tracked as a unification task.

## Contents

### [`parser/`](parser/index.md) — split frontmatter from body

**Purpose:** provide the shared frontmatter/body split both transform engines
build on — parsing is the one concern with a single implementation.
**Responsible for:** the regex-anchored split + real `yaml` parsing (plain-map
mode and comment-preserving `Document` mode), delimiter extraction, and
located `ParseError`s. Key gotcha it creates downstream: the body is
`trimStart()`'d, so reassemblers must re-add the newline after the closing
`---`.

### [`stripper/`](stripper/index.md) — blacklist field removal

**Purpose:** express "which fields does this platform reject?" as data the
pipeline can apply mechanically.
**Responsible for:** the removal _mechanics_ — `stripFields(map, list)` is a
copy-then-delete that never mutates its input. The per-target lists themselves
live in `@types/targets` (`getStripFields`). Blacklist semantics: unknown
fields survive until listed.

### [`reassembler/`](reassembler/index.md) — rebuild the file

**Purpose:** rebuild a valid file after stripping, byte-faithful to the
original framing — the stage where a formatting slip corrupts output.
**Responsible for:** joining opening + stripped YAML + closing delimiter (on
its own line) + blank line + body, preserving the original framing, with
passthrough when there's no frontmatter. Home of the delimiter/body separator
invariant.

### [`pipeline/`](pipeline/index.md) — stage wiring

**Purpose:** name the default stage composition in one place, so callers
depend on the pipeline abstraction rather than individual stages.
**Responsible for:** binding parse/strip/reassemble into the
`TransformPipeline` contract (`defaultTransformPipeline`). Pure composition —
the seam that lets tests (or future code) inject a custom pipeline. Governs
only the standard (comment-dropping) path; comment mode bypasses it.

### [`transform-agent/`](transform-agent/index.md) — entry point

**Purpose:** be the one-call entry that turns a master file + target into
target-ready text (what `diff` previews through).
**Responsible for:** `transformAgentContent(content, target, pipeline?, preserveComments?)`
— resolving the target's blacklist, then running the pipeline or the
Document-based comment-preserving path. No-frontmatter / empty-strip-list
inputs return byte-identical.

### `index.ts` + existing docs

Barrel exporting parser, stripper, reassembler (and, via the transform-agent
folder, the entry point). The pre-existing deep references —
[core-transform.md](core-transform.md) and
[transform-pipeline.md](transform-pipeline.md) — document this functional
pipeline in detail; this index is the map, those are the specs. (They predate
the OOP path, so read their "the pipeline" framing with the duplication caveat
above in mind.)

## How it fits together

A transform flows strictly left→right:
`transformAgentContent` → [parser](parser/index.md) (`{frontmatter, body}`) →
[stripper](stripper/index.md) (reduced map) → [reassembler](reassembler/index.md)
(final text), with [pipeline](pipeline/index.md) supplying the default stage
bindings. Inputs come from the `diff` command (and tests); field policy comes
from `@types` (`getStripFields`); YAML itself comes from the `yaml` package
via the parser. The sibling OOP path in `core/sync/targets` shares only the
parser — everything downstream (policy, reassembly) is a second implementation.

## Key ideas & gotchas

- **Two engines, one parser.** Before changing field policy, decide which
  engine(s) must change — `sync` (OOP whitelist) and `diff` (this blacklist)
  will otherwise drift further. Unifying them (route `diff` through
  `target.transform`, retire the rest) is the known fix.
- **The body is trimmed; the reassembler restores separation.** Any new
  reassembly site must emit `"\n---\n\n" + body`-equivalent spacing — see
  [reassembler](reassembler/index.md).
- **Comment preservation is a separate code path** (Document-based in
  [transform-agent](transform-agent/index.md)), not a flag on the standard
  pipeline. It exists because the plain-map path cannot keep comments.
- **Passthrough fidelity matters.** Files needing no transform return
  byte-identical; `diff` correctness depends on not reformatting gratuitously.
