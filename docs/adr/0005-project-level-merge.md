# 5. Project-Level Merge Overrides Package Templates

- **Status:** Accepted

## Context

The package ships default `agents/` and `skills/` templates. Consumers need to
add their own definitions or override shipped ones without forking the package or
editing files inside `node_modules`.

## Decision

Merge order is: package templates first, then the project's own `./agents` and
`./skills` (resolved from `process.cwd()`), with the project winning on
conflicts.

- `mergeAgents` / `mergeSkills` in `src/core/sync/merger.ts` copy toolkit files,
  then overlay project files; a project file with the same name overwrites the
  toolkit file (reported in `MergeResult.overwritten`).
- Skills merge recursively; project skills overwrite toolkit skills.
- Toolkit dir is resolved via `getToolkitDir()` (relative to the installed
  package); project dir via `getParentProjectRoot()` (`process.cwd()`).

## Consequences

- Users customize/extend without touching the installed package.
- Project definitions always take precedence — predictable override semantics.
- `MergeResult` reports added/overwritten/skipped for transparency.
- No deletion of toolkit files by the project (overlay-only); removals require
  post-sync cleanup.
