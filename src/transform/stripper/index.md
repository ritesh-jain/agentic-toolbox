# src/core/transform/stripper — Removing fields a platform can't use

## What this is

One master frontmatter carries fields for _every_ platform (Claude-only knobs,
OpenCode-only knobs, shared ones). When a file is written for a specific
target, the fields that target doesn't understand must come out. In the
functional transform path, that job is this folder: given a frontmatter map
and a per-target blacklist, return a copy with those keys deleted.

It is deliberately the simplest stage — a pure function with no parsing, no
I/O, and no formatting — which is precisely why it's separate: field policy
(the _lists_) lives in `@types/targets`, field _mechanics_ (delete keys from a
copy) live here, and neither needs to know about the other.

## Contents

### `stripper.ts` — `stripFields(frontmatter, fieldsToStrip)`

Shallow-copies the frontmatter object, then `delete`s each listed key that
exists, and returns the copy. The input map is never mutated — important,
because the same parsed frontmatter may be transformed for _multiple_ targets
in one run (e.g. `diff` previewing opencode and claude), and each target must
start from the pristine master map. Deleting an absent key is a no-op, so
callers can pass a target's full blacklist without checking which keys a
given agent actually has.

Note the strategy: this is a **blacklist** (remove known-bad fields, keep
everything else). It is the mirror image of the OOP sync path's whitelist
(`includeFields` in `core/sync/targets`, keep-listed-only). The two strategies
can disagree — an unknown/new field survives the blacklist but is dropped by
the whitelist — which is the core of the duplicated-transform debt documented
in [core/transform/index.md](../index.md).

### Tests

`stripper.test.ts` verifies removal of present keys, no-op on absent keys, an
empty strip list returning an equal copy, multi-field stripping, and that the
input object is not mutated. Small file, small suite — the behavior _is_ the
contract.

## How it fits together

In the functional pipeline ([pipeline](../pipeline/index.md)):
parser → **stripper** → reassembler. `transformAgentContent`
([transform-agent](../transform-agent/index.md)) supplies the blacklist via
`getStripFields(target)` from `@types`. The stripper itself knows nothing
about targets, platforms, or field names — it is handed a map and a list.
That purity is why the same function is unit-tested in isolation and why the
field _lists_ can evolve (in `types/targets.ts`) without touching this code.

## Key ideas & gotchas

- **Copy-then-delete, never mutate.** If you ever "optimize" this to mutate
  in place, multi-target transforms will corrupt each other. The copy is the
  correctness mechanism, not waste.
- **Blacklist semantics cut both ways.** New frontmatter fields leak through
  until someone adds them to a target's strip list. The OOP whitelist has the
  opposite failure (new fields dropped until allow-listed). When unifying the
  two transforms, pick one semantics consciously — see the parent index.
- **Shallow only.** Nested maps (e.g. `permission: { … }`, `metadata: { … }`)
  are kept or dropped as a unit; there is no per-subkey stripping here.
