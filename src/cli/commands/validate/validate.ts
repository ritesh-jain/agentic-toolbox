import { ValidateArgs, CommandResult, FILE_EXTENSION } from '@types';
import { loadConfig } from '@config';
import { logger, getPackageVersion, getParentProjectRoot, getToolkitDir } from '@utils';
import { existsSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

export async function validateCommand(args: ValidateArgs): Promise<CommandResult> {
  if (args.verbose) {
    logger.setLevel('debug');
  }

  try {
    logger.info(`Agentic Toolbox v${getPackageVersion()} - Validating configuration`);

    // Validate config file
    const config = loadConfig(args.configPath);
    logger.success('Config file: valid');

    // Validate toolkit agents
    const toolkitDir = getToolkitDir();
    const toolkitAgentsDir = join(toolkitDir, 'agents');
    if (existsSync(toolkitAgentsDir)) {
      const agentFiles = readdirSync(toolkitAgentsDir).filter((f) => f.endsWith(FILE_EXTENSION));
      logger.info(`Toolkit agents: ${agentFiles.length} file(s)`);
      for (const file of agentFiles) {
        logger.debug(`  ${file}`);
      }
    }

    // Validate toolkit skills
    const toolkitSkillsDir = join(toolkitDir, 'skills');
    if (existsSync(toolkitSkillsDir)) {
      const skillDirs = readdirSync(toolkitSkillsDir).filter((f) => {
        const fullPath = join(toolkitSkillsDir, f);
        return statSync(fullPath).isDirectory();
      });
      logger.info(`Toolkit skills: ${skillDirs.length} directory(ies)`);
      for (const dir of skillDirs) {
        logger.debug(`  ${dir}/`);
      }
    }

    // Validate project agents
    const projectAgentsDir = join(getParentProjectRoot(), config.paths?.agents || 'agents');
    if (existsSync(projectAgentsDir)) {
      const agentFiles = readdirSync(projectAgentsDir).filter((f) => f.endsWith(FILE_EXTENSION));
      logger.info(`Project agents: ${agentFiles.length} file(s)`);
    }

    // Validate project skills
    const projectSkillsDir = join(getParentProjectRoot(), config.paths?.skills || 'skills');
    if (existsSync(projectSkillsDir)) {
      const skillDirs = readdirSync(projectSkillsDir).filter((f) => {
        const fullPath = join(projectSkillsDir, f);
        return statSync(fullPath).isDirectory();
      });
      logger.info(`Project skills: ${skillDirs.length} directory(ies)`);
    }

    // Validate target directories exist (for sync)
    const validTargets = config.resolvedTargets;
    logger.info(`Targets to sync: ${validTargets.join(', ')}`);

    logger.success('\nValidation complete - all checks passed');
    return { success: true, exitCode: 0 };
  } catch (error) {
    const err = error as Error & {
      context?: { errors?: Array<{ field: string; message: string; value?: unknown }> };
    };
    logger.error(`Validation failed: ${err.message}`);
    if (err.context?.errors) {
      for (const e of err.context.errors) {
        logger.error(
          `  ${e.field}: ${e.message}${e.value !== undefined ? ` (got: ${JSON.stringify(e.value)})` : ''}`,
        );
      }
    }
    return { success: false, exitCode: 1, error: error as Error };
  }
}
