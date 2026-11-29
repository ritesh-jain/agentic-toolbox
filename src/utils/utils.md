# Module: `src/utils`

Low-level, dependency-free building blocks shared by every other layer. Imports
only from `@/types`; never from `core` or `cli`. Split into three concerns:
filesystem, logging, and errors.

## Purpose

Provide safe, reusable primitives — filesystem I/O with path safety, a leveled
console logger, and a structured error hierarchy — so that `core` and `cli` never
touch raw `fs`/`console` directly.

## Key files & exports

### `fs/`

- `index.ts` — barrel over the four files below.
- `operations.ts` — thin sync wrappers over `fs`: `readFile`, `writeFile` (creates
  parent dirs), `copyFile`, `copyDirectory`, `removeDirectory`, `exists`,
  `readDirectory`, `stat`, `isDirectory`, `isFile`.
- `atomic.ts` — `writeFileAtomic`: writes to a `.<name>.tmp.<random>` temp file then
  `renameSync`s into place, unlinking the temp file on failure. Prevents partial
  writes.
- `paths.ts` — environment-aware path resolution: `DEFAULT_CONFIG_NAME`,
  `getPackageVersion` (walks up to find `package.json`, caches), `getParentProjectRoot`
  (`process.cwd()`), `getToolkitDir`/`getToolkitAgentsDir`/`getToolkitSkillsDir`
  (resolved relative to this module via `import.meta.url`), `resolveTargetDir`,
  `getConfigPath`.
- `sanitization.ts` — `sanitizePath` (rejects non-strings, null bytes, and
  directory traversal outside a root via `path.relative`) and `sanitizeConfigPath`
  (defaults to `agentic-toolbox.json`, enforces `.json` suffix). Both throw
  `ValidationError`.

### `logging/`

- `levels.ts` — `LogLevel` (`debug|info|warn|error|success`), `LoggerOptions`,
  `Logger` interface (includes `raw` for prefix-free output).
- `console.ts` — `ConsoleLogger` (level filtering, TTY-aware color, separate
  stdout/stderr routing; warn/error go to stderr), `createLogger`, the shared
  `logger` singleton, and `log(message, verbose)`.
- `index.ts` — barrel.

### `errors/`

- `classes.ts` — `AgenticToolboxError` base (captures `code`, `context`, `path`,
  `target`, has `toJSON`) with subclasses `ConfigError`, `SyncError`,
  `TransformError`, `ParseError`, `FsError`, `CliError`, `ValidationError`; plus
  per-domain code-group constants (`ConfigErrorCode`, `SyncErrorCode`, …) whose
  values are sourced from `types` `ERROR_CODES`.
- `codes.ts` — re-exports `ERROR_CODES`/`ErrorCode` from `@/types` (no second copy).
- `messages.ts` — pure `MESSAGES` string builders (`invalidArgs`, `unknownFlag`,
  `pathTraversal`, etc.); no imports, no side effects.
- `index.ts` — barrel.

## Notable behaviors

- **Zero-symlink / safety rules** live here: `sanitizePath` is the gate that
  enforces path containment before any filesystem write.
- Color is auto-disabled when the output stream is not a TTY.
- The `logger` singleton is configured at runtime by commands via `setLevel` /
  `setColor`.

## Connections

- Imports only `@/types`.
- **`core/config`** uses `sanitizeConfigPath`, `DEFAULT_CONFIG_NAME`, path helpers,
  and `ConfigError`/`ConfigErrorCode`.
- **`core/sync`** uses path helpers, `sanitizePath`, `log`/`logger`, and `SyncError`.
- **`core/transform`** uses `ParseError`/`ParseErrorCode`.
- **`cli`** uses `logger`, `getPackageVersion`, `sanitizeConfigPath`, `CliError`,
  and `MESSAGES`.
