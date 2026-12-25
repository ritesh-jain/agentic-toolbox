# src/core/sync/targets/agents — The passthrough (standard) target

## What this is

The `agents` target is the neutral third option alongside opencode and
claude: files land in `.agents/` with **no frontmatter transformation at
all**. It exists for consumers that read the superset master format directly
(or just want the authored files copied verbatim into a standard location).
Declaring it as an (empty-whitelist) target — rather than special-casing
"no transform" in the sync engine — keeps the routing uniform: every target
is a `BaseTarget`, and this one's policy happens to be "keep everything."

## Contents

### `agents.target.ts` — `AgentsTarget`

- `name = 'agents'`, `directory = '.agents'`.
- `includeFields = []` — empty. Per [`BaseTarget`](../base-target.ts), an
  empty whitelist means _passthrough_: `transform()` returns the content
  unchanged, and the `transforms` getter is `false`.
- That `transforms === false` has a concrete routing consequence in
  `syncTarget`: agents for this target are written by the
  [**merger**](../../merger/index.md) copy path (`mergeAgents`), not the
  transform loop. Skills behave the same as on every target (merger copy).
  So for `.agents/`, sync is a pure selection+conflict-aware copy including
  project overrides.

### Tests

Pinned in [`base-target.test.ts`](../../base-target.test.ts) (empty whitelist
→ content returned byte-identical) and in sync integration tests that target
`.agents/`. The passthrough guarantee — _no_ field is ever dropped here — is
the contract those tests protect.

## How it fits together

[`getTarget('agents')`](../index.ts) returns the singleton. It is also the
**default target** in two places: config auto-discovery falls back to it when
no platform marker exists, and `resolveTargets` defaults an empty `targets`
list to `['agents']`. So a brand-new project with no config syncs here first.
`TARGET_DEFINITIONS.agents` in `@types` mirrors this (empty strip list,
`transformAgents: false`).

## Key ideas & gotchas

- **Empty means keep-all, not keep-none.** This is the one whitelist where
  "nothing listed" = "drop nothing." Confusing it with the other targets'
  semantics (where unlisted = dropped) is the classic misreading — the
  `transforms` getter exists to encode exactly this distinction.
- **It's the safe default.** When unsure what a consumer expects, `.agents/`
  verbatim copies are the least surprising output: superset frontmatter and
  all, readable by superset-aware tools.
- **Routing, not just fields.** Because `transforms` is false, agents here
  flow through merger copies (non-atomic `cpSync`) rather than atomic
  transform writes. Same destination content, different write mechanics.
