# src — Agentic Toolbox engine (entry + layer map)

## What this is

`src` is the entire runtime of the Agentic Toolbox: a cross-platform engine
that syncs AI **agent** and **skill** definitions from one master copy into
each tool's expected layout (`.opencode/`, `.claude/`, `.agents/`), transforming
frontmatter per platform as it goes. Define once, sync everywhere.

The tree is organized as four strict layers with one-directional dependencies
(`types → utils → core → cli`), per-feature folders, and barrel `index.ts`
files — imports are barrel-only and extensionless (`@types`, `@utils`,
`@core`, `@cli`). Every directory carries an `index.md` (this file's children,
recursively) explaining purpose and key ideas; **start at the relevant
`index.md` and walk down** rather than opening files cold. Deeper pre-existing
specs (execution details, ADRs, guides) live in the repo-root `docs/` folder
and selected co-located docs, linked from the indexes that own them.

**Build note:** `index.ts` (below) is the bin entry. Vite bundles it to
`dist/esm/index.js` (the published `agentic-toolbox` binary, chmod +x by the
build) plus a CJS build and type declarations; the toolkit's own bundled
`agents/`/`skills/` masters are copied into `dist/` alongside. Source runs
(tsx/vitest) resolve the same content from `src/`-adjacent locations — see
[utils/fs paths](utils/fs/index.md).

## Contents

### `index.ts` — binary entry

Shebang entry point: imports `runCli` from `cli` and hands it `process.argv`.
No logic beyond wiring — all behavior is in the layers below. (Tests:
`index.test.ts`, `smoke.test.ts`.)

### [`types/`](types/index.md) — the shared contract (leaf)

**Purpose:** give every layer one agreed vocabulary of shapes, so layers can
cooperate without depending on each other cyclically.
**Responsible for:** defining what things _look like_ — the `Config`/`Target`
model, sync + transform contracts, CLI argument types, the canonical
`ERROR_CODES`, and `TARGET_DEFINITIONS`. It owns shapes, never behavior:
imports nothing, and every other layer imports it.

### [`utils/`](utils/index.md) — infrastructure

**Purpose:** provide safe, reusable low-level capabilities (disk, output,
failure reporting) so higher layers never hand-roll I/O or formatting.
**Responsible for:** all direct filesystem access — `fs` operations, atomic
writes, layout-aware paths, traversal-safe sanitization — plus the `Logger`
contract/impl and the structured `AgenticToolboxError` hierarchy. Depends on
`types` only.

### [`core/`](core/index.md) — domain logic

**Purpose:** implement the toolkit's actual behavior — understand the user's
config, rewrite files per platform, and sync them safely.
**Responsible for:** config load/validate/discover ([config](core/config/index.md)),
the functional transform pipeline ([transform](core/transform/index.md)), and
the sync engine (`sync`: orchestrator → per-target executor → OOP
targets/merger/manifest, gated by selection + conflict). Depends on `types` +
`utils`; never on `cli`.

### [`cli/`](cli/index.md) — user interface (top layer)

**Purpose:** be the only layer the user touches — turn `argv` into typed
arguments, run one command, render its output, and set the process exit code.
**Responsible for:** `run-cli` dispatch, argument parsing ([args](cli/args/index.md):
flag/command registries, strategy-pattern parsing), the five
[commands](cli/commands/index.md) (`sync`, `init`, `validate`, `diff`,
`doctor`), and registry-generated [help](cli/help/index.md). Owns
argv/stdout/exit codes exclusively.

## How it fits together

One run, top to bottom:

```
bin (index.ts)
  → cli/run-cli        parse argv, configure logger, route, exit code
    → cli/commands/*   thin handlers (load → delegate → report)
      → core/config    sanitize → parse/discover → validate → LoadedConfig
      → core/sync      orchestrator → per-target executor
                         prepare (backup → cleanup → mkdir)
                         agents: OOP transform (whitelist) | merger copy
                         skills: merger copy · record manifest
      → core/transform functional pipeline (diff previews only)
    → @utils           fs (sanitize/atomic/copy), logging, structured errors
  (everyone)         → @types shapes + ERROR_CODES + TARGET_DEFINITIONS
```

Sync writes target trees; `doctor` later audits them against the manifests
sync recorded. `diff` previews through the functional transform — the one
place the two transform implementations meet (see Gotchas).

## Key ideas & gotchas

- **Layering is law:** `types → utils → core → cli`, barrels only, no cycles.
  New cross-cutting shapes go in `types`; new I/O goes in `utils`;
  orchestration in `core`; argv/exit codes only in `cli`.
- **Two transform engines exist** (OOP whitelist for `sync`, functional
  blacklist for `diff`, shared YAML parser). Field-policy changes must touch
  both — or unify them. This is the codebase's main known debt; each
  engine's index explains its side.
- **Safety invariants live low:** path traversal is refused in `utils/fs`
  sanitization; writes are atomic; backups snapshot only `agents/`+`skills/`
  into `backups/<ts>/`; cleanup preserves `backups/`; empty selection syncs
  nothing. When behavior surprises, check these layers first.
- **Config is validated once** ([core/config](core/index.md)): downstream
  trusts `LoadedConfig`. A missing config discovers a target; a malformed one
  fails with every problem listed at once.
