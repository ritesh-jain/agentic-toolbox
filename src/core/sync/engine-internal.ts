// Internal sync implementation
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { SyncOptions, SyncResult, TargetConfig, LoadedConfig, FILE_EXTENSION } from '@/types/index.js';
import { getParentProjectRoot, getToolkitDir } from '@/utils/fs/paths.js';
import { sanitizePath } from '@/utils/fs/sanitization.js';
import { transformAgentContent } from '@/core/transform/index.js';
import { log, logger } from '@/utils/logging/index.js';
import { SyncError, SyncErrorCode } from '@/utils/errors/classes.js';

export async function syncToTargetImpl(
  targetName: TargetConfig['name'],
  targetConfig: TargetConfig,
  options: SyncOptions
): Promise<SyncResult> {
  const parentProjectRoot = getParentProjectRoot();
  const toolkitDir = getToolkitDir();
  const targetDir = sanitizePath(targetConfig.directory, parentProjectRoot);

  log(`  Syncing to ${targetConfig.directory}...`, options.verbose);

  try {
    if (!options.dryRun) {
      if (options.config.sync?.backup && fs.existsSync(targetDir)) {
        const backupDir = `${targetDir}.bak-${formatTimestamp(new Date())}`;
        fs.cpSync(targetDir, backupDir, { recursive: true });
        log(`[OK]   Backup created at ${backupDir}`, true);
      }
      await cleanupTargetDirectory(targetDir);
      await createTargetDirectories(targetDir);
    }

    const toolkitAgentsDir = path.join(toolkitDir, 'agents');
    const toolkitSkillsDir = path.join(toolkitDir, 'skills');
    const projectAgentsDir = sanitizePath(options.config.paths?.agents || 'agents', parentProjectRoot);
    const projectSkillsDir = sanitizePath(options.config.paths?.skills || 'skills', parentProjectRoot);

    const filesSynced: string[] = [];

    // Dry run: preview what would be synced without writing or deleting anything
    if (options.dryRun) {
      logger.info(`Dry run: would sync to ${targetConfig.directory}`);
      if (fs.existsSync(toolkitAgentsDir)) {
        const agentFiles = fs.readdirSync(toolkitAgentsDir).filter(f => f.endsWith(FILE_EXTENSION));
        for (const file of agentFiles) {
          filesSynced.push(`agents/${file}`);
        }
      }
      if (fs.existsSync(projectAgentsDir)) {
        const agentFiles = fs.readdirSync(projectAgentsDir).filter(f => f.endsWith(FILE_EXTENSION));
        for (const file of agentFiles) {
          filesSynced.push(`agents/${file}`);
        }
      }
      if (fs.existsSync(toolkitSkillsDir)) {
        const skillDirs = fs.readdirSync(toolkitSkillsDir).filter(f => fs.statSync(path.join(toolkitSkillsDir, f)).isDirectory());
        for (const skillDir of skillDirs) {
          filesSynced.push(`skills/${skillDir}/`);
        }
      }
      if (fs.existsSync(projectSkillsDir)) {
        const skillDirs = fs.readdirSync(projectSkillsDir).filter(f => fs.statSync(path.join(projectSkillsDir, f)).isDirectory());
        for (const skillDir of skillDirs) {
          filesSynced.push(`skills/${skillDir}/`);
        }
      }
      for (const entry of filesSynced) {
        logger.info(`  ${entry}`);
      }
      return {
        success: true,
        message: `Dry run complete for ${targetConfig.directory}`,
        target: targetName,
        filesSynced,
      };
    }

    // Sync agents with transformation
    if (!options.dryRun) {
      const toolkitAgentNames = new Set<string>();
      // First sync toolkit agents
      if (fs.existsSync(toolkitAgentsDir)) {
        const agentFiles = fs.readdirSync(toolkitAgentsDir).filter(f => f.endsWith(FILE_EXTENSION));
        for (const file of agentFiles) {
          const srcPath = path.join(toolkitAgentsDir, file);
          const destPath = path.join(targetDir, 'agents', file);
          const content = fs.readFileSync(srcPath, 'utf8');
          const transformed = targetConfig.transformAgents
            ? transformAgentContent(content, targetName, undefined, options.config.transform?.preserveComments ?? false)
            : content;
          fs.writeFileSync(destPath, transformed);
          toolkitAgentNames.add(file);
          const agentName = file.replace(/\.md$/, '');
          filesSynced.push(`agents/${file}`);
          log(`[OK]   '${agentName}' Agent Synced to ${targetConfig.directory}`, true);
        }
      } else {
        log(`    Toolkit agents directory not found: ${toolkitAgentsDir}`, options.verbose);
      }

      // Then merge project agents (overwrites toolkit agents with same name)
      if (fs.existsSync(projectAgentsDir)) {
        const agentFiles = fs.readdirSync(projectAgentsDir).filter(f => f.endsWith(FILE_EXTENSION));
        for (const file of agentFiles) {
          if (toolkitAgentNames.has(file)) {
            logger.warn(`Conflict: project agent '${file}' overrides toolkit template`);
          }
          const srcPath = path.join(projectAgentsDir, file);
          const destPath = path.join(targetDir, 'agents', file);
          const content = fs.readFileSync(srcPath, 'utf8');
          const transformed = targetConfig.transformAgents
            ? transformAgentContent(content, targetName, undefined, options.config.transform?.preserveComments ?? false)
            : content;
          fs.writeFileSync(destPath, transformed);
          const agentName = file.replace(/\.md$/, '');
          filesSynced.push(`agents/${file}`);
          log(`[OK]   '${agentName}' Agent Synced to ${targetConfig.directory}`, true);
        }
      } else {
        log(`    Project agents directory not found: ${projectAgentsDir}`, options.verbose);
      }
    }

    // Sync skills (no transformation needed)
    if (!options.dryRun) {
      const toolkitSkillNames = new Set<string>();
      // First sync toolkit skills
      if (fs.existsSync(toolkitSkillsDir)) {
        const skillDirs = fs.readdirSync(toolkitSkillsDir).filter(f => fs.statSync(path.join(toolkitSkillsDir, f)).isDirectory());
        for (const skillDir of skillDirs) {
          await copyDirectoryRecursive(
            path.join(toolkitSkillsDir, skillDir),
            path.join(targetDir, 'skills', skillDir)
          );
          toolkitSkillNames.add(skillDir);
          filesSynced.push(`skills/${skillDir}/`);
          log(`[OK]   '${skillDir}' Skill Synced to ${targetConfig.directory}`, true);
        }
      } else {
        log(`    Toolkit skills directory not found: ${toolkitSkillsDir}`, options.verbose);
      }

      // Then merge project skills (overwrites toolkit skills)
      if (fs.existsSync(projectSkillsDir)) {
        const skillDirs = fs.readdirSync(projectSkillsDir).filter(f => fs.statSync(path.join(projectSkillsDir, f)).isDirectory());
        for (const skillDir of skillDirs) {
          if (toolkitSkillNames.has(skillDir)) {
            logger.warn(`Conflict: project skill '${skillDir}' overrides toolkit template`);
          }
          await copyDirectoryRecursive(
            path.join(projectSkillsDir, skillDir),
            path.join(targetDir, 'skills', skillDir)
          );
          filesSynced.push(`skills/${skillDir}/`);
          log(`[OK]   '${skillDir}' Skill Synced to ${targetConfig.directory}`, true);
        }
      } else {
        log(`    Project skills directory not found: ${projectSkillsDir}`, options.verbose);
      }
    }

    return {
      success: true,
      message: `Synced to ${targetConfig.directory}`,
      target: targetName,
      filesSynced,
    };
  } catch (error) {
    return {
      success: false,
      target: targetName,
      message: `Failed to sync to ${targetConfig.directory}`,
      error: error as Error,
    };
  }
}

async function cleanupTargetDirectory(targetDir: string): Promise<void> {
  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
}

async function createTargetDirectories(targetDir: string): Promise<void> {
  fs.mkdirSync(path.join(targetDir, 'agents'), { recursive: true });
  fs.mkdirSync(path.join(targetDir, 'skills'), { recursive: true });
}

async function copyDirectoryRecursive(src: string, dest: string): Promise<void> {
  fs.cpSync(src, dest, { recursive: true });
}

function formatTimestamp(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  );
}