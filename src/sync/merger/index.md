# src/core/sync/merger — Copy/merge path: skills & passthrough agents

## What this is

The merger is the sync engine's _plain-copy_ half. Where the transform path
reads a file, rewrites its frontmatter for a platform, and writes it back,
the merger simply **copies** files and directory trees — used for everything
that must not be frontmatter-transformed: all **skills** (copied recursively,
byte for byte) and agents for the passthrough `agents` target. It also owns
the **project-override rule**: package templates are copied first, then the
project's own `./agents`/`./skills` overwrite them, so a project can customize
a bundled definition without forking the toolkit.

Because copying sounds trivial, the merger's real substance is policy
discipline: it honors the same [selection](../selection/index.md) and
[conflict](../conflict.ts) rules as the transform path, emits the same `[OK]`
confirmations and override warnings, and reports added/overwritten/skipped —
so `sync` behaves identically regardless of which write path handled a file.

## Contents

### `merger.ts` — `mergeAgents` / `mergeSkills`

Both functions follow the same two-pass shape over a `MergeContext`
(target dir, toolkit dir, project dir, selector, conflict mode, verbosity):

1. **Toolkit pass** — list the toolkit's agents (`.md` files) or skills
   (directories); for each _selected_ one, write it via `writeAgent`/
   `writeSkill`. Written → `added`; skipped by conflict policy → `skipped`.
2. **Project pass** — list the project's agents/skills; each selected one is
   written again. If the name also exists in the toolkit set, it's an
   _override_: a warning is logged (`project agent 'x' overrides toolkit
template`) and a successful write counts as `overwritten`, else `added`.

`writeAgent` copies a single file (`copyFile`); `writeSkill` copies a whole
directory tree (`copyPath`). Both gate on `decideConflict` first — under
`warn`, an existing destination is skipped with a warning, exactly as the
transform path behaves. Missing source directories are tolerated (a verbose
log line, empty listing) via the forgiving `utils/fs` reads.

The result (`MergeResult`: added / overwritten / skipped lists) feeds
`sync-target`'s `filesSynced` accounting, keeping manifest records consistent
across both write paths.

### Tests

`merger.test.ts` covers the toolkit pass, project override (incl. the warning
and `overwritten` accounting), selection filtering, and conflict-skip
behavior for both agents and skills. It protects the override precedence —
the customization-without-forking promise (ADR-0005).

## How it fits together

`syncTarget` routes here in two cases: **all skills, always** (`syncSkills`
→ `mergeSkills`), and **agents when the target doesn't transform**
(`syncAgents` → `mergeAgents` for the passthrough `agents` target). Transform
targets (opencode/claude) bypass the merger for agents because a plain copy
would drop frontmatter stripping — they use the inline transform loop in
`sync-target` instead. Both paths share `MergeContext` construction
(`mergeContextFor`), the selector, and `decideConflict`, which is why their
observable behavior (logs, skips, manifest entries) matches.

## Key ideas & gotchas

- **Project always wins, loudly.** Overrides log a warning and are accounted
  separately. If a synced file "isn't the toolkit version," this override is
  the first place to look — check `./agents`/`./skills` in the project root.
- **Skills are opaque trees.** The merger never reads inside a skill dir; a
  skill's `SKILL.md`, `scripts/`, `references/`, `assets/` all copy as-is.
  Frontmatter differences between platforms are _not_ reconciled for skills
  (both transform paths treat skills as copy-only).
- **Copies are not atomic.** Unlike transform-write agents (temp + rename),
  merger copies stream directly via `cpSync`/`copyFileSync`. Interruptions can
  leave partial skill trees; re-running sync heals them.
- **Selection gates both passes.** An unselected project override is ignored
  entirely — the toolkit version (if selected) stands. Override ≠ selected.
