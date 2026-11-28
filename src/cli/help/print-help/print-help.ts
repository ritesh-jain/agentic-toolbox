// Print help function
import { generateGlobalHelp, generateCommandHelp } from '../templates/templates.js';
import { subcommands } from '../../args/subcommands/subcommands.js';
import { logger } from '@/utils/logging/index.js';

export function printHelp(commandName?: string): void {
  if (commandName && subcommands.some(c => c.name === commandName)) {
    logger.raw(generateCommandHelp(commandName));
  } else {
    logger.raw(generateGlobalHelp());
  }
}