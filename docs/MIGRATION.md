# Migration Guide

This guide covers the real migrations `agentic-toolbox` has gone through since
the 0.1.x line. Each section follows the same shape: **what changed / why /
what to do**, plus whether the change is **breaking** or **non-breaking** for
consumers.

For the full decision log, see [`docs/adr/`](adr/README.md). For per-release
notes, see [`CHANGELOG.md`](../CHANGELOG.md).

> **Audience:** people upgrading an existing install, or contributors moving
> code between the old flat layout and the current modular layout.
>
> **Legend:** 🟢 non-breaking · 🟡 behavior change, usually opt-in · 🔴 breaking

---

## 1. Regex frontmatter parser → `yaml` package 🟢

**What changed.** Frontmatter between `---` fences used to be pulled out and
parsed with a regular expression. It is now parsed with the [`yaml`](https://eemeli.org/yaml/)
package (added in 0.3.0, ADR [0002](adr/0002-yaml-frontmatter-parser.md)):

- `parse()` for plain frontmatter → `FrontmatterData`.
- `parseDocument()` when comments/formatting must survive (the
  `transform.preserveComments` path).
- `stringify()` / `doc.toString()` for serialization.

A minimal regex still locates the `---` fences and splits off the body; the YAML
content between them is always handed to `yaml`.

**Why.** A regex-only extractor cannot reliably handle nested structures,
quoting, multiline scalars, or comments, and produced poor error messages. The
`yaml` parser gives robust handling of real-world YAML and precise
line/column error locations via `linePos` (surfaced as `ParseError`).

**What to do.** Nothing for consumers — agent and skill files are authored the
same way. Malformed fences now fall back to "no frontmatter" rather than
throwing, and genuine YAML errors are reported with line/column.

**Impact.** Adds a runtime dependency (`yaml ^2.5.0`). No consumer-facing API or
file-format change.

---

## 2. Flat `src/*.ts` → modular `src/{cli,core,types,utils}` 🟡

**What changed.** The original codebase (0.1.0) was seven flat files under
`src/`. In 0.3.0 (commit `87a7616`, ADR [0001](adr/0001-modular-architecture.md))
`src/` was reorganized into four layers with strictly one-directional imports:

```
types  →  utils  →  core  →  cli
```

- `types/` — shared types and constants (no runtime logic; leaf layer).
- `utils/` — reusable helpers (`fs`, `logging`, `errors`); may import `types`.
- `core/` — engine, transform, config, sync; may import `utils` and `types`.
- `cli/` — argument parsing, commands, help; may import `core`, `utils`, `types`.

A layer may only import from layers below it. Reverse or same-layer sideways
imports are disallowed.

**Old → new mapping.**

| Old (flat)         | New location(s)                                                                 |
| ------------------ | ------------------------------------------------------------------------------- |
| `src/index.ts`     | `src/index.ts` (entry point, shebang → `dist/index.js`)                          |
| `src/cli.ts`       | `src/cli/` — `args/`, `commands/`, `help/`, `run-cli.ts`                         |
| `src/config.ts`    | `src/core/config/` — `loader.ts`, `schema.ts`, `discovery.ts`                    |
| `src/constants.ts` | `src/types/constants.ts` + domain-scoped constants (e.g. strip fields in `src/core/transform/stripper.ts`, targets in `src/types/targets.ts`) |
| `src/transform.ts` | `src/core/transform/` — `parser.ts`, `stripper.ts`, `reassembler.ts`, `pipeline.ts` |
| `src/sync.ts`      | `src/core/sync/` — `engine.ts`, `targets/`, `merger.ts`, `manifest.ts`           |
| `src/types.ts`     | `src/types/` — `cli.ts`, `config.ts`, `errors.ts`, `sync.ts`, `transform.ts`, `targets.ts` |
| _(new)_            | `src/utils/` — `errors/`, `fs/`, `logging/` (did not exist in the flat layout)   |

All `index.ts` files are now pure barrel re-exports (no implementation).

**Why.** Without enforced boundaries, imports drifted in every direction, making
the dependency graph hard to reason about and easy to break. One-directional
layering keeps the graph acyclic and lets lower layers be tested in isolation
from the CLI. It also removed the monolithic `constants` file in favor of
domain-scoped constants ("feature locality").

**What to do.**

- **Consumers:** nothing — this is internal. The package entry point is
  unchanged.
- **Contributors:** update any deep imports (e.g.
  `@/core/transform/parser.js`) to the new paths, and respect the
  `types → utils → core → cli` direction. Path aliases (`@/`, `@types/`,
  `@core/`, `@utils/`, `@cli/`) are resolved at runtime by `tsc-alias`.
- **Note:** layering is enforced by convention/review, not by an automated
  import-boundary lint (yet).

**Impact.** Internal refactor; no public API change.

---

## 3. Package rename `agentic-toolkit` → `agentic-toolbox` 🔴

**What changed.** In 0.2.0 the package was renamed across the entire codebase
(CHANGELOG 0.2.0):

- **npm package / bare name:** `@riteshjain/agentic-toolkit` → `agentic-toolbox`
  (this bare-name change first landed in 0.1.5).
- **Binary name:** `agentic-toolkit` → `agentic-toolbox`.
- **Config file:** `agentic-toolkit.json` → `agentic-toolbox.json`.

**Why.** Consistent naming and repository URLs (`ritesh-jain/agentic-toolbox`)
across source, docs, and the published artifact.

**What to do.**

1. Reinstall under the new name:
   ```bash
   npm uninstall agentic-toolkit
   npm install -g agentic-toolbox
   ```
2. Rename your config file:
   ```bash
   mv agentic-toolkit.json agentic-toolbox.json
   ```
3. Update any scripts/CI that call the old binary name `agentic-toolkit` to
   `agentic-toolbox`.

**Impact.** Breaking: the old binary name and config filename are no longer
recognized.

---

## 4. `src/shared` merged into `src/types` 🟢

**What changed.** 0.4.0 briefly introduced `src/shared/targets.ts` as a single
source of truth for target definitions. In 0.5.0 (commits `c62a12a`, `2fe54ff`)
`src/shared` was eliminated and its contents folded into `src/types`, with
target definitions consolidated into `src/types/targets.ts` as the single
source of truth (target definitions, target options, and strip fields together).

**Why.** Two competing locations for the same definitions invited drift.
Collapsing to one module under the `types` leaf layer removes duplication and
keeps the dependency graph one-directional.

**What to do.**

- **Consumers:** nothing.
- **Contributors:** import target definitions/options from `@/types` (e.g.
  `@/types/targets.js`); do not recreate a `src/shared` directory.

**Impact.** Internal consolidation; no public API change.

---

## 5. ESM-only publish 🔴

**What changed.** The package is now published as **ESM-only** (ADR
[0006](adr/0006-esm-only-publish.md), 2026-11-28):

- `"type": "module"`.
- The `exports` map exposes only the `import` condition — there is **no**
  `require` condition. The earlier plan (AD13) to ship a real CJS build was
  dropped.
- `main`, `module`, and `types` all point at `dist/` (`dist/index.js`,
  `dist/index.d.ts`).
- Build is `tsc` + `tsc-alias`; source maps and declarations emitted to `dist/`.

**Why.** The project builds with `typescript@^7` using `module` /
`moduleResolution: NodeNext`. TypeScript 7 has no CJS-compatible
`moduleResolution` combination that also satisfies the codebase's ESM usage, so
a dual ESM+CJS build under a `require` condition is not viable without
significant friction.

**What to do.**

- Use ESM `import`, or a Node ESM-compatible loader.
- Do **not** rely on `require('agentic-toolbox')` — it is unsupported.
- Ensure your runtime is Node **≥ 20** (`engines.node >= 20.0.0`).
- Update any tooling that still assumes CJS `require` interop.

**Impact.** Breaking for CommonJS consumers using `require()`. Aligns with the
Node 20+ baseline.

---

## 6. Config additions (upgrading `agentic-toolbox.json`) 🟡

New config fields were added in the Unreleased line. All are **optional** and
defaulted, so existing configs keep working — but here is what each does and
what to set.

| Field | Type | Default | Status | Notes |
| ----- | ---- | ------- | ------ | ----- |
| `sync.backup` | boolean | `true` | ✅ wired | Before syncing, copy the target dir to a timestamped `<target>.bak-<timestamp>`. Set `false` to skip backups. |
| `transform.preserveComments` | boolean | `false` | ✅ wired | Retain comments when reassembling frontmatter (uses `parseDocument`/`Document` round-trip). |
| `sync.incremental` | boolean | `false` | 🟡 partial | Skips the destructive wipe and only rewrites files whose transformed content differs, using a sync manifest. Works, but treat as partial/reserved — semantics may still evolve. |

**Why.** Give users control over destructive syncs (backup), lossless
frontmatter round-tripping (preserve comments), and faster repeat syncs
(incremental).

**What to do.** Start from the default config shape and opt in as needed:

```json
{
  "targets": ["opencode", "claude"],
  "sync": {
    "backup": true,
    "incremental": false
  },
  "transform": {
    "preserveComments": false
  },
  "paths": {
    "agents": "agents",
    "skills": "skills"
  }
}
```

Notes:

- Unknown top-level fields are rejected by config validation — only `targets`,
  `sync`, `transform`, and `paths` are recognized.
- `sync.incremental` is routed from the CLI into `config.sync.incremental`; the
  engine loads/writes a manifest and skips unchanged files. Because it is
  partial, leave it `false` unless you have verified your workflow against it.

**Impact.** Non-breaking: all new fields are optional with safe defaults.

---

## Quick reference: breaking vs non-breaking

| Migration | Breaking? | Consumer action |
| --------- | --------- | --------------- |
| 1. YAML parser | 🟢 No | None |
| 2. Modular `src/` | 🟡 Internal | Contributors: fix deep imports, respect layering |
| 3. Package rename | 🔴 Yes | Reinstall as `agentic-toolbox`, rename config file |
| 4. `shared` → `types` | 🟢 No | Contributors: import from `@/types` |
| 5. ESM-only | 🔴 Yes | Use `import`, drop `require()`, Node ≥ 20 |
| 6. Config additions | 🟡 No (opt-in) | Optionally set `sync.backup` / `transform.preserveComments` |