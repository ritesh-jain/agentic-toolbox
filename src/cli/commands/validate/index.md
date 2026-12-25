# src/cli/commands/validate — The `validate` command handler (read-only check)

## What this is

`validate` answers _"is my setup sane?"_ without changing anything: it loads
the config (full schema validation), then reports inventory counts — how many
toolkit/project agents and skills exist — and the resolved target list. It is
the command to run after editing `agentic-toolbox.json` by hand, or in CI as a
cheap config gate. Read-only by construction: no writes, no backups, no
cleanup — pure inspection on top of the same `loadConfig` every command uses.

## Contents

### `validate.ts` — `validateCommand(args: ValidateArgs)`

1. **Config check (the real validation).** `loadConfig(args.configPath)` runs
   the full sanitize→parse→schema pipeline. Success logs `Config file: valid`.
   On failure the catch block unpacks `err.context.errors` (the schema's
   collected `ValidationErrorDetail`s) and prints each `field: message (got:
value)` — so one run surfaces _every_ config problem, matching the loader's
   collective-reporting design.
2. **Inventory counts.** Lists toolkit agents (`.md` files) and skills
   (directories), plus project agents/skills under the configured paths —
   each as a count line, with per-item debug detail under `--verbose`.
   Missing directories are skipped silently (counts only what exists).
3. **Targets.** Prints `config.resolvedTargets` — the effective destinations
   after discovery/defaulting — so the user sees where a sync _would_ go.

Exit 0 only if the config loaded cleanly; any loader error ⇒ exit 1 with the
field-by-field breakdown. Note the asymmetry: inventory surprises (zero
agents) are _reported_, not failed — `validate` judges config correctness,
not project completeness.

### Tests

`validate.test.ts` covers the happy path (valid config + counts + targets)
and the failure path (invalid config → field errors printed, exit 1). It
pins the read-only promise: no target directories are created or modified.

## How it fits together

Registered as `validate` in [args/subcommands](../../args/subcommands/index.md).
It composes `loadConfig` ([core/config](../../../core/config/loader/index.md))
with direct `fs` listings (`utils/fs` paths for toolkit/project dirs) and
renders via the shared `logger`. It shares the handler skeleton (banner →
work → `CommandResult`) with `sync`/`diff`/`doctor` but, uniquely, its
_output product_ is the diagnostics themselves. See
[commands/index.md](../index.md) for the common pattern.

## Key ideas & gotchas

- **Config errors are the failure; counts are information.** A project with
  zero agents validates _successfully_ (exit 0) — `validate` won't save you
  from an empty selection. Pair it with `doctor` for drift, not completeness.
- **Same loader, same truth.** Because `validate` and `sync` share
  `loadConfig`, a config that passes here will load there — no
  validate-passes/sync-fails skew on schema grounds.
- **Field errors come from `err.context.errors`, not the message.** The
  handler reaches into the structured error context (attached by the loader)
  to enumerate problems — if the loader's error shape changes, this printing
  breaks first (and its test catches it).
