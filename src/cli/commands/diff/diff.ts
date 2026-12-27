import { DiffArgs, CommandResult, validateTargets, FILE_EXTENSION } from '@types';
import { loadConfig } from '@config';
import { getTargetConfig } from '@targets';
import { transformAgentContent } from '@transform';
import { logger, getPackageVersion, getParentProjectRoot, getToolkitDir } from '@utils';
import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

export async function diffCommand(args: DiffArgs): Promise<CommandResult> {
  if (args.verbose) {
    logger.setLevel('debug');
  }

  try {
    logger.info(`Agentic Toolbox v${getPackageVersion()} - Diff preview`);

    const config = loadConfig(args.configPath);
    const targets = args.targets ? validateTargets(args.targets) : config.resolvedTargets;

    let hasChanges = false;

    for (const targetName of targets) {
      const targetConfig = getTargetConfig(targetName);
      const targetDir = join(getParentProjectRoot(), targetConfig.directory);
      const toolkitDir = getToolkitDir();

      logger.info(`\n--- Diff for ${targetConfig.directory} ---`);

      // Check agents
      const toolkitAgentsDir = join(toolkitDir, 'agents');
      const projectAgentsDir = join(getParentProjectRoot(), config.paths?.agents || 'agents');

      if (existsSync(toolkitAgentsDir)) {
        const agentFiles = readdirSync(toolkitAgentsDir).filter((f) => f.endsWith(FILE_EXTENSION));
        for (const file of agentFiles) {
          const toolkitPath = join(toolkitAgentsDir, file);
          const targetPath = join(targetDir, 'agents', file);

          const toolkitContent = readFileSync(toolkitPath, 'utf8');
          const transformedContent = targetConfig.transformAgents
            ? transformAgentContent(toolkitContent, targetName)
            : toolkitContent;

          if (existsSync(targetPath)) {
            const currentContent = readFileSync(targetPath, 'utf8');
            if (currentContent !== transformedContent) {
              hasChanges = true;
              logger.warn(`  M agents/${file} (modified)`);
              if (args.verbose) {
                printDiff(currentContent, transformedContent, file);
              }
            } else {
              logger.debug(`  = agents/${file} (unchanged)`);
            }
          } else {
            hasChanges = true;
            logger.success(`  + agents/${file} (new)`);
          }
        }
      }

      // Check project agents (override)
      if (existsSync(projectAgentsDir)) {
        const agentFiles = readdirSync(projectAgentsDir).filter((f) => f.endsWith(FILE_EXTENSION));
        for (const file of agentFiles) {
          const projectPath = join(projectAgentsDir, file);
          const targetPath = join(targetDir, 'agents', file);

          const projectContent = readFileSync(projectPath, 'utf8');
          const transformedContent = targetConfig.transformAgents
            ? transformAgentContent(projectContent, targetName)
            : projectContent;

          if (existsSync(targetPath)) {
            const currentContent = readFileSync(targetPath, 'utf8');
            if (currentContent !== transformedContent) {
              hasChanges = true;
              logger.warn(`  M agents/${file} (project override)`);
              if (args.verbose) {
                printDiff(currentContent, transformedContent, file);
              }
            }
          } else {
            hasChanges = true;
            logger.success(`  + agents/${file} (project override, new)`);
          }
        }
      }

      // Check skills
      const toolkitSkillsDir = join(toolkitDir, 'skills');
      const projectSkillsDir = join(getParentProjectRoot(), config.paths?.skills || 'skills');

      if (existsSync(toolkitSkillsDir)) {
        const skillDirs = readdirSync(toolkitSkillsDir).filter((f) =>
          statSync(join(toolkitSkillsDir, f)).isDirectory(),
        );
        for (const skillDir of skillDirs) {
          const targetSkillDir = join(targetDir, 'skills', skillDir);
          if (!existsSync(targetSkillDir)) {
            hasChanges = true;
            logger.success(`  + skills/${skillDir}/ (new)`);
          } else {
            logger.debug(`  = skills/${skillDir}/ (exists)`);
          }
        }
      }

      if (existsSync(projectSkillsDir)) {
        const skillDirs = readdirSync(projectSkillsDir).filter((f) =>
          statSync(join(projectSkillsDir, f)).isDirectory(),
        );
        for (const skillDir of skillDirs) {
          const targetSkillDir = join(targetDir, 'skills', skillDir);
          // For skills, we can't easily diff directories, just report
          if (!existsSync(targetSkillDir)) {
            hasChanges = true;
            logger.success(`  + skills/${skillDir}/ (project override, new)`);
          } else {
            logger.warn(`  M skills/${skillDir}/ (project override)`);
          }
        }
      }
    }

    if (!hasChanges) {
      logger.info('\nNo changes detected');
    }

    return { success: true, exitCode: 0 };
  } catch (error) {
    logger.error(`Diff failed: ${error instanceof Error ? error.message : String(error)}`);
    return { success: false, exitCode: 1, error: error as Error };
  }
}

function printDiff(oldContent: string, newContent: string, filename: string): void {
  const oldLines = oldContent.split('\n');
  const newLines = newContent.split('\n');

  logger.info(`\n  --- ${filename}`);
  logger.info(`  +++ ${filename}`);

  // Simple line-by-line diff
  const maxLines = Math.max(oldLines.length, newLines.length);
  for (let i = 0; i < maxLines; i++) {
    const oldLine = oldLines[i];
    const newLine = newLines[i];

    if (oldLine !== newLine) {
      if (oldLine !== undefined) {
        logger.error(`  -${oldLine}`);
      }
      if (newLine !== undefined) {
        logger.success(`  +${newLine}`);
      }
    }
  }
}
