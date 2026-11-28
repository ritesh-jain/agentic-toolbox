// CLI types - strictly typed and separated by execution context

/**
 * Shared options strictly applicable to every executing command handler.
 */
export interface BaseCommandArgs {
  configPath?: string;
  verbose?: boolean;
  quiet?: boolean;
  noColor?: boolean;
  json?: boolean;
}

/** Arguments for 'agentic-toolbox sync' */
export interface SyncArgs extends BaseCommandArgs {
  dryRun?: boolean;
  targets?: string[];
  conflict?: string;
}

/** Arguments for 'agentic-toolbox init' */
export interface InitArgs extends BaseCommandArgs {
  force?: boolean;
  targets?: string[];
  agents?: string[];
  skills?: string[];
  conflict?: string;
}

/** Arguments for 'agentic-toolbox validate' */
export interface ValidateArgs extends BaseCommandArgs {}

/** Arguments for 'agentic-toolbox diff' */
export interface DiffArgs extends BaseCommandArgs {
  targets?: string[];
}

/**
 * Top-level CLI arguments produced by the parser.
 * Contains only explicitly defined and supported flags. No index signature.
 */
export interface CliArgs extends BaseCommandArgs {
  command?: string;
  help?: boolean;
  version?: boolean;
  dryRun?: boolean;
  force?: boolean;
  targets?: string[];
  agents?: string[];
  skills?: string[];
  conflict?: string;
}

export interface FlagDefinition {
  name: string;
  alias?: string;
  description: string;
  type: 'boolean' | 'string' | 'string[]';
  default?: unknown;
}

export interface FlagParseResult {
  value: unknown;
  nextIndex: number;
}

export interface FlagStrategy {
  parse(
    flagDef: FlagDefinition,
    rawFlag: string,
    argv: string[],
    currentIndex: number,
    currentValue?: unknown
  ): FlagParseResult;
}

export interface SubcommandDefinition {
  name: string;
  /** Optional alternate command token (e.g. `check` for `doctor`). */
  alias?: string;
  description: string;
  flags: FlagDefinition[];
  handler: (args: CliArgs) => Promise<CommandResult>;
}

export interface CommandResult {
  success: boolean;
  exitCode: number;
  message?: string;
  error?: Error;
}