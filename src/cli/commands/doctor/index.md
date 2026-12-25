# src/cli/commands/doctor — The `doctor` command handler (read-only drift report)

## What this is

`doctor` is the toolkit's health check: a strictly read-only report comparing
what each target directory _contains_ against what the tool _manages_ (the
union of toolkit templates and project overrides, cross-checked with the
last-sync manifest). Its most valuable output is the warning nobody else
gives: **foreign files** sitting in a target dir that the next sync's cleanup
would wipe. Run it before a sync in a hand-edited `.opencode/` and it tells
you exactly what you'd lose.

The name is the Unix-doctor convention (diagnose, don't treat): `doctor`
performs no writes, no deletes, no backups — diagnosis only. (`check` is its
alias; see [args/subcommands](../../args/subcommands/index.md).)

## Contents

### `doctor.ts` — `doctorCommand(args)`

1. **Compute the managed set.** `collectManagedAgents` /
   `collectManagedSkills` gather names (agent filenames / skill dir names)
   from _both_ the toolkit dir and the project dirs — i.e. everything a sync
   would manage. This is name-set union, not selection-filtered: `doctor`
   reports against potential management, so it errs toward flagging risk.
2. **Per target:**
   - Load the target's [manifest](../../../core/sync/manifest/index.md) and
     report "last sync: N file(s) recorded" (or "no manifest recorded yet" —
     a normal first-run state, not an error).
   - If the target dir is absent: report "not present (nothing to back up)".
   - Else `reportManagedDir` for `agents/` and `skills/`: counts entries,
     lists managed ones present (debug `=`), and **warns on foreign entries**
     (`! … not managed … at risk on next sync wipe`) — files in the target
     that neither the toolkit nor the project owns, which cleanup would remove.
3. **Footer** "Doctor complete - no changes made", exit 0 (diagnostics are
   the product; findings don't fail the command).

Supporting cast: `collectManagedAgents/Skills` (name-set builders over both
source trees), `reportManagedDir` (count + foreign-flag per subdir). Paths are
sanitized via `sanitizePath` (manifest dir) like everywhere else.

### Tests

`doctor.test.ts` covers managed/foreign classification, manifest reporting
(present and absent), missing-target handling, and the read-only guarantee
(no files created/modified). It protects the core promise: doctor informs,
never alters.

## How it fits together

Registered as `doctor` (alias `check`) in
[args/subcommands](../../args/subcommands/index.md). It composes
`loadConfig` + `getTargetConfig` + `loadManifest` (all `@core`) over direct
read-only `fs` listings, rendering via `logger` (`warn` for foreign entries).
It is the _consumer_ that gives the [manifest](../../../core/sync/manifest/index.md)
its purpose: sync writes records, doctor reads them. The managed-set logic
duplicates sync's source enumeration (toolkit + project) as a _names-only_
projection — if sync's source rules change, doctor's must follow.

## Key ideas & gotchas

- **Foreign = at risk, by definition of cleanup.** `syncTarget` wipes
  everything except `backups/` on non-`warn` syncs. Doctor's `!` lines are
  literally "cleanup will delete these" — move anything precious out first.
- **Managed ≠ selected.** Doctor flags against the full toolkit+project name
  union, not the config selection. A file only the toolkit owns (but you
  didn't select) reads as managed — doctor warns about _ownership_, sync
  governs _selection_. Don't conflate a clean doctor with a complete sync.
- **No manifest is not an error.** It means "never synced (or cleaned)" —
  doctor still reports directory contents; only the last-sync line changes.
- **Exit 0 always on completed diagnosis.** Findings (foreign files, missing
  manifest) are report content, not failures. Parse the warnings, not the code.
