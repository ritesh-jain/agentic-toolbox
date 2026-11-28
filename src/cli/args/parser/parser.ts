// Argument parsing implementation
import { CliArgs, FlagDefinition, SubcommandDefinition } from '@/types/index.js';
import { flags } from '../flags/flags.js';
import { subcommands } from '../subcommands/subcommands.js';
import { getFlagStrategy } from '../strategies/strategies.js';
import { CliError, CliErrorCode } from '@/utils/errors/classes.js';
import { MESSAGES } from '@/utils/errors/messages.js';

function kebabToCamel(str: string): string {
  return str.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
}

function findFlagDef(allFlags: FlagDefinition[], flagName: string): FlagDefinition | undefined {
  const camelFlagName = kebabToCamel(flagName);
  return allFlags.find(f => f.name === camelFlagName || f.alias === flagName);
}

function parseFlags(argv: string[], startIndex: number, allFlags: FlagDefinition[]): { args: CliArgs; nextIndex: number } {
  const args: Record<string, unknown> = {};
  let i = startIndex;

  while (i < argv.length) {
    const arg = argv[i];

    if (arg.startsWith('--')) {
      const flagName = arg.slice(2);
      const flagDef = findFlagDef(allFlags, flagName);

      if (!flagDef) {
        throw new CliError({ code: CliErrorCode.CLI_INVALID_ARGS, message: MESSAGES.unknownFlag(`--${flagName}`) });
      }

      const targetName = flagDef.name === 'config' ? 'configPath' : flagDef.name;
      const strategy = getFlagStrategy(flagDef.type);
      const result = strategy.parse(flagDef, `--${flagName}`, argv, i, args[targetName]);
      args[targetName] = result.value;
      i = result.nextIndex;
    } else if (arg.startsWith('-') && arg.length === 2) {
      // Short flag
      const shortFlag = arg[1];
      const flagDef = allFlags.find(f => f.alias === shortFlag);

      if (!flagDef) {
        throw new CliError({ code: CliErrorCode.CLI_INVALID_ARGS, message: MESSAGES.unknownFlag(`-${shortFlag}`) });
      }

      const targetName = flagDef.name === 'config' ? 'configPath' : flagDef.name;
      const strategy = getFlagStrategy(flagDef.type);
      const result = strategy.parse(flagDef, `-${shortFlag}`, argv, i, args[targetName]);
      args[targetName] = result.value;
      i = result.nextIndex;
    } else {
      // Positional argument
      if (!args.command) {
        args.command = arg;
      }
    }

    i++;
  }

  return { args: args as unknown as CliArgs, nextIndex: i };
}

export function parseArgs(argv: string[]): CliArgs {
  // Normalize alias tokens passed in flag form (e.g. `--check`) into positional
  // command tokens so they resolve to their canonical subcommand below.
  const normalizedArgv = argv.map(arg => {
    if (arg.startsWith('--')) {
      const name = arg.slice(2);
      if (subcommands.some(c => c.alias === name)) return name;
    }
    return arg;
  });

  // First pass: find the command (first positional arg that's not a flag)
  let command: string | undefined;
  let firstNonFlagIndex = -1;

  for (let i = 0; i < normalizedArgv.length; i++) {
    const arg = normalizedArgv[i];
    if (!arg.startsWith('-')) {
      command = arg;
      firstNonFlagIndex = i;
      break;
    }
  }

  // Get subcommand definition if command exists (match canonical name or alias)
  const subcommand = command ? subcommands.find(c => c.name === command || c.alias === command) : undefined;

  // Combine global flags with subcommand-specific flags
  const allFlags = subcommand ? [...flags, ...subcommand.flags] : flags;

  // Parse flags before the command
  const { args: beforeArgs } = parseFlags(normalizedArgv, 0, allFlags);

  // Parse flags after the command
  const startAfterCommand = firstNonFlagIndex + 1;
  const { args: afterArgs } = parseFlags(normalizedArgv, startAfterCommand, allFlags);

  // Merge results
  const mergedArgs: CliArgs = {
    ...beforeArgs,
    ...afterArgs,
    command: beforeArgs.command || afterArgs.command || command,
  };

  // Normalize an alias command token to the canonical name so downstream
  // lookups (which match on `name`) keep working.
  if (subcommand && mergedArgs.command === subcommand.alias) {
    mergedArgs.command = subcommand.name;
  }

  return mergedArgs;
}

export function getFlagDefinition(name: string): FlagDefinition | undefined {
  return flags.find(f => f.name === name || f.alias === name);
}

export function getSubcommandDefinition(name: string): SubcommandDefinition | undefined {
  return subcommands.find(c => c.name === name || c.alias === name);
}
