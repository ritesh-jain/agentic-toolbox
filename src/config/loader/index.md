# src/core/config/loader — From file-on-disk to trusted `LoadedConfig`

## What this is

The loader is the front door for configuration: given an optional explicit
path, it produces a `LoadedConfig` the rest of the system can trust without
further checks. It runs a fixed pipeline — **sanitize the path → read or
discover → parse → validate → resolve targets → return**. Every command
(`sync`, `validate`, `diff`, `doctor`, `init`) starts here, so this one
function defines what "the config" means for a run.

Its job is less about reading JSON than about _failing informatively_:
a missing file (discover), malformed JSON (structured error), invalid shape
(all problems at once), and unresolvable targets are each handled distinctly
so the user hears exactly what to fix.

## Contents

### `loader.ts` — `loadConfig(customPath?)`

1. **Sanitize.** `sanitizeConfigPath` defaults to
   `<projectRoot>/agentic-toolbox.json` and guarantees the path stays inside
   the project and ends in `.json` (see `utils/fs` sanitization). Nothing is
   read before this check passes.
2. **Read or discover.** If the file exists, read + `JSON.parse` it; a parse
   failure becomes a `ConfigError` (`CONFIG_INVALID_JSON`) carrying the path
   and the underlying parser message. If it doesn't exist, fall back to
   [`discoverConfig`](../discovery/index.md) for a zero-config bootstrap.
3. **Validate.** `validateConfig` (schema) returns _all_ problems; if the
   list is non-empty the loader throws one `ConfigError`
   (`CONFIG_VALIDATION_FAILED`) embedding every `ValidationErrorDetail`, so
   the user fixes everything in one pass instead of one-error-at-a-time.
4. **Resolve targets.** `resolveTargets` defaults an empty/absent `targets`
   to `['agents']` — the neutral standard — matching discovery's final fallback.
5. **Re-validate targets (defense in depth).** Even though the schema already
   checked target names, the loader calls `validateTargets` again and wraps
   any failure as `CONFIG_UNKNOWN_TARGET`. This guarantees no non-string or
   unknown target can reach filesystem operations, even if a future schema
   change loosens validation.

The result spreads the parsed `Config` plus `resolvedTargets` into a
`LoadedConfig` — the raw selection fields are preserved alongside the
authoritative target list.

### Tests

`loader.test.ts` exercises the branches: happy-path load, auto-discovery when
the file is absent, invalid JSON → `CONFIG_INVALID_JSON`, schema violations →
`CONFIG_VALIDATION_FAILED` with collected details, and unknown-target →
`CONFIG_UNKNOWN_TARGET`. It protects the pipeline ordering (sanitize before
read; validate before resolve) that the commands depend on.

## How it fits together

`loadConfig` sits directly under every command handler: `sync`/`diff`/
`doctor` call it first thing, `validate` calls it to check a config, and
`init` is the exception (it _creates_ rather than loads). Downstream, `core`
trusts `LoadedConfig` completely — target validation, shape checks, and
JSON-malformation handling all happened here, so sync code never re-checks
config sanity. Errors thrown here are `ConfigError`s from `utils/errors`,
which `run-cli` renders with the failing path/target context.

## Key ideas & gotchas

- **Missing file is not an error.** It triggers discovery. So "config not
  found" only surfaces indirectly — an empty discovered selection syncs
  nothing. If a run mysteriously does nothing, check whether the intended
  config path actually exists (a typo'd `--config` path silently discovers).
- **Validation is collective, then fatal.** All schema problems are gathered
  and reported together, then loading stops. You won't get partial configs.
- **Targets are validated twice on purpose** (schema + loader). If you loosen
  one, the other still guards the filesystem boundary — keep both.
- **`resolveTargets` defaults to `['agents']`, discovery defaults the same
  way.** Two fallbacks, one behavior — an empty project always has _a_ target.
