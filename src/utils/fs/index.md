# src/utils/fs — Filesystem primitives, atomic writes, and path safety

## What this is

`utils/fs` is the _only_ place in the library allowed to touch the disk
directly. Everything above it (`core`, `cli`) goes through these helpers
instead of calling `node:fs` ad hoc. That centralization buys three things:

1. **Consistency** — directory-creation, recursive copy, and "return empty if
   missing" behaviors are defined once, so every caller gets the same semantics.
2. **Safety** — path sanitization (traversal + null-byte guards) lives here, so
   the security boundary is auditable in one file.
3. **Atomicity** — agent writes go through a temp-file + rename helper, so a
   crash mid-write can never leave a half-written agent file behind.

This folder also owns _path resolution_: where the parent project is
(`process.cwd()`), where the toolkit's own bundled `agents/`/`skills/` live
(relative to the module, layout-aware), and the default config filename.

## Contents

### `operations.ts` — everyday file/dir verbs

Thin, predictable wrappers over `node:fs`: `readFile`, `writeFile`,
`copyFile`, `copyDirectory`, `copyPath` (file _or_ tree), `removeDirectory`,
`ensureDirectory`, `exists`, `readDirectory`, `stat`, `isDirectory`, `isFile`.
Two behaviors matter:

- **`ensureDirectory` semantics** — write/copy helpers create parent dirs
  automatically, so callers never pre-create paths.
- **`readDirectory` returns `[]` when the dir is absent** (and `isDirectory`/
  `isFile` return `false`) instead of throwing. Sync code lists directories
  defensively everywhere; these no-throw reads are what make that ergonomic.

### `atomic.ts` — crash-safe writes

`writeFileAtomic` writes to a random-named temp file in the _same_ directory,
then renames it over the target. Rename within one filesystem is atomic, so
readers only ever see the old complete file or the new complete file — never a
torn write. On any error it unlinks the temp file and rethrows. This is the
write path for synced agent files.

### `paths.ts` — where things live

- `baseDir` resolves the module's own directory in both ESM and CJS builds
  (the bundler replaces `import.meta` in CJS, so that branch is guarded).
- `getParentProjectRoot()` is simply `process.cwd()` — the toolkit always
  treats the directory it was invoked from as the project root.
- `getToolkitDir()` (and `…AgentsDir`/`…SkillsDir`) locates the bundled
  `agents/`/`skills/` content. It is _layout-aware_: in a bundled build the
  content sits beside `dist/esm|cjs`; under `tsx` source runs it resolves
  differently. This is why the same code works from `src/` and from `dist/`.
- `getPackageVersion()` walks up from the module to find `package.json`,
  caches the result, and falls back to `0.0.0`.
- `DEFAULT_CONFIG_NAME` (`agentic-toolbox.json`), `resolveTargetDir`, and
  `getConfigPath` centralize target/config path construction.

### `sanitization.ts` — the security boundary

- `sanitizePath(path, root)` rejects non-strings, null bytes (a classic
  injection vector), and — critically — anything that resolves _outside_ the
  project root (`../` traversal), throwing a `ValidationError` with detail.
- `sanitizeConfigPath(custom?)` defaults to the project-root config file,
  runs the same traversal check, and additionally requires a `.json` suffix.
- Because config loading and target resolution both funnel through here, a
  hostile or mistaken path in `agentic-toolbox.json` cannot make the tool
  read or write outside the project. This file is small on purpose: the whole
  path-safety story should be reviewable at a glance.

### Tests

Five suites — the most of any util area: `operations.test.ts`,
`atomic.test.ts`, `atomic-paths.test.ts` (write/rename + nested-path cases),
`paths.test.ts` (root/toolkit-dir resolution across layouts), and
`sanitization.test.ts` (traversal and null-byte rejections). They protect the
two promises callers rely on: writes are atomic, and escapes are refused.

## How it fits together

`core/config` sanitizes the config path (via `sanitization`) before reading;
`core/sync` backs up, cleans, copies, and atomically writes target trees
(via `operations` + `atomic`); the merger copies skill trees with
`copyPath`. `paths` is consulted whenever code needs "the project" vs "the
toolkit" — that project/toolkit distinction is the backbone of the whole sync
model (project `./agents` override toolkit templates). The barrel
(`fs/index.ts`) re-exports these so the rest of the code imports from `@utils`.

## Key ideas & gotchas

- **Don't import `node:fs` above this layer.** If you need a new fs behavior,
  add it here so sanitization/atomicity guarantees apply uniformly.
- **`readDirectory` on a missing dir returns `[]`** — convenient, but it also
  means a typo'd path fails _silently_ (empty) rather than loudly. When
  debugging "nothing synced," check the resolved path first.
- **`getToolkitDir` depends on build layout.** If you change the Vite output
  structure, re-verify this resolution or bundled agents/skills won't be found.
- **Sanitization throws; it doesn't clamp.** A traversal attempt is an error
  the user must fix in their config, not something to silently rewrite.
