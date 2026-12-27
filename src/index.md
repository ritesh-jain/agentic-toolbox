# src — Agentic Toolbox engine (entry + layer map)

## What this is

`src` is the entire runtime of the Agentic Toolbox: a cross-platform engine
that syncs AI **agent** and **skill** definitions from one master copy into
each tool's expected layout (`.opencode/`, `.claude/`, `.agents/`), transforming
frontmatter per platform as it goes. Define once, sync everywhere.

The tree is organized as six strict layers with one-directional dependencies
(`types → utils → targets → { config, sync } → cli`), per-feature folders, and
barrel `index.ts` files — imports are barrel-only and extensionless
(`@types`, `@utils`, `@targets`, `@config`, `@sync`, `@cli`). Every directory
carries an `index.md` (this file's children, recursively) explaining purpose
and key ideas; **start at the relevant `index.md` and walk down** rather than
opening files cold. Deeper pre-existing specs (execution details, ADRs, guides)
live in the repo-root `docs/` folder and selected co-located docs, linked from
the indexes that own them.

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
model, sync contracts, CLI argument types, the canonical `ERROR_CODES`, and the
`TARGET_NAMES` const tuple. It owns shapes, never behavior: imports nothing,
and every other layer imports it.

### [`utils/`](utils/index.md) — infrastructure

**Purpose:** provide safe, reusable low-level capabilities (disk, output,
failure reporting) so higher layers never hand-roll I/O or formatting.
**Responsible for:** all direct filesystem access — `fs` operations, atomic
writes, layout-aware paths, traversal-safe sanitization — plus the `Logger`
contract/impl and the structured `AgenticToolboxError` hierarchy. Depends on
`types` only.

### [`targets/`](targets/index.md) — first-class target domain

**Purpose:** own everything platform-specific — identity, directory, field
whitelist, frontmatter transform, destination layout, discovery markers.
**Responsible for:** the OOP `BaseTarget` (single Document-path transform with
`preserveComments`), per-target subclasses (`opencode`, `claude`, `agents`),
the target registry (`getTarget`, `getTargetConfig`, `getTargetNames`,
`TARGET_CONFIGS`, `TARGET_OPTIONS`, `validateTarget(s)`, `isValidTarget`),
and the absorbed YAML frontmatter Document utilities (`frontmatter.ts`).
Depends on `types` + `utils`; never on `config`, `sync`, or `cli`.

### [`config/`](config/index.md) — configuration

**Purpose:** turn `agentic-toolbox.json` (or its absence) into a validated
`LoadedConfig`, and auto-discover a target when no config exists.
**Responsible for:** config load, schema validation, marker-driven
auto-discovery (delegating marker checks to `@targets`). Depends on `types`,
`utils`, `targets`. Independent of `sync`.

### [`sync/`](sync/index.md) — sync engine

**Purpose:** execute the actual file movement — backup, cleanup, transform or
copy, merge, manifest.
**Responsible for:** the orchestrator (`syncToTargets`/`syncToTarget`), the
per-target executor (`syncTarget`), conflict policy, selection, the merger
(non-transform agents + all skills), and per-target manifests. Depends on
`types`, `utils`, `targets`. Independent of `config`.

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
      → config         load → discover → validate → LoadedConfig
      → sync           orchestrator → per-target executor
                          prepare (backup → cleanup → mkdir)
                          agents: OOP transform (whitelist) | merger copy
                          skills: merger copy · record manifest
    → @utils           fs (sanitize/atomic/copy), logging, structured errors
  (everyone)         → @types shapes + ERROR_CODES + TARGET_NAMES
```

Sync writes target trees; `doctor` later audits them against the manifests
sync recorded. `diff` previews through `getTarget(name).transform(...)` — the
same path `sync` uses — so preview always equals what is written.

## Key ideas & gotchas

- **Layering is law:** `types → utils → targets → { config, sync } → cli`,
  barrels only, no cycles. New cross-cutting shapes go in `types`; new I/O
  goes in `utils`; platform behavior goes in `targets`; orchestration in
  `config`/`sync`; argv/exit codes only in `cli`.
- **One transform engine:** `BaseTarget.transform` (single `yaml` Document path
  with optional `stripComments`) is shared by `sync` and `diff`. There is no
  separate functional pipeline — `src/transform` was absorbed into
  `targets/base-target/frontmatter.ts`.
- **Targets own their policy:** each target subclass declares its own
  `includeFields` whitelist, `agentsDir`/`skillsDir` layout, and
  `discoveryMarkers`. Adding a target (e.g. Copilot) is one new directory plus
  one `TARGET_NAMES` entry and one registry line — no edits to `config`,
  `sync`, or `cli`.
- **Safety invariants live low:** path traversal is refused in `utils/fs`
  sanitization; writes are atomic; backups snapshot only `agents/`+`skills/`
  into `backups/<ts>/`; cleanup preserves `backups/`; empty selection syncs
  nothing. When behavior surprises, check these layers first.
- **Config is validated once** ([config](config/index.md)): downstream trusts
  `LoadedConfig`. A missing config discovers a target; a malformed one fails
  with every problem listed at once.
