// Main CLI entry point
import { parseArgs } from './args/index.js';
import { printHelp } from './help/print-help/print-help.js';
import { subcommands } from './args/subcommands/subcommands.js';
import { getPackageVersion } from '@/utils/fs/index.js';
import { logger, generateRunId } from '@/utils/logging/index.js';
import { CommandResult } from '@/types/index.js';

export async function runCli(argv: string[]): Promise<CommandResult> {
  // Assign a random run/correlation id for this invocation (surfaced in JSON output).
  logger.setRunId?.(generateRunId());

  // Handle version flag early
  if (argv.includes('--version') || argv.includes('-V')) {
    logger.raw(getPackageVersion());
    return { success: true, exitCode: 0 };
  }

  try {
    const args = parseArgs(argv);

    // Enable JSON (JSONL) output when --json is set.
    if (args.json) {
      logger.setJson?.(true);
    }

    // Handle help
    if (args.help) {
      if (args.command && subcommands.some(c => c.name === args.command)) {
        printHelp(args.command);
      } else {
        printHelp();
      }
      return { success: true, exitCode: 0 };
    }

    // No command provided: show usage and exit non-zero (do not default to sync).
    if (!args.command) {
      logger.error('No command provided.');
      logger.info('Available commands:');
      for (const c of subcommands) {
        logger.info(`  ${c.name.padEnd(10)} ${c.description}`);
      }
      logger.info('');
      printHelp();
      return { success: false, exitCode: 1 };
    }

    // Unknown command: report and show usage.
    if (!subcommands.some(c => c.name === args.command)) {
      logger.error(`Unknown command: ${args.command}`);
      printHelp();
      return { success: false, exitCode: 1 };
    }

    // Route to command handler
    const cmd = subcommands.find(c => c.name === args.command)!;
    return cmd.handler(args);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error(`Error: ${message}`);
    return { success: false, exitCode: 1, error: error as Error };
  }
}
