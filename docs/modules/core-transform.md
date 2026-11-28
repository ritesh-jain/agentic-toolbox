# Module: `src/core/transform`

Transforms agent markdown frontmatter for a target platform by stripping
platform-specific fields, optionally preserving comments. Consumes `@/types` and
`@/utils`; consumed by `core/sync` and `cli/commands/diff`.

## Purpose

When syncing to `opencode`/`claude`, agent files carry frontmatter fields that the
target platform doesn't understand. This module parses the YAML frontmatter,
removes the target's `stripFields`, and reassembles the document — either via a
plain re-stringify or a comment-preserving `yaml` Document path.

## Key files & exports

- `index.ts` — barrel; exports `parser`/`stripper`/`reassembler`, plus
  `transformAgentContent` and `defaultTransformPipeline`.
- `parser.ts` — YAML frontmatter parsing built on the `yaml` package:
  - `parseFrontmatter` → `ParsedContent` (`{ frontmatter, body, hasFrontmatter }`)
    using a `---` regex.
  - `stringifyFrontmatter` → YAML string.
  - `extractFrontmatterDelimiters` → the original opening/closing `---` lines.
  - `parseFrontmatterDocument` / `stringifyDocument` — `yaml` `Document`-based path
    that preserves comments/formatting (used when `preserveComments` is true).
  - All parse/stringify failures throw `ParseError` with line/column info extracted
    from `YAMLParseError.linePos`.
- `stripper.ts` — `stripFields(frontmatter, fieldsToStrip)` returns a shallow copy
  with the listed keys deleted.
- `reassembler.ts` — `reassembleContent(parsed, originalContent)` rebuilds
  `opening + yaml + closing + body`, reusing original delimiters; returns the
  original unchanged when there was no frontmatter.
- `pipeline.ts` — `defaultTransformPipeline` wires `parseFrontmatter` / `stripFields`
  / `reassembleContent` into the `TransformPipeline` interface.
- `transform-agent.ts` — `transformAgentContent(content, target, pipeline?, preserveComments?)`:
  reads `getStripFields(target)`; with `preserveComments` uses the Document path
  (`transformWithComments`); otherwise runs the pipeline. Returns content unchanged
  when there's no frontmatter or no fields to strip.

## Notable behaviors

- Frontmatter detection uses `/^(---\n)([\s\S]*?)(\n---)/`; body is everything after
  the closing delimiter (leading whitespace trimmed).
- Two code paths: fast plain-object path, and a `yaml` Document path that keeps
  comments and original formatting intact.
- Field lists are target-driven from `types/targets` (`getStripFields`), not
  hard-coded here.
- Errors are structured `ParseError`s carrying line/column context.

## Connections

- Imports `@/types` (`Target`, `ParsedContent`, `TransformPipeline`, `getStripFields`)
  and `@/utils/errors` (`ParseError`).
- Consumed by **`core/sync/engine-internal`** (transforms each agent before writing
  for transform-targets) and **`cli/commands/diff`** (computes the transformed
  content to compare against what's on disk).