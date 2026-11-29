// Doctor command — read-only pre-flight report of target directories vs tool-managed files
import { CliArgs, CommandResult, validateTargets, FILE_EXTENSION, Target } from '@/types/index.js';
import { loadConfig } from '@/core/config/index.js';
import { getTargetConfig } from '@/core/sync/targets/index.js';
import { loadManifest } from '@/core/sync/manifest/manifest.js';
import { logger } from '@/utils/logging/index.js';
import { getPackageVersion, getParentProjectRoot, getToolkitDir } from '@/utils/fs/paths.js';
import { sanitizePath } from '@/utils/fs/sanitization.js';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Read-only diagnostic that compares what a target directory currently contains
 * against the set of files the tool WOULD manage on the next sync. No writes,
 * no deletes. Foreign entries are flagged as at risk of being wiped.
 */
export async function doctorCommand(args: CliArgs): Promise<CommandResult> {
  if (args.verbose) {
    logger.setLevel('debug');
  }

  try {
    logger.info(`Agentic Toolbox v${getPackageVersion()} - Doctor (read-only)`);

    const config = loadConfig(args.configPath);
    const targets: Target[] = args.targets ? validateTargets(args.targets) : config.resolvedTargets;

    const projectRoot = getParentProjectRoot();
    const toolkitDir = getToolkitDir();

    // Compute the names the tool would manage (toolkit + project overrides).
    const managedAgents = collectManagedAgents(toolkitDir, projectRoot, config.paths?.agents);
    const managedSkills = collectManagedSkills(toolkitDir, projectRoot, config.paths?.skills);
    const manifestDir = sanitizePath(config.paths?.manifest || '.agentic-toolbox', projectRoot);

    for (const targetName of targets) {
      const targetConfig = getTargetConfig(targetName);
      const targetDir = path.join(projectRoot, targetConfig.directory);

      logger.info(`\n--- Doctor for ${targetConfig.directory} ---`);

      // Report the last-sync manifest (written by `sync`), if any.
      const manifest = loadManifest(manifestDir, targetName);
      if (manifest) {
        const count = Object.keys(manifest.files).length;
        logger.info(`last sync: ${count} file(s) recorded in ${path.join(manifestDir, `${targetName}.json`)}`);
      } else {
        logger.info('last sync: no manifest recorded yet');
      }

      if (!fs.existsSync(targetDir)) {
        logger.info(`${targetConfig.directory}: not present (nothing to back up)`);
        continue;
      }

      reportManagedDir('agents', path.join(targetDir, 'agents'), managedAgents, targetConfig.directory);
      reportManagedDir('skills', path.join(targetDir, 'skills'), managedSkills, targetConfig.directory);
    }

    logger.success('\nDoctor complete - no changes made');
    return { success: true, exitCode: 0 };
  } catch (error) {
    logger.error(`Doctor failed: ${error instanceof Error ? error.message : String(error)}`);
    return { success: false, exitCode: 1, error: error as Error };
  }
}

/**
 * Compare the on-disk entries of a managed sub-directory (agents or skills)
 * against the set of names the tool manages. Reports counts and warns on
 * foreign entries that would be at risk on the next sync wipe.
 */
function reportManagedDir(
  label: string,
  managedDir: string,
  managedNames: Set<string>,
  targetDirLabel: string
): void {
  if (!fs.existsSync(managedDir)) {
    logger.info(`${targetDirLabel}/${label}: not present`);
    return;
  }

  const entries = fs.readdirSync(managedDir).filter((entry) => {
    if (label === 'agents') {
      return entry.endsWith(FILE_EXTENSION);
    }
    return fs.statSync(path.join(managedDir, entry)).isDirectory();
  });

  const managedPresent = entries.filter((entry) => managedNames.has(entry));
  const foreign = entries.filter((entry) => !managedNames.has(entry));

  logger.info(
    `${targetDirLabel}/${label}: ${managedPresent.length} managed file(s)/dir(s) present, ${entries.length} total`
  );

  for (const entry of managedPresent) {
    logger.debug(`  = ${label}/${entry}`);
  }

  for (const entry of foreign) {
    logger.warn(`  ! ${targetDirLabel}/${label}/${entry} (not managed by toolkit+project — at risk on next sync wipe)`);
  }
}

/** Names (filenames) of `.md` agents the tool would manage. */
function collectManagedAgents(
  toolkitDir: string,
  projectRoot: string,
  projectAgentsPath?: string
): Set<string> {
  const names = new Set<string>();
  const dirs = [path.join(toolkitDir, 'agents'), path.join(projectRoot, projectAgentsPath || 'agents')];
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) {
      continue;
    }
    for (const file of fs.readdirSync(dir)) {
      if (file.endsWith(FILE_EXTENSION)) {
        names.add(file);
      }
    }
  }
  return names;
}

/** Names (directory names) of skills the tool would manage. */
function collectManagedSkills(
  toolkitDir: string,
  projectRoot: string,
  projectSkillsPath?: string
): Set<string> {
  const names = new Set<string>();
  const dirs = [path.join(toolkitDir, 'skills'), path.join(projectRoot, projectSkillsPath || 'skills')];
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) {
      continue;
    }
    for (const entry of fs.readdirSync(dir)) {
      if (fs.statSync(path.join(dir, entry)).isDirectory()) {
        names.add(entry);
      }
    }
  }
  return names;
}