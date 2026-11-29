---
name: git-release
description: >
  Drafts releases and changelogs from merged pull requests and proposes a
  semantic version bump. Use when preparing a tagged release, writing release
  notes, or generating a changelog for an upcoming version from merged PRs.
  Do not use for feature branch merges, hotfix deployments, plain version
  bumps without release notes, or analyzing uncommitted changes. Returns a
  structured release draft with a recommended version bump, grouped changelog
  entries, and a ready-to-run gh release create command.
license: MIT
compatibility: opencode, claude
metadata:
  audience: maintainers
  workflow: github
---

## What I do

- Draft release notes from merged PRs since the last release tag.
- Group merged PRs into meaningful changelog sections (features, fixes, breaking changes, docs, maintenance).
- Propose a semantic version bump (major / minor / patch) based on the merged changes.
- Produce a copy-pasteable `gh release create` command with the drafted notes.

## When to use me

Use this skill when you are preparing a tagged release and want consistent,
well-structured release notes generated from merged pull requests.

Ask clarifying questions when:

- The target versioning scheme (SemVer, CalVer, custom) is unclear.
- The previous release tag cannot be determined.
- There are merged PRs that lack conventional-commit prefixes or labels.

Do not use this skill for feature branch merges, hotfix deployments, or plain
version bumps that do not ship release notes.

## Instructions

### Phase 1: Determine the release baseline

1. Find the most recent release tag: `git describe --tags --abbrev=0`.
2. If no tag exists, treat the entire history as the baseline and note this.
3. Confirm the target branch (usually `main` or `master`) is the source of truth.

### Phase 2: Collect merged PRs

1. List PRs merged since the baseline tag using the GitHub CLI:
   `gh pr list --state merged --base main --limit 100 --json number,title,mergedAt,labels`.
2. Filter to PRs merged after the baseline tag's date.
3. Capture each PR's number, title, and labels for grouping.

### Phase 3: Group and draft the changelog

1. Bucket PRs into sections based on labels or conventional-commit prefixes:
   - **Breaking Changes** — `!` or `BREAKING CHANGE`
   - **Features** — `feat`
   - **Bug Fixes** — `fix`
   - **Documentation** — `docs`
   - **Maintenance** — `chore`, `refactor`, `ci`, `test`, `build`
2. Write one concise, user-facing bullet per PR, ending with the PR reference `(#123)`.
3. Omit empty sections.

### Phase 4: Propose a version bump

1. Read the current version from the latest tag (or `package.json`).
2. Recommend a bump using SemVer rules:
   - **major** — any breaking change is present.
   - **minor** — new features, no breaking changes.
   - **patch** — only fixes, docs, or maintenance.
3. State the current version and the proposed next version explicitly.

### Phase 5: Produce the release command

1. Assemble the changelog into a release body.
2. Emit a ready-to-run command:
   `gh release create <version> --title "<version>" --notes "<body>"`.
3. Present the command for the user to review and run; do not execute it.

## Output format

When providing results:

- **Current version** and **Proposed version** with the bump type (major/minor/patch).
- **Changelog** grouped by section, each entry ending with its PR reference.
- A **ready-to-run `gh release create` command** containing the drafted notes.
- A short note on any assumptions or PRs that could not be classified.

## Examples

### Example 1: Standard minor release

**Input:** "Prepare a release for everything merged since v1.4.0."

**Output:**

```
Current version: v1.4.0
Proposed version: v1.5.0 (minor)

## Features
- Add dark mode toggle to settings (#142)
- Support exporting reports as CSV (#150)

## Bug Fixes
- Fix timezone offset in scheduled digests (#147)

## Documentation
- Document the new webhook retry policy (#151)
```

```bash
gh release create v1.5.0 --title "v1.5.0" --notes "## Features
- Add dark mode toggle to settings (#142)
- Support exporting reports as CSV (#150)

## Bug Fixes
- Fix timezone offset in scheduled digests (#147)

## Documentation
- Document the new webhook retry policy (#151)"
```

### Example 2: Breaking change forces a major bump

**Input:** "What version should this be? We merged a breaking API change."

**Output:**

```
Current version: v2.3.1
Proposed version: v3.0.0 (major — breaking change detected)

## Breaking Changes
- Rename /v1/users endpoint to /v2/users (#201)

## Features
- Add pagination to the users listing (#205)
```

```bash
gh release create v3.0.0 --title "v3.0.0" --notes "## Breaking Changes
- Rename /v1/users endpoint to /v2/users (#201)

## Features
- Add pagination to the users listing (#205)"
```
