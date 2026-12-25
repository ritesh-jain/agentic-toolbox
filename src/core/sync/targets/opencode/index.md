# src/core/sync/targets/opencode — The OpenCode target definition

## What this is

This folder declares, for the **opencode** platform, the two things the sync
engine needs: _where_ files go (`.opencode/`) and _which frontmatter fields
OpenCode keeps_ when an agent is transformed for it. It contains no logic —
the filtering behavior lives in the shared
[`BaseTarget`](../base-target.ts) — this class is pure declaration. That
split is the point of the OOP target design: platform differences are data
(whitelists + directories), platform mechanics are written once.

The whitelist below is the OpenCode half of the field-policy split described
in [targets/index.md](../index.md): fields _not_ listed here (the Claude-only
knobs like `tools`, `permissionMode`, `maxTurns`, …) are dropped when an agent
is synced to `.opencode/`, and fields listed here survive. (The functional
pipeline in `core/transform` expresses the same policy as a _blacklist_ in
`@types/targets` — the duplication this codebase carries.)

## Contents

### `opencode.target.ts` — `OpenCodeTarget`

- `name = 'opencode'`, `directory = '.opencode'`.
- `includeFields` (whitelist, in declaration order): `name`, `description`,
  `mode`, `model`, `color`, `temperature`, `steps`, `disable`, `prompt`,
  `hidden`, `top_p`, `permission`, `reasoningEffort`, `textVerbosity`.
  These are the top-level frontmatter fields OpenCode accepts for an agent
  (per the OpenCode docs/schema: name/model/variant/description/mode/hidden/
  color/steps/options/permission/disable/temperature/top_p are recognized;
  anything else routes into `options`). Keeping `color`/`steps`/`temperature`
  is deliberate — OpenCode honors them even though Claude does not.

Because `includeFields` is non-empty, `OpenCodeTarget.transforms` is true:
`syncTarget` routes opencode agents through the transform path
(read → `BaseTarget.transform` → atomic write) rather than the merger's plain
copy. Skills still copy via the merger (skills are never frontmatter-
transformed on any target).

### Tests

There is no dedicated test file here; the whitelist behavior is pinned by
[`base-target.test.ts`](../base-target.test.ts) (which instantiates
`OpenCodeTarget` directly) and the target-registry assertions in
`targets.test.ts`. Changing this list should be accompanied by updating those
expectations if the kept/dropped outcome changes.

## How it fits together

[`getTarget('opencode')`](../index.ts) returns the singleton `OpenCodeTarget`.
`syncTarget` reads its `transforms` flag to choose the transform write path,
then calls `target.transform(content, preserveComments)` per agent. The
`directory` (`'.opencode'`) must stay in agreement with `TARGET_DEFINITIONS`
in `@types/targets` — the two registries describe the same platform (see
[targets/config](../config/index.md)).

## Key ideas & gotchas

- **This list _is_ the OpenCode field policy for sync.** To keep a new
  frontmatter field in `.opencode` output, add it here; to drop one, remove
  it. The `diff` command reads the _blacklist_ version in `@types` instead —
  keep both in mind (unification is tracked debt).
- **`permission` is kept whole.** Sub-keys inside the permission map pass
  through unfiltered (the whitelist is top-level only) — invalid nested keys
  reach OpenCode untouched. Validation of nested permission actions, if ever
  needed, is not this layer's job today.
- **Empty whitelist would mean passthrough.** Non-emptiness is what makes
  opencode a transform target; don't empty this list casually (it would
  silently reroute agents to the copy path).
