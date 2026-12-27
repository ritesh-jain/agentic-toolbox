# src/core/transform/reassembler — Rebuilding the file after stripping

## What this is

After the stripper removes platform-incompatible fields, _something_ has to
put the file back together: opening delimiter, the (now smaller) frontmatter
YAML, closing delimiter, blank line, body — byte-faithful to the original
framing. That single responsibility is this folder. It is small, but it is
where a subtle formatting bug once corrupted every synced agent, so it earns
its own documented module.

## Contents

### `reassembler.ts` — `reassembleContent(parsed, originalContent)`

- If the parsed content has no frontmatter, or the original delimiters can't
  be extracted, the original content is returned **unchanged** — this function
  never invents framing for a file that didn't have any.
- Otherwise it serializes the (stripped) frontmatter with
  `stringifyFrontmatter`, takes the original opening/closing delimiters from
  `extractFrontmatterDelimiters`, and joins them around the body.

**The delimiter/body boundary (read this before editing):** the closing
delimiter as extracted is `"\n---"` — no trailing newline — and the parser has
already `trimStart()`'d the body. Naïvely concatenating
`opening + yaml + closing + body` therefore produces `---body` on one line:
the closing delimiter glued to the first body line, which malforms the
frontmatter. The fix strips the closing delimiter's leading newline and emits
an explicit `"\n\n"` separator: `opening + yaml + "---" + "\n\n" + body`,
yielding a closing delimiter on its own line, a blank line, then the body —
matching the master-file layout exactly. (The same fix was applied to the two
other reassembly sites: `transform-agent`'s comment path and
`core/sync/targets/base-target`.)

### Tests

`reassembler.test.ts` covers round-tripping (parse → reassemble → reparse
yields the same frontmatter and body), stripped-frontmatter reassembly, the
no-frontmatter and missing-delimiter passthroughs, and — added after the bug —
a regression test asserting the closing `---` is its own line, followed by a
blank line, then the body. The reparse-only assertions in the older tests are
exactly why the glue bug hid: re-parsing is lenient about the missing newline.

## How it fits together

Within the functional pipeline ([pipeline](../pipeline/index.md)),
`reassembleContent` is the final stage: parser produces `ParsedContent`, the
stripper returns a reduced frontmatter map, and this folder writes the file
back out. It depends on the parser folder for `stringifyFrontmatter` and
`extractFrontmatterDelimiters` — reassembly never formats YAML itself. The OOP
sync path does its own inline reassembly in `core/sync/targets/base-target`;
both implementations must keep the delimiter/body separator invariant.

## Key ideas & gotchas

- **The separator is load-bearing.** `closing` (leading newline stripped) +
  `"\n\n"` + body. Removing the explicit separator reintroduces glued
  frontmatter — the regression test exists precisely to catch that.
- **Yaml already ends with a newline.** Because `stringifyFrontmatter` output
  ends in `\n` and the raw closing delimiter _starts_ with `\n`, using the
  closing verbatim would also leave a stray blank line before `---`. Stripping
  the leading newline fixes both spacing issues at once.
- **Passthrough is a feature.** Files without frontmatter (or unextractable
  delimiters) round-trip byte-identical. Don't "helpfully" add framing.
