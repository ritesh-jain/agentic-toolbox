import { SyncArgs, CommandResult, SyncConfig } from '@types';
import { validateTargets } from '@targets';
import { loadConfig } from '@config';
import { syncToTargets } from '@sync';
import { logger, getPackageVersion } from '@utils';

export async function syncCommand(args: SyncArgs): Promise<CommandResult> {
  // Configure logger
  if (args.quiet) {
    logger.setLevel('error');
  } else if (args.verbose) {
    logger.setLevel('debug');
  }

  try {
    logger.info(`Agentic Toolbox v${getPackageVersion()} - Syncing agents and skills`);

    const config = loadConfig(args.configPath);

    // Route --conflict into config.sync.conflict.
    if (args.conflict) {
      config.sync = { ...config.sync, conflict: args.conflict as SyncConfig['conflict'] };
    }

    const targets = args.targets ? validateTargets(args.targets) : undefined;

    const results = await syncToTargets({
      config,
      dryRun: args.dryRun,
      verbose: args.verbose,
      targets,
    });

    let allSuccess = true;
    for (const result of results) {
      if (result.success) {
        logger.success(`  ${result.message}`);
        if (args.verbose && result.filesSynced) {
          for (const file of result.filesSynced) {
            logger.debug(`    ${file}`);
          }
        }
      } else {
        logger.error(`  ${result.message}`);
        if (result.error) {
          logger.error(`    ${result.error.message}`);
        }
        allSuccess = false;
      }
    }

    if (args.dryRun) {
      logger.info('\nDry run complete - no changes made');
    } else if (allSuccess) {
      logger.info('\nSync complete');
    }

    return { success: allSuccess, exitCode: allSuccess ? 0 : 1 };
  } catch (error) {
    logger.error(`Sync failed: ${error instanceof Error ? error.message : String(error)}`);
    return { success: false, exitCode: 1, error: error as Error };
  }
}
