# src/core/transform/pipeline — Wiring the three transform stages

## What this is

This tiny module assembles the functional transform's three stages — parse,
strip, reassemble — into the single `TransformPipeline` object the contract in
`@types` describes (`parse → strip → reassemble`). It contains no logic of its
own; its entire purpose is _composition_: one named place that says "the
default pipeline is these three functions," so callers depend on the pipeline
abstraction rather than importing each stage directly.

Keeping the wiring separate from the stages (and from the composing function
in `transform-agent`) is what lets a custom pipeline be injected in tests —
or swapped wholesale — without touching the stage implementations.

## Contents

### `pipeline.ts` — `defaultTransformPipeline`

A plain object literal assigning `parseFrontmatter`, `stripFields`, and
`reassembleContent` to the `parse`/`strip`/`reassemble` slots of
`TransformPipeline`. That's the whole file. Its brevity is the point: if the
default stages ever change, this is the one line that changes.

### Tests

`pipeline.test.ts` asserts the wiring itself — that `defaultTransformPipeline`
actually references the real `parseFrontmatter`, `stripFields`, and
`reassembleContent` functions (identity checks), not lookalikes. It guards
against an accidental rewiring that would silently swap a stage.

## How it fits together

`transformAgentContent` (in [transform-agent](../transform-agent/index.md))
accepts a `TransformPipeline`, defaulting to this object, and drives the
three stages in order. The stages themselves live in sibling folders:
[parser](../parser/index.md), [stripper](../stripper/index.md),
[reassembler](../reassembler/index.md). Note the boundary of this abstraction:
the comment-preserving path in `transform-agent` bypasses the pipeline
entirely (it edits a `yaml` Document directly), so this wiring only governs
the standard, comment-dropping path.

## Key ideas & gotchas

- **This is wiring, not logic.** Don't add behavior here; a stage with new
  behavior belongs in its own folder, then gets referenced here.
- **Custom pipelines are a test seam.** `transformAgentContent` accepts any
  `TransformPipeline`; tests exploit this to stub stages. Production uses the
  default — if you add a second production pipeline, register the choice in
  `transform-agent`, not by editing callers.
- **The OOP sync path does not use this pipeline.** `core/sync/targets`
  implements its own whitelist transform. This module serves the functional
  path (`diff` + direct `transformAgentContent` callers) only.
