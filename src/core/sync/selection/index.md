# src/core/sync/selection — Deciding what syncs (and what doesn't)

## What this is

Selection is the toolkit's answer to _"which agents and skills should this
sync actually write?"_ The user's `agentic-toolbox.json` lists names under
`agents` and `skills`; this module turns those lists into a tiny predicate
(`selector.agent(file)`, `selector.skill(dir)`) that every sync loop consults
before writing anything. It is deliberately the simplest module in `sync` —
a pure function from config to two booleans — because the rule it encodes is
safety-critical and must be unambiguous: **empty or omitted selection means
sync none.** A config that forgot to list anything writes nothing, rather than
dumping the entire toolkit into a project by accident.

## Contents

### `selection.ts` — `createSelector(config)`

- `createSelector` reads `config.agents` / `config.skills` (defaulting each to
  `[]`) and returns a `Selector`.
- `agent(file)` strips the `.md` suffix from the filename and checks
  membership in the agent list — so the config names agents _without_
  extensions (`"project-planner"`, matching the file `project-planner.md`).
- `skill(dir)` checks the directory name directly against the skills list
  (skills are folders, so no extension games).

That's the entire module. The `Selector` interface exists so sync loops depend
on the predicate, not on the config shape — the selection _source_ could
change (flags, profiles) without touching a single write loop.

### Tests

There is no standalone `selection.test.ts`; selection semantics are covered
through `sync-target.selection.test.ts`, which drives real syncs with various
`agents`/`skills` lists (including empty) and asserts what lands on disk. The
behavior that matters — empty means none — is easiest to verify end-to-end,
which is where it's pinned.

## How it fits together

`syncTarget` builds one selector from the loaded config and threads it through
a `SyncContext`. Every write site consults it first: the transform loop
(`syncTransformAgents`), the merger's `mergeAgents`/`mergeSkills`, and even
dry-run planning (`collectPlannedFiles`) — so a dry run previews exactly what
a real run would select. Selection is orthogonal to conflict policy
([conflict](../conflict.ts) decides _whether an existing file may be
overwritten_; selection decides _whether the file is in scope at all_).

## Key ideas & gotchas

- **Empty = none, always.** There is no "sync everything" shorthand. If a run
  writes nothing, the first suspect is an empty/omitted selection list — check
  the config's `agents`/`skills` before debugging paths.
- **Agent names are extensionless** in config. Listing `"foo.md"` will never
  match, because the file side has its suffix stripped before comparison.
- **Selection is by name, not existence.** A selected-but-missing agent is
  silently skipped (the loops only iterate files that exist); a present-but-
  unselected file is ignored. Neither case warns — by design, quiet by default.
