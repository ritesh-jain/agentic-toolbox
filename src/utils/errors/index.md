# src/utils/errors — Structured errors with canonical codes

## What this is

This folder is how the toolkit _fails well_. Instead of scattered
`throw new Error("some string")` calls, every failure is a typed
`AgenticToolboxError` carrying a canonical code (from `@types`), a structured
context, and optionally the file path or target involved. That consistency is
what lets the CLI print the same-shaped error everywhere, lets `--json` mode
emit machine-readable failures, and lets tests assert on _codes_ rather than
fragile message text.

It sits in the `utils` layer and depends only on `types` (for `ERROR_CODES`).
Nothing here knows about config, sync, or the CLI — it just provides the
vocabulary all of those layers use to report problems.

## Contents

### `classes.ts` — the error hierarchy

- `AgenticToolboxError` is the base: it takes an `ErrorContext` (code +
  message + details + optional path/target) and exposes them as fields, plus a
  `toJSON()` for serialization. It preserves V8 stack traces properly via
  `Error.captureStackTrace`.
- The subclasses — `ConfigError`, `SyncError`, `TransformError`, `ParseError`,
  `FsError`, `CliError`, `ValidationError` — are intentionally thin: each just
  fixes its own `name`. Their value is _categorization_: a caller (or a test)
  can `instanceof`-check which subsystem failed.
- The bottom half defines per-area code-group constants (`ConfigErrorCode`,
  `SyncErrorCode`, …), each a typed subset of the canonical `ERROR_CODES`,
  with a matching union type. So parser code imports `ParseErrorCode` and can
  only throw parse codes — the compiler keeps the vocabulary tidy.

### `codes.ts` — a deliberate re-export

This tiny file re-exports `ERROR_CODES` and the `ErrorCode` type from
`@types`. It exists so the rest of the codebase imports error codes from one
place (`@utils`) without each call site reaching into `@types` directly. The
codes themselves are _defined_ in `types/errors.ts`; this is just the doorway.

### `messages.ts` — human-readable message builders

- `MESSAGES` is a pure, import-free table of message templates
  (`invalidArgs`, `unknownFlag`, `configInvalidJson`, `pathTraversal`,
  `configMustBeJson`, …). Most are one-line functions interpolating a detail
  into a sentence.
- Centralizing wording here means the same failure reads the same way no
  matter which layer raised it, and copy edits happen in exactly one file.
  Because it's pure (no imports, no side effects), it's trivially testable and
  safe to import from anywhere, including the sanitization guards in `fs`.

### Tests

Three co-located suites: `classes.test.ts` (hierarchy, codes, `toJSON`),
`codes.test.ts` (the re-export surface), and `messages.test.ts` (every builder
produces its expected sentence). They protect the contract that codes stay
canonical and messages stay stable — the two things CLI output depends on.

## How it fits together

Callers construct an error by pairing a code-group constant with a message
(often from `MESSAGES`) and an `ErrorContext`, then throw the matching
subclass: the YAML parser throws `ParseError` with `ParseErrorCode`, config
loading throws `ConfigError`, path sanitization throws `ValidationError`.
`run-cli` at the top catches these, prints `message` (plus `code`/`path`/
`target` context when present), and maps success/failure to the exit code.
Because every error flows through this one hierarchy, that top-level handling
stays small.

## Key ideas & gotchas

- **Never invent a code string.** If you need a new code, add it to
  `ERROR_CODES` in `@types` first — these group constants are typed subsets
  derived from it, so a typo'd code is a compile error, not a runtime surprise.
- **Subclasses differ only by `name`.** Don't expect `ConfigError` to carry
  extra fields; categorization is the point. Put specifics in `context.details`.
- **`toJSON()` includes the stack.** Useful for `--json` diagnostics, noisy if
  you dump it casually — be aware before logging a whole error object.
- **`messages.ts` must stay pure.** Its import-freedom is a feature (usable
  from the lowest layers); adding an import there can create a cycle.
