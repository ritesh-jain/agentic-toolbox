# Module: `src/targets/base-target`

Abstract `BaseTarget` and the Document-based YAML frontmatter utilities shared by all
platform targets. Consumes `@types` and `@utils`; consumed by `src/targets/index.ts`
and the per-target subclasses (`opencode/`, `claude/`, `agents/`).

## Purpose

Encapsulate every behavior common to all targets:

- **Identity & layout metadata**: `name`, `directory`, `description`, `agentsDir` (`'agents'`),
  `skillsDir` (`'skills'`), `discoveryMarkers` (`[]`), plus derived `value` and `transforms`.
- **Single transform path** (`transform(content, { preserveComments } = {})`):
  1. Short-circuit when `includeFields` is empty (passthrough) or content has no frontmatter.
  2. `parseFrontmatterDocument` → `yaml` `Document` (structured `ParseError` on failure).
  3. Whitelist filter: `doc.delete(key)` for every key not in `includeFields`.
  4. If `!preserveComments`, `stripComments(doc)` clears comment/blank-line metadata on the
     Document and all nodes via `visit()` — surgically, preserving scalar styles, quoting,
     key order and indentation.
  5. `reassembleFrontmatter` emits the closing `---` on its own line, a blank line, then body.

Both `sync` and `diff` call this method, so preview always equals what is written.

## Key files & exports

| File             | Exports                                                                                                                                                              |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `base-target.ts` | `abstract class BaseTarget`, `interface TargetTransformOptions`                                                                                                      |
| `frontmatter.ts` | `ParsedDocument`, `FrontmatterDelimiters`, `extractFrontmatterDelimiters`, `parseFrontmatterDocument`, `stringifyDocument`, `stripComments`, `reassembleFrontmatter` |
| `index.ts`       | Barrel: `BaseTarget`, `TargetTransformOptions`                                                                                                                       |

## Connections

- Imports `Target` from `@types` and `ParseError`/`ParseErrorCode` from `@utils`; uses `yaml`
  (`parseDocument`, `visit`) directly.
- `src/targets/{opencode,claude,agents}` extend `BaseTarget` via `@targets/base-target`.
- Tests: `base-target.test.ts` (both `preserveComments` modes, delimiter invariant, metadata hooks),
  `frontmatter.test.ts`, `frontmatter.edge.test.ts`.
