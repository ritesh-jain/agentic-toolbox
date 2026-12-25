# src/core/sync — The sync engine: masters → per-platform target trees

## What this is

`core/sync` is the heart of the toolkit: given a loaded config and a set of
master agent/skill files, it produces correct per-platform output trees
(`.opencode/`, `.claude/`, `.agents/`). One master file per agent is
transformed (or copied) to each platform's idiom, project files override
toolkit templates, backups snapshot the previous state, conflicts are handled
by policy, and a manifest records what was managed — all isolated per target
so one platform's failure never blocks another's.

Architecturally it splits into a _spine_ (orchestrator → per-target executor)
and _services_ the executor composes (selection, conflict, targets, merger,
manifest). Below is the map; [sync-engine.md](sync-engine.md) is the detailed
spec and [core-sync.md](core-sync.md) the module reference — this index
summarizes and links them rather than duplicating.

## The flow (one sync, end to end)

1. **Orchestrate** — [`syncToTargets`](sync-orchestrator/index.md) resolves the
   target list (CLI override > config > discovery) and runs each target
   independently, collecting a `SyncResult` per target.
2. **Prepare** — [`syncTarget`](sync-target/index.md) sanitizes paths, builds
   the context, then: backup `agents/`+`skills/` → `backups/<ts>/` (if
   enabled), cleanup everything except `backups/` (unless `warn`), ensure dirs.
3. **Agents** — transform targets: read → OOP
   [`target.transform`](targets/index.md) (whitelist) → atomic write; the
   passthrough target: [`mergeAgents`](merger/index.md) copy. Toolkit first,
   project overrides second (with a warning).
4. **Skills** — always [`mergeSkills`](merger/index.md): recursive copy,
   project-over-toolkit, identical conflict handling.
5. **Record** — [`recordManifest`](manifest/index.md) folds written files
   (hash/size/mtime) into `.agentic-toolbox/<target>.json` for `doctor`.

Every write is gated by [selection](selection/index.md) (in scope?) and
[conflict](#conflictts--the-writegate) (may overwrite?) — the two policies
that make sync safe to re-run.

## Contents

### [`sync-orchestrator/`](sync-orchestrator/index.md) — fan-out

**Purpose:** fan one sync run out across targets so each succeeds or fails
on its own.
**Responsible for:** the target loop (`syncToTargets`/`syncToTarget`) and
per-target result collection. Isolation lives here (and in the executor's
try/catch): failures are reported, never fatal to sibling targets.

### [`sync-target/`](sync-target/index.md) — per-target executor

**Purpose:** do the actual per-target work — prepare, write, and record —
for exactly one platform tree.
**Responsible for:** the workhorse lifecycle (278 lines): context building,
dry-run planning, prepare (backup/cleanup/mkdir), agent dispatch (transform
vs merge), skill merge, and manifest recording. Read its index before
changing sync behavior.

### [`targets/`](targets/index.md) — platforms & OOP transform

**Purpose:** declare each platform's frontmatter whitelist so sync transforms
agents into that platform's idiom.
**Responsible for:** the `BaseTarget` whitelist engine,
`opencode`/`claude`/`agents` declarations, the derived config view
([`config/`](targets/config/index.md)), and the instance registry. This is
the transform `sync` uses; note the dual with
[`core/transform`](../transform/index.md) (functional blacklist, used by `diff`).

### [`merger/`](merger/index.md) — copy path

**Purpose:** handle everything that must be copied verbatim (skills,
passthrough agents) with the same guarantees as the transform path.
**Responsible for:** `mergeAgents`/`mergeSkills` — selection+conflict-aware
recursive copies with project-over-toolkit precedence and
added/overwritten/skipped accounting.

### [`selection/`](selection/index.md) — what's in scope

**Purpose:** decide the sync's scope from config — the safety rule that an
unconfigured run writes nothing.
**Responsible for:** `createSelector(config)` → `agent()`/`skill()`
predicates. Empty selection = sync none (the safety default every loop
honors, dry-run included).

### [`manifest/`](manifest/index.md) — audit record

**Purpose:** remember what the tool manages per target, so `doctor` can later
audit drift — an audit trail, never a sync input.
**Responsible for:** the per-target JSON record (hash/size/mtime per managed
file), written post-sync and read by `doctor`. (Contains the dead
`hasFileChanged` helper — cleanup candidate.)

### `conflict.ts` — the write gate

**Purpose:** be the single authority on "may this write proceed?" so every
write path enforces overwrite policy identically.
**Responsible for:** `decideConflict(mode, destPath, label)` — under `warn`,
an existing destination is skipped with a warning; under
`overwrite`/`backup` it always writes (backup/cleanup already handled
whole-target safety in `prepareTarget`). Shared by the transform path and
the merger so the rule lives in exactly one place. Tested in
`conflict.test.ts`.

### `index.ts`

Barrel exporting orchestrator, executor, and selection (the public sync
surface re-exported through `@core`).

## How it fits together

`cli/commands/sync` → `loadConfig` → `syncToTargets` (this folder's spine) →
per-target `syncTarget` composing selection + conflict + targets/merger +
manifest over `@utils/fs` primitives. `doctor` re-reads the manifests this
folder writes. The transform family is deliberately _split_: OOP whitelist
here for writes, functional blacklist in `core/transform` for `diff` previews
— the folder's main known debt and the first unification candidate.

## Key ideas & gotchas

- **Re-running sync is safe by construction:** backups snapshot managed
  content, cleanup preserves only `backups/`, `warn` never clobbers, empty
  selection writes nothing. Most sync surprises trace to these four rules.
- **Two write paths, one observable behavior:** transform-write (atomic,
  frontmatter-rewritten) vs merger-copy (verbatim) are chosen per
  target/content type but share selection, conflict, logging, and manifest
  accounting — discrepancies between them are bugs, not features.
- **Manifests don't drive sync.** Deleting `.agentic-toolbox/` is always safe
  for sync; it only blinds `doctor`. Never debug sync by editing manifests.
- **Field policy is duplicated** (whitelist here, blacklist in `@types`):
  update both or unify. See [targets/index.md](targets/index.md).
