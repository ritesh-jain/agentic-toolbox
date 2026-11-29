# Module: `src/cli`

Command-line interface: argument parsing, subcommand dispatch, command handlers, and
help rendering. The top layer — imports from `@/core`, `@/utils`, `@/types`; nothing
imports from it except the binary entry (`src/index.ts`).

## Purpose

Parse `process.argv`, route to a command, execute it against the core layers, and
return a `CommandResult` (`{ success, exitCode, message?, error? }`) that the entry
point turns into a process exit code.

## Key files & exports

### Entry / dispatch

- `run-cli.ts` — `runCli(argv)`: handles `--version`/`-V` early (prints version via
  `logger.raw`); parses args; handles `--help`; with **no command** logs an error +
  available commands + help and returns `exitCode 1` (does not default to sync); an
  unknown command also errors + shows help; otherwise dispatches to the matching
  subcommand handler. Wraps thrown errors into a failed `CommandResult`.
- `index.ts` — barrel (args, commands, help) + `runCli`.

### `args/` — parsing

- `flags.ts` — global `FlagDefinition[]`: `config/-c`, `dryRun/-d`, `verbose/-v`,
  `help/-h`, `version/-V`, `targets/-t` (string[]), `conflict` (string), `quiet/-q`.
- `strategies.ts` — Strategy pattern per flag type: `booleanStrategy`,
  `stringStrategy`, `stringArrayStrategy` (comma-split, appends to existing),
  `FLAG_STRATEGIES` map, `getFlagStrategy`. Missing values throw `CliError`.
- `subcommands.ts` — `SubcommandDefinition[]` for `sync`, `validate`, `diff`,
  `init`, `doctor`, each with its own flags and handler (`doctor` has alias `check`).
- `parser.ts` — `parseArgs(argv)`: finds the command (first non-flag), merges global
  - subcommand flags, parses flags before and after the command (kebab→camel,
    maps `config`→`configPath`), merges results. `getFlagDefinition` /
    `getSubcommandDefinition` helpers. Unknown flags throw `CliError` via `MESSAGES`.
- `index.ts` — barrel.

### `commands/` — handlers

- `sync.ts` — `syncCommand`: configures logger (`quiet`→error, `verbose`→debug),
  loads config, folds `--conflict` into `config.sync.conflict`, validates `--targets`,
  calls `syncToTargets`, reports per-target results.
- `init.ts` — `initCommand`: writes a default `agentic-toolbox.json` (refuses to
  overwrite without `--force`). Prompts only for missing _required_ info (targets):
  if `--targets` is given it is fully non-interactive (agents/skills from
  `--agents`/`--skills` or `[]`, conflict from `--conflict` or `warn`); otherwise it
  prompts for targets/agents/skills (`checkbox`) + conflict (`select`) via
  `@inquirer/prompts`. Handles prompt cancel.
- `validate.ts` — `validateCommand`: loads/validates config, counts toolkit & project
  agents/skills, prints resolved targets; on failure expands structured
  `context.errors`.
- `diff.ts` — `diffCommand`: for each target, transforms source agents in-memory and
  compares to on-disk content, marking `+ new` / `M modified` / `= unchanged`; skills
  compared by directory presence; `printDiff` does a simple line diff (verbose only).
- `doctor.ts` — `doctorCommand`: read-only report of what's in each target dir vs the
  set of tool-managed names; flags foreign entries as "at risk on next sync wipe".
- `index.ts` — barrel.

### `help/`

- `templates.ts` — `generateGlobalHelp` (usage, global flags, commands, examples,
  config sample, targets, auto-discovery) and `generateCommandHelp(name)` (command
  flags + relevant global flags).
- `print-help.ts` — `printHelp(commandName?)` writes the rendered help via
  `logger.raw`.
- `index.ts` — barrel.

## Notable behaviors

- **No command is an error**: `agentic-toolbox` with no args logs "No command
  provided", lists commands, prints help, and exits `1` (it does not implicitly sync).
- `--version`/`-V` short-circuits before any parsing.
- Unknown command → error + help + exit `1`.
- Flag parsing supports both `--flag value` and `-f value`, `--flag=value` is not
  specially handled (value is the next argv token), and `string[]` flags are
  comma-separated and accumulate.
- Handlers own logger configuration and always return a `CommandResult` instead of
  calling `process.exit` (the entry point does that).

## Connections

- Imports `@/core/config` (`loadConfig`, `validateConfig`, `createDefaultConfig`),
  `@/core/sync` (`syncToTargets`, `getTargetConfig`), `@/core/transform`
  (`transformAgentContent`), `@/utils` (logger, path helpers, `sanitizeConfigPath`,
  `CliError`, `MESSAGES`), and `@/types`.
- Entry point `src/index.ts` calls `runCli` and exits with `result.exitCode`.
- This is the only layer that wires everything together; `core` and `utils` never
  import from `cli`.
