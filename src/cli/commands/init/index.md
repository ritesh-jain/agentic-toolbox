# src/cli/commands/init — The `init` command handler (scaffold config)

## What this is

`init` creates the project's `agentic-toolbox.json` — the one command whose
job is to _produce_ configuration rather than consume it. It is also the only
**interactive** command: in a terminal it prompts (target platforms, optional
agent/skill selection, conflict mode) via `@inquirer/prompts`; with flags it
runs non-interactively for scripts. All answers are folded over the canonical
[`createDefaultConfig`](../../../core/config/schema/index.md) and written as
pretty JSON, so a hand-run `init` and a scripted `init` produce equivalent
files.

## Contents

### `init.ts` — `initCommand(args)`

- **Overwrite guard first.** If `agentic-toolbox.json` exists and `--force`
  wasn't given: error + "use --force", exit 1. `init` never clobbers silently.
- **Interactivity keyed on one field.** Whether to prompt is driven by
  `needTargets = !args.targets`: supplying `--targets` means "everything
  required is known," so optional fields take flags-or-defaults and _no_
  prompts appear. Omit `--targets` and the missing required info is prompted
  for (then optionals prompt too). This single rule makes the
  interactive/scripted boundary predictable.
- **Prompts** (each lazily `import('@inquirer/prompts')` — dynamic import keeps
  `--help`/non-tty paths free of the dependency's cost and side effects):
  targets = required checkbox (`TARGET_OPTIONS`, at least one);
  agents/skills = optional checkboxes sourced from the toolkit's own
  inventories (`AGENT_OPTIONS`/`SKILL_OPTIONS` from the `@agents`/`@skills`
  barrels — the dogfooding barrels `agents/index.ts`/`skills/index.ts`);
  conflict = radio select defaulting to `warn`.
- **Assemble + write.** `createDefaultConfig()` →
  overlay targets (defaulting to `['agents']` if somehow empty), agents,
  skills, conflict → `JSON.stringify(…, null, 2)` to the project root.
  The success message prints the path repo-relative (`./agentic-toolbox.json`).
- **Cancel is graceful.** `ExitPromptError` (Ctrl-C) ⇒ "Init cancelled",
  exit **0** — abandoning setup is not a failure.

### Tests

Three suites: `init.test.ts` (flag-driven assembly + overwrite guard),
`init.extra.test.ts` (edge branches), `init.e2e.test.ts` (real file
creation in temp dirs). Prompt helpers are covered indirectly (prompts need a
TTY); the _assembly logic_ around them is what's pinned.

## How it fits together

Registered as `init` in [args/subcommands](../../args/subcommands/index.md).
Unlike sibling commands it _bypasses_ `loadConfig` (there may be nothing to
load) and uses `createDefaultConfig` + direct `fs.writeFileSync`. It is the
sole consumer of the `@agents`/`@skills` option barrels — a self-hosting touch:
the toolkit inventories _itself_ to offer choices. Downstream, everything
else (`sync`, `validate`, …) reads what `init` wrote via
[loader](../../../core/config/loader/index.md).

## Key ideas & gotchas

- **`--targets` is the interactivity switch.** Passing it (even alone)
  suppresses _all_ prompts; omitting it prompts for targets at minimum.
  Scripting `init`? Always pass `--targets` (and `--agents`/`--skills`/
  `--conflict` as desired) or it will block on a TTY.
- **Defaults come from one place.** `createDefaultConfig` in core/config —
  `init` only overlays user choices. Change defaults there, not here.
- **Cancel ≠ error (exit 0).** Automation checking exit codes shouldn't treat
  a Ctrl-C'd init as a script failure; the _absence_ of the file is the signal.
