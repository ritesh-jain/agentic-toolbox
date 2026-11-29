# Release

Manual release flow. Publishing is automated via GitHub Actions with npm OIDC
trusted publishing and provenance; promotion to public is a manual step.

> Requires **Node >= 20** (`engines.node` is `>=20.0.0`) and a recent npm
> (npm >= 10.8 for OIDC trusted publishing).

## Steps

1. **Bump the version** in `package.json` (follow semver).

   ```bash
   npm version <major|minor|patch> --no-git-tag-version
   ```

2. **Update `CHANGELOG.md`** — move the `[Unreleased]` entries under a new
   dated heading and leave a fresh empty `[Unreleased]` section:

   ```markdown
   ## [Unreleased]

   ## [0.5.4] - 2026-11-28

   ### Added

   - ...
   ```

3. **Open a PR** with the version bump and changelog changes. CI
   (`validate.yml`) runs build, tests, and `package.json` validation on the PR.

4. **Merge to `main`.** This triggers `publish.yml`, which stages the package to
   npm via OIDC with provenance.

5. **Promote manually** to publish the staged version publicly:

   ```bash
   npm promote agentic-toolbox
   ```

## Notes

- The package is published to npm as `agentic-toolbox`.
- `prepublishOnly` runs `clean` + `build`, so `dist/` (including copied
  `agents/` and `skills/`) is always fresh at publish time.
- Keep `CHANGELOG.md` in the [Keep a Changelog](https://keepachangelog.com/)
  format; the top section should be `[Unreleased]` between releases.
