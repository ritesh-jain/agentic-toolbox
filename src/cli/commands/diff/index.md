# src/cli/commands/diff — The `diff` command handler (preview changes)

## What this is

`diff` previews what a `sync` _would_ change — new files (`+`), modified
files (`M`), unchanged (`=`) — without writing anything. Agents are compared
content-by-content (after transforming the master for the target); skills, being
directory trees, are compared by existence only. It is the safe way to answer
"is it safe to sync?" and the natural companion to `--dry-run` (which lists
planned files without content comparison).

**One honest caveat up front:** `diff` transforms agents through the
_functional_ pipeline (`transformAgentContent` + the `@types` blacklist),
whereas `sync` uses the _OOP whitelist_ (`target.transform`). They should
agree, but they are two implementations — if field policy drifts between
them, this preview can misreport what a real sync will write. Unifying `diff`
onto the OOP path is tracked debt (see [core/transform/index.md](../../../core/transform/index.md)).

## Contents

### `diff.ts` — `diffCommand(args: DiffArgs)`

Per target (CLI `--targets` or resolved config targets):

- **Toolkit agents:** for each master `.md`, compute the _would-be_ content —
  `transformAgentContent(master, target)` when the target-config says
  `transformAgents`, else the raw master — then compare against the live
  target file: absent ⇒ `+ new`; different ⇒ `M modified` (with a line diff
  under `--verbose`); identical ⇒ `= unchanged` (debug).
- **Project override agents:** same comparison from the project dir, labeled
  `(project override)` — mirroring sync's precedence (toolkit first, project
  second) so the preview shows the _effective_ winner.
- **Skills (toolkit + project):** existence only — target dir present ⇒
  `=`/`M (project override)`, absent ⇒ `+ new`. No recursive content diff
  (the code comments this limitation honestly): a _modified_ skill tree
  reports as `M` only for project overrides, and content drift inside an
  existing skill is not detected.

`hasChanges` tracks any `+`/`M`; the command still exits **0** on a completed
preview (differences are the _expected output_, not a failure) and 1 only on
errors (e.g. bad config). `printDiff` is a deliberately simple line-by-line
diff (`-`/`+` per changed line, no LCS folding) — good enough for frontmatter
changes, which is most of what agents diff.

### Tests

`diff.test.ts` and `diff.extra.test.ts` cover new/modified/unchanged
detection for agents, project-override labeling, skill existence reporting,
and the always-exit-0-on-success rule. They pin the "preview, don't write"
guarantee.

## How it fits together

Registered as `diff` in [args/subcommands](../../args/subcommands/index.md).
It loads config via `loadConfig`, resolves targets, and per target compares
masters (toolkitDir + project paths) against the live tree — all read-only
`fs` access, rendering through `logger`. Its transform dependency is the key
architectural seam: functional `transformAgentContent`
([core/transform](../../../core/transform/transform-agent/index.md)) + the
`TARGET_DEFINITIONS.transformAgents` flag — _not_ the OOP target `sync`
uses. See [commands/index.md](../index.md) for the shared handler pattern.

## Key ideas & gotchas

- **Preview ≠ guarantee (yet).** Because `diff` and `sync` transform through
  different engines, trust `diff` for agent _presence_ absolutely and for
  exact frontmatter _content_ provisionally — until the engines unify.
- **Skills are existence-checked only.** "Skill present" says nothing about
  its contents. For skill drift, `doctor` + re-sync (or manual inspection)
  is the tool; `diff` won't catch a stale file inside a skill dir.
- **Exit 0 even with changes.** Automation must parse the `+`/`M` lines (or
  `hasChanges` effect) rather than the exit code to detect pending syncs.
- **Verbose shows the line diff; non-verbose shows only status lines.** The
  per-line `printDiff` output exists to eyeball frontmatter changes quickly.
