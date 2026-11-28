// Internal sync implementation
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { SyncOptions, SyncResult, TargetConfig, LoadedConfig, FILE_EXTENSION } from '@/types/index.js';
import { getParentProjectRoot, getToolkitDir } from '@/utils/fs/paths.js';
import { sanitizePath } from '@/utils/fs/sanitization.js';
import { transformAgentContent } from '@/core/transform/index.js';
import { mergeAgents, mergeSkills } from '@/core/sync/merger.js';
import {
  loadManifest,
  saveManifest,
  createManifest,
  updateManifestForSync,
} from '@/core/sync/manifest.js';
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

  // Incremental mode skips the destructive wipe and only rewrites files whose
  // transformed content differs from what is already on disk. The flag can come
  // from the CLI (routed into config.sync.incremental) or the config file.
  const incremental = options.config.sync?.incremental === true;

  log(`  Syncing to ${targetConfig.directory}...`, options.verbose);

  try {
    if (!options.dryRun) {
      if (options.config.sync?.backup && fs.existsSync(targetDir)) {
        const backupDir = `${targetDir}.bak-${formatTimestamp(new Date())}`;
        fs.cpSync(targetDir, backupDir, { recursive: true });
        log(`[OK]   Backup created at ${backupDir}`, true);
      }
      if (!incremental) {
        await cleanupTargetDirectory(targetDir);
      }
      // mkdir with recursive:true is a no-op when the dirs already exist, so it
      // is safe to run in both incremental and full modes.
      await createTargetDirectories(targetDir);
    }

    const toolkitAgentsDir = path.join(toolkitDir, 'agents');
    const toolkitSkillsDir = path.join(toolkitDir, 'skills');
    const projectAgentsDir = sanitizePath(options.config.paths?.agents || 'agents', parentProjectRoot);
    const projectSkillsDir = sanitizePath(options.config.paths?.skills || 'skills', parentProjectRoot);

    const filesSynced: string[] = [];

    // Selection: which agents/skills to sync (empty/omitted = sync none).
    const selectedAgents = options.config.agents ?? [];
    const selectedSkills = options.config.skills ?? [];
    const agentWanted = (file: string): boolean => selectedAgents.includes(file.replace(/\.md$/, ''));
    const skillWanted = (dir: string): boolean => selectedSkills.includes(dir);

    // Incremental bookkeeping: load (or create) the manifest and collect the
    // real file paths (relative to targetDir) that were written so they can be
    // recorded after the sync. Only used when incremental is enabled.
    const manifest = incremental && !options.dryRun
      ? (loadManifest(targetDir) ?? createManifest())
      : null;
    const manifestFiles: string[] = [];

    // Dry run: preview what would be synced without writing or deleting anything
    if (options.dryRun) {
      logger.info(`Dry run: would sync to ${targetConfig.directory}`);
      if (fs.existsSync(toolkitAgentsDir)) {
        const agentFiles = fs.readdirSync(toolkitAgentsDir).filter(f => f.endsWith(FILE_EXTENSION));
        for (const file of agentFiles) {
          if (agentWanted(file)) filesSynced.push(`agents/${file}`);
        }
      }
      if (fs.existsSync(projectAgentsDir)) {
        const agentFiles = fs.readdirSync(projectAgentsDir).filter(f => f.endsWith(FILE_EXTENSION));
        for (const file of agentFiles) {
          if (agentWanted(file)) filesSynced.push(`agents/${file}`);
        }
      }
      if (fs.existsSync(toolkitSkillsDir)) {
        const skillDirs = fs.readdirSync(toolkitSkillsDir).filter(f => fs.statSync(path.join(toolkitSkillsDir, f)).isDirectory());
        for (const skillDir of skillDirs) {
          if (skillWanted(skillDir)) filesSynced.push(`skills/${skillDir}/`);
        }
      }
      if (fs.existsSync(projectSkillsDir)) {
        const skillDirs = fs.readdirSync(projectSkillsDir).filter(f => fs.statSync(path.join(projectSkillsDir, f)).isDirectory());
        for (const skillDir of skillDirs) {
          if (skillWanted(skillDir)) filesSynced.push(`skills/${skillDir}/`);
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

    // Sync agents
    if (!options.dryRun) {
      if (targetConfig.transformAgents) {
        // Transform targets (opencode/claude): agent content must be transformed,
        // so we cannot delegate to merger.ts (which does a plain copyFileSync and
        // would drop the transformation). Keep the inline transform + write loops.
        const toolkitAgentNames = new Set<string>();
        // First sync toolkit agents
        if (fs.existsSync(toolkitAgentsDir)) {
          const agentFiles = fs.readdirSync(toolkitAgentsDir).filter(f => f.endsWith(FILE_EXTENSION));
          for (const file of agentFiles) {
            if (!agentWanted(file)) continue;
            const srcPath = path.join(toolkitAgentsDir, file);
            const destPath = path.join(targetDir, 'agents', file);
            const content = fs.readFileSync(srcPath, 'utf8');
            const transformed = transformAgentContent(content, targetName, undefined, options.config.transform?.preserveComments ?? false);
            const agentName = file.replace(/\.md$/, '');
            if (incremental && fs.existsSync(destPath) && fs.readFileSync(destPath, 'utf8') === transformed) {
              log(`    '${agentName}' unchanged (skipped)`, options.verbose);
            } else {
              fs.writeFileSync(destPath, transformed);
            }
            toolkitAgentNames.add(file);
            filesSynced.push(`agents/${file}`);
            manifestFiles.push(`agents/${file}`);
            log(`[OK]   '${agentName}' Agent Synced to ${targetConfig.directory}`, true);
          }
        } else {
          log(`    Toolkit agents directory not found: ${toolkitAgentsDir}`, options.verbose);
        }

        // Then merge project agents (overwrites toolkit agents with same name)
        if (fs.existsSync(projectAgentsDir)) {
          const agentFiles = fs.readdirSync(projectAgentsDir).filter(f => f.endsWith(FILE_EXTENSION));
          for (const file of agentFiles) {
            if (!agentWanted(file)) continue;
            if (toolkitAgentNames.has(file)) {
              logger.warn(`Conflict: project agent '${file}' overrides toolkit template`);
            }
            const srcPath = path.join(projectAgentsDir, file);
            const destPath = path.join(targetDir, 'agents', file);
            const content = fs.readFileSync(srcPath, 'utf8');
            const transformed = transformAgentContent(content, targetName, undefined, options.config.transform?.preserveComments ?? false);
            const agentName = file.replace(/\.md$/, '');
            if (incremental && fs.existsSync(destPath) && fs.readFileSync(destPath, 'utf8') === transformed) {
              log(`    '${agentName}' unchanged (skipped)`, options.verbose);
            } else {
              fs.writeFileSync(destPath, transformed);
            }
            filesSynced.push(`agents/${file}`);
            manifestFiles.push(`agents/${file}`);
            log(`[OK]   '${agentName}' Agent Synced to ${targetConfig.directory}`, true);
          }
        } else {
          log(`    Project agents directory not found: ${projectAgentsDir}`, options.verbose);
        }
      } else {
        // Non-transform target ('agents'): copy only the SELECTED agents
        // (project overrides toolkit). Empty selection = none.
        const toolkitAgentFiles = fs.existsSync(toolkitAgentsDir)
          ? fs.readdirSync(toolkitAgentsDir).filter(f => f.endsWith(FILE_EXTENSION))
          : [];
        const projectAgentFiles = fs.existsSync(projectAgentsDir)
          ? fs.readdirSync(projectAgentsDir).filter(f => f.endsWith(FILE_EXTENSION))
          : [];

        if (!fs.existsSync(toolkitAgentsDir)) {
          log(`    Toolkit agents directory not found: ${toolkitAgentsDir}`, options.verbose);
        }
        for (const file of toolkitAgentFiles) {
          if (!agentWanted(file)) continue;
          fs.copyFileSync(path.join(toolkitAgentsDir, file), path.join(targetDir, 'agents', file));
          const agentName = file.replace(/\.md$/, '');
          filesSynced.push(`agents/${file}`);
          log(`[OK]   '${agentName}' Agent Synced to ${targetConfig.directory}`, true);
        }

        if (!fs.existsSync(projectAgentsDir)) {
          log(`    Project agents directory not found: ${projectAgentsDir}`, options.verbose);
        }
        const toolkitAgentSet = new Set(toolkitAgentFiles);
        for (const file of projectAgentFiles) {
          if (!agentWanted(file)) continue;
          if (toolkitAgentSet.has(file)) {
            logger.warn(`Conflict: project agent '${file}' overrides toolkit template`);
          }
          fs.copyFileSync(path.join(projectAgentsDir, file), path.join(targetDir, 'agents', file));
          const agentName = file.replace(/\.md$/, '');
          filesSynced.push(`agents/${file}`);
          log(`[OK]   '${agentName}' Agent Synced to ${targetConfig.directory}`, true);
        }
      }
    }

    // Sync skills (no transformation) — copy only the SELECTED skill dirs.
    if (!options.dryRun) {
      const toolkitSkillDirs = fs.existsSync(toolkitSkillsDir)
        ? fs.readdirSync(toolkitSkillsDir).filter(f => fs.statSync(path.join(toolkitSkillsDir, f)).isDirectory())
        : [];
      const projectSkillDirs = fs.existsSync(projectSkillsDir)
        ? fs.readdirSync(projectSkillsDir).filter(f => fs.statSync(path.join(projectSkillsDir, f)).isDirectory())
        : [];

      if (!fs.existsSync(toolkitSkillsDir)) {
        log(`    Toolkit skills directory not found: ${toolkitSkillsDir}`, options.verbose);
      }
      for (const skillDir of toolkitSkillDirs) {
        if (!skillWanted(skillDir)) continue;
        fs.cpSync(path.join(toolkitSkillsDir, skillDir), path.join(targetDir, 'skills', skillDir), { recursive: true });
        filesSynced.push(`skills/${skillDir}/`);
        log(`[OK]   '${skillDir}' Skill Synced to ${targetConfig.directory}`, true);
      }

      if (!fs.existsSync(projectSkillsDir)) {
        log(`    Project skills directory not found: ${projectSkillsDir}`, options.verbose);
      }
      const toolkitSkillSet = new Set(toolkitSkillDirs);
      for (const skillDir of projectSkillDirs) {
        if (!skillWanted(skillDir)) continue;
        if (toolkitSkillSet.has(skillDir)) {
          logger.warn(`Conflict: project skill '${skillDir}' overrides toolkit template`);
        }
        fs.cpSync(path.join(projectSkillsDir, skillDir), path.join(targetDir, 'skills', skillDir), { recursive: true });
        filesSynced.push(`skills/${skillDir}/`);
        log(`[OK]   '${skillDir}' Skill Synced to ${targetConfig.directory}`, true);
      }
    }

    // Persist the manifest for incremental runs so subsequent syncs can detect
    // unchanged files. Skipped (unchanged) files are still recorded because they
    // exist on disk and match the source.
    if (incremental && manifest) {
      const updated = updateManifestForSync(manifest, targetDir, targetName, manifestFiles);
      saveManifest(targetDir, updated);
      log(`    Manifest updated (${manifestFiles.length} file(s) tracked)`, options.verbose);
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

function formatTimestamp(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  );
}