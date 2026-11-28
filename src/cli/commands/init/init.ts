// Init command implementation
import { CliArgs, CommandResult, Target, ConflictMode } from '@/types/index.js';
import { createDefaultConfig } from '@/core/config/schema/schema.js';
import { logger } from '@/utils/logging/index.js';
import { getPackageVersion } from '@/utils/fs/paths.js';
import * as fs from 'fs';
import * as path from 'path';
import { getParentProjectRoot, DEFAULT_CONFIG_NAME } from '@/utils/fs/paths.js';
import { TARGET_OPTIONS } from '@/types/index.js';
import { AGENT_OPTIONS } from '@agents';
import { SKILL_OPTIONS } from '@skills';

type Option = { name: string; value: string; description: string };

async function promptForTargets(): Promise<Target[]> {
  const { checkbox } = await import('@inquirer/prompts');
  const answers = await checkbox({
    message: 'Select target platforms to sync to:',
    choices: TARGET_OPTIONS,
    required: true,
    validate: (choices: readonly { value: string; checked: boolean }[]) => {
      const selected = choices.filter(c => c.checked).map(c => c.value);
      return selected.length > 0 || 'Select at least one target';
    },
  });
  return answers as Target[];
}

// Optional multi-select (empty selection = sync none). Returns the chosen values.
async function promptOptional(label: string, options: Option[]): Promise<string[]> {
  if (options.length === 0) return [];
  const { checkbox } = await import('@inquirer/prompts');
  const answers = await checkbox({
    message: label,
    choices: options,
    required: false,
  });
  return answers as string[];
}

// Single-select (radio) for the conflict mode.
async function promptConflict(): Promise<ConflictMode> {
  const { select } = await import('@inquirer/prompts');
  return (await select({
    message: 'When a file already exists, what should sync do?',
    choices: [
      { name: 'Overwrite', value: 'overwrite' },
      { name: 'Warn & skip', value: 'warn' },
      { name: 'Backup & overwrite', value: 'backup' },
    ],
    default: 'warn',
  })) as ConflictMode;
}

export async function initCommand(args: CliArgs): Promise<CommandResult> {
  if (args.verbose) {
    logger.setLevel('debug');
  }

  if (args.noColor) {
    logger.setColor(false);
  }

  try {
    logger.info(`Agentic Toolbox v${getPackageVersion()} - Initializing config`);

    const configPath = path.join(getParentProjectRoot(), DEFAULT_CONFIG_NAME);

    if (fs.existsSync(configPath) && !args.force) {
      logger.error(`Config file already exists at ${configPath}`);
      logger.info('Use --force to overwrite');
      return { success: false, exitCode: 1 };
    }

    // Interactivity is driven by the required field (targets): if --targets is
    // provided, everything required is known → non-interactive (optional fields
  // use flags or defaults). Otherwise prompt for the missing required info.
    const needTargets = !args.targets;

    let targets: Target[] = [];
    if (args.targets) {
      targets = args.targets as Target[];
    } else {
      targets = await promptForTargets();
    }

    // Optional fields: flags when provided; else prompt (interactive) or default.
    const agents = args.agents ?? (needTargets ? await promptOptional('Select agents to sync (optional):', AGENT_OPTIONS) : []);
    const skills = args.skills ?? (needTargets ? await promptOptional('Select skills to sync (optional):', SKILL_OPTIONS) : []);
    const conflict = (args.conflict as ConflictMode) ?? (needTargets ? await promptConflict() : 'warn');

    const config = createDefaultConfig();
    config.targets = targets.length > 0 ? targets : ['agents'];
    config.agents = agents;
    config.skills = skills;
    config.sync = { ...config.sync, conflict };
    const configContent = JSON.stringify(config, null, 2);

    fs.writeFileSync(configPath, configContent, 'utf8');

    const relativePath = path.relative(process.cwd(), configPath);
    const displayPath = relativePath.startsWith('.') ? relativePath : `./${relativePath}`;

    logger.success(`Created ${DEFAULT_CONFIG_NAME}`);
    logger.info(`Config written to: ${displayPath}`);
    logger.info('Edit this file to customize sync options and paths.');

    return { success: true, exitCode: 0 };
  } catch (error) {
    // Handle user canceling the prompt
    if (error instanceof Error && error.name === 'ExitPromptError') {
      logger.info('Init cancelled');
      return { success: false, exitCode: 0 };
    }
    logger.error(`Init failed: ${error instanceof Error ? error.message : String(error)}`);
    return { success: false, exitCode: 1, error: error as Error };
  }
}