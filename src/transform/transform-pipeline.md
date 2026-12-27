# Transform Pipeline (implementation spec)

> Co-located with `src/core/transform/`. Grounded in `parser.ts`, `stripper.ts`,
> `reassembler.ts`, `pipeline.ts`, `transform-agent.ts`.

Entry: `transformAgentContent(content, target, pipeline = defaultTransformPipeline, preserveComments = false)`.

`defaultTransformPipeline` (`pipeline.ts`) wires three stages:

| Stage        | Function            | File             |
| ------------ | ------------------- | ---------------- |
| `parse`      | `parseFrontmatter`  | `parser.ts`      |
| `strip`      | `stripFields`       | `stripper.ts`    |
| `reassemble` | `reassembleContent` | `reassembler.ts` |

## Standard path (`preserveComments = false`)

1. `stripFields = getStripFields(target)` (per-target list).
2. `parsed = parse(content)` → `{ frontmatter, body, hasFrontmatter }` (regex `/^(---\n)([\s\S]*?)(\n---)/`; YAML via `yaml.parse`; parse failure → `ParseError(YAML_PARSE_FAILED)` with line/col).
3. Short-circuit: `!hasFrontmatter || stripFields.length === 0` → return original.
4. `strip(frontmatter, stripFields)` — clone + `delete` each present field.
5. `reassemble(transformed, content)` — `opening + yaml.stringify + closing + body`.

## Comment-preserving path (`preserveComments = true`)

`transformWithComments` uses a `yaml` **Document** so comments/formatting survive:

1. `parseFrontmatterDocument(content)` → `{ doc, body, hasFrontmatter }` (throws on `doc.errors`).
2. Short-circuit if no frontmatter / no fields.
3. `extractFrontmatterDelimiters(content)`; bail if absent.
4. `doc.delete(field)` per strip field.
5. Reassemble `opening + doc.toString() + closing + body`.

## Preserve vs standard

| Aspect                     | Standard                                  | `preserveComments`                                |
| -------------------------- | ----------------------------------------- | ------------------------------------------------- |
| Parser                     | `parseFrontmatter` (`yaml.parse`)         | `parseFrontmatterDocument` (`yaml.parseDocument`) |
| Strip                      | clone + `delete` on object                | `doc.delete(field)` on Document                   |
| Serialize                  | `stringifyFrontmatter` (`yaml.stringify`) | `stringifyDocument` (`doc.toString()`)            |
| Comments/formatting        | lost                                      | preserved                                         |
| No frontmatter / no fields | returns original                          | returns original                                  |
