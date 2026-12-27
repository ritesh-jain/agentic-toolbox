# src/core/transform/parser — Splitting markdown into frontmatter + body

## What this is

Every agent and skill file in this system is a markdown file with a YAML
frontmatter block (`--- ... ---`) followed by the prompt body. The parser is
the one place that knows how to _split_ such a file into its two parts and
_re-join_ them — the prerequisite for everything the transform pipeline does
(strip platform-specific fields, then reassemble).

It exists because frontmatter handling is full of traps: the delimiter must
be at line start, the YAML must parse as real YAML (not regex-scraped), error
positions should point at the offending line, and — for the comment-preserving
mode — the original formatting/comments must survive a round trip. All of that
nuance is concentrated here so the rest of the pipeline can think in terms of
`{ frontmatter, body }` objects.

## Contents

### `parser.ts` — the split/join primitives

**Splitting (two modes):**

- `parseFrontmatter(content)` — the standard path. A single anchored regex
  (`^(---\n)([\s\S]*?)(\n---)`) captures the frontmatter block; the `yaml`
  package parses it into a `FrontmatterData` map. The body is everything after
  the closing delimiter, **`trimStart()`'d** — leading blank lines are
  normalized away. (Remember this trim: it's why the reassembler must add the
  separating newline back, and forgetting to was a real bug — see Gotchas.)
  Returns `hasFrontmatter: false` with the whole input as body when the regex
  doesn't match.
- `parseFrontmatterDocument(content)` — the comment-preserving path. Same
  split, but parses into a `yaml` `Document` object instead of a plain map, so
  comments and key formatting survive editing. It also surfaces `doc.errors`.
  Returns a `ParsedDocument` (`{ doc, body, hasFrontmatter }`).

**Joining helpers:**

- `stringifyFrontmatter(map)` / `stringifyDocument(doc)` — serialize back to
  YAML text. Both wrap failures in a `ParseError` with line/column when the
  `yaml` error carries one (`getYamlPosition` extracts it).
- `extractFrontmatterDelimiters(content)` — returns the literal opening
  (`---\n`) and closing (`\n---`) delimiter strings from the original file, so
  reassembly reproduces the file's exact framing rather than inventing new
  delimiters. Note the closing string _includes its leading newline_ and has
  **no trailing newline** — see Gotchas.

### Tests

`parser.test.ts` covers the standard split/stringify/delimiter extraction;
`parser.edge.test.ts` covers the awkward cases (no frontmatter, empty
frontmatter, malformed YAML with position reporting, Document-path errors).
Together they pin the contract the stripper and reassembler build on: a
round trip preserves meaning, and bad YAML fails with a located `ParseError`.

## How it fits together

`transform-agent` calls `parseFrontmatter` (or the Document variant when
preserving comments), hands the resulting map to the stripper, then calls the
reassembler — which in turn uses `stringifyFrontmatter` +
`extractFrontmatterDelimiters` from this module to rebuild the file. The OOP
sync path (`core/sync/targets`) reuses the Document primitives from here too,
so this parser is shared infrastructure for _both_ transform implementations:
the duplication lives in field policy and reassembly, not in parsing.

## Key ideas & gotchas

- **The body is `trimStart()`'d.** Any code reassembling
  `closing + body` without re-adding a separator will glue `---body` together
  (this exact bug once shipped in three places). The reassembler owns the fix;
  if you touch reassembly, re-check the delimiter/body boundary.
- **Closing delimiter is `"\n---"` (leading newline, no trailing).** Opening
  is `"---\n"`. These exact strings are load-bearing for byte-faithful
  reassembly — don't "normalize" them casually.
- **Real YAML parsing, not regex field-scraping** (ADR-0002). Quoted strings,
  nested maps (e.g. `permission:`), and folded scalars (`description: >`) all
  parse correctly _because_ the `yaml` package owns this. Errors are enriched
  with `linePos` so users see where their frontmatter broke.
- **Comment preservation needs the Document path.** The plain-map path drops
  comments/formatting by construction; if a caller enables
  `transform.preserveComments`, it must use `parseFrontmatterDocument` +
  `stringifyDocument`, never the map path.
