// Print help function
import { generateGlobalHelp, generateCommandHelp } from '@cli/help/templates';
import { subcommands } from '@cli/args/subcommands';
import { logger } from '@utils';

export function printHelp(commandName?: string): void {
  if (commandName && subcommands.some((c) => c.name === commandName)) {
    logger.raw(generateCommandHelp(commandName));
  } else {
    logger.raw(generateGlobalHelp());
  }
}
