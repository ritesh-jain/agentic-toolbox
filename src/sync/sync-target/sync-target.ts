// Per-target sync executor.
//
// Prepares the target directory (backup → cleanup → ensure dirs), then syncs the
// selected agents and skills:
//   - transform targets (opencode/claude): inline transform + atomic write
//   - non-transform target (agents) + all skills: delegated to the merger
// Finally records a per-target manifest of what was written.
//
// All filesystem access goes through `@/utils/fs/operations`; agent writes are
// atomic; the per-file conflict rule lives in `conflict.ts`.
import path from 'path';
import {
  SyncOptions,
  SyncResult,
  TargetConfig,
  FILE_EXTENSION,
  type ConflictMode,
  type Target,
} from '@types';
import {
  getParentProjectRoot,
  getToolkitDir,
  sanitizePath,
  exists,
  readDirectory,
  isDirectory,
  ensureDirectory,
  removeDirectory,
  copyPath,
  readFile,
  writeFileAtomic,
  log,
  logger,
} from '@utils';
import { createSelector, type Selector } from '@sync/selection';
import { getTarget } from '@targets';
import type { BaseTarget } from '@targets';
import { decideConflict } from '@sync/conflict';
import { mergeAgents, mergeSkills, type MergeContext, type MergeResult } from '@sync/merger';
import { loadManifest, saveManifest, createManifest, updateManifestForSync } from '@sync/manifest';

// Timestamped backups live under a single `backups/` container inside the
// target dir (e.g. `.opencode/backups/20261129-163444`) so they don't scatter
// as siblings at the target root.
const BACKUPS_DIRNAME = 'backups';

interface SyncContext {
  targetDir: string;
  targetName: Target;
  targetLabel: string;
  target: BaseTarget;
  toolkitDir: string;
  projectAgentsDir: string;
  projectSkillsDir: string;
  manifestDir: string;
  selector: Selector;
  conflict: ConflictMode;
  options: SyncOptions;
  filesSynced: string[];
}

export async function syncTarget(
  targetName: TargetConfig['name'],
  targetConfig: TargetConfig,
  options: SyncOptions,
): Promise<SyncResult> {
  const parentRoot = getParentProjectRoot();
  const targetDir = sanitizePath(targetConfig.directory, parentRoot);
  const conflict: ConflictMode = options.config.sync?.conflict ?? 'warn';

  log(`  Syncing to ${targetConfig.directory}...`, options.verbose);

  try {
    const ctx: SyncContext = {
      targetDir,
      targetName,
      targetLabel: targetConfig.directory,
      target: getTarget(targetName),
      toolkitDir: getToolkitDir(),
      projectAgentsDir: sanitizePath(options.config.paths?.agents || 'agents', parentRoot),
      projectSkillsDir: sanitizePath(options.config.paths?.skills || 'skills', parentRoot),
      manifestDir: sanitizePath(options.config.paths?.manifest || '.agentic-toolbox', parentRoot),
      selector: createSelector(options.config),
      conflict,
      options,
      filesSynced: [],
    };

    if (options.dryRun) {
      planDryRun(ctx);
      return {
        success: true,
        message: `Dry run complete for ${targetConfig.directory}`,
        target: targetName,
        filesSynced: ctx.filesSynced,
      };
    }

    prepareTarget(ctx);
    syncAgents(ctx);
    syncSkills(ctx);
    recordManifest(ctx);

    return {
      success: true,
      message: `Synced to ${targetConfig.directory}`,
      target: targetName,
      filesSynced: ctx.filesSynced,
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

// Backup (if enabled) → cleanup (unless conflict=warn, which preserves existing
// files so the per-file warn/skip can run) → ensure agents/ + skills/.
function prepareTarget(ctx: SyncContext): void {
  const { targetDir, conflict, options } = ctx;
  const backup = options.config.sync?.backup || conflict === 'backup';

  if (backup && exists(targetDir)) {
    const backupDir = path.join(targetDir, BACKUPS_DIRNAME, formatTimestamp(new Date()));
    ensureDirectory(backupDir);
    // Snapshot only the managed content (agents/ + skills/), not the whole
    // target dir — so existing backups are never recursively copied in.
    for (const entry of [ctx.target.agentsDir, ctx.target.skillsDir]) {
      const src = path.join(targetDir, entry);
      if (exists(src)) copyPath(src, path.join(backupDir, entry));
    }
    log(`[OK]   Backup created at ${backupDir}`, true);
  }

  // warn mode preserves existing files (no wipe) so conflicts can be skipped.
  if (conflict !== 'warn') {
    cleanupTargetDirectory(targetDir);
  }
  ensureDirectory(path.join(targetDir, ctx.target.agentsDir));
  ensureDirectory(path.join(targetDir, ctx.target.skillsDir));
}

function planDryRun(ctx: SyncContext): void {
  logger.info(`Dry run: would sync to ${ctx.targetLabel}`);
  const planned = collectPlannedFiles(ctx);
  for (const entry of planned) {
    ctx.filesSynced.push(entry);
    logger.info(`  ${entry}`);
  }
}

function collectPlannedFiles(ctx: SyncContext): string[] {
  const files: string[] = [];
  for (const file of listAgentFiles(path.join(ctx.toolkitDir, 'agents'))) {
    if (ctx.selector.agent(file)) files.push(`agents/${file}`);
  }
  for (const file of listAgentFiles(ctx.projectAgentsDir)) {
    if (ctx.selector.agent(file)) files.push(`agents/${file}`);
  }
  for (const dir of listSkillDirs(path.join(ctx.toolkitDir, 'skills'))) {
    if (ctx.selector.skill(dir)) files.push(`skills/${dir}/`);
  }
  for (const dir of listSkillDirs(ctx.projectSkillsDir)) {
    if (ctx.selector.skill(dir)) files.push(`skills/${dir}/`);
  }
  return files;
}

function syncAgents(ctx: SyncContext): void {
  if (ctx.target.transforms) {
    syncTransformAgents(ctx);
  } else {
    appendFilesSynced(ctx, mergeAgents(mergeContextFor(ctx, ctx.projectAgentsDir)), 'agents');
  }
}

function syncSkills(ctx: SyncContext): void {
  appendFilesSynced(ctx, mergeSkills(mergeContextFor(ctx, ctx.projectSkillsDir)), 'skills');
}

// Transform targets (opencode/claude): read → transform → atomic write.
function syncTransformAgents(ctx: SyncContext): void {
  const toolkitAgentsDir = path.join(ctx.toolkitDir, 'agents');
  if (!exists(toolkitAgentsDir)) {
    log(`    Toolkit agents directory not found: ${toolkitAgentsDir}`, ctx.options.verbose);
  }
  const toolkitNames = new Set<string>();
  for (const file of listAgentFiles(toolkitAgentsDir)) {
    if (!ctx.selector.agent(file)) continue;
    writeTransformedAgent(ctx, toolkitAgentsDir, file);
    toolkitNames.add(file);
  }

  if (!exists(ctx.projectAgentsDir)) {
    log(`    Project agents directory not found: ${ctx.projectAgentsDir}`, ctx.options.verbose);
  }
  for (const file of listAgentFiles(ctx.projectAgentsDir)) {
    if (!ctx.selector.agent(file)) continue;
    if (toolkitNames.has(file))
      logger.warn(`Conflict: project agent '${file}' overrides toolkit template`);
    writeTransformedAgent(ctx, ctx.projectAgentsDir, file);
  }
}

function writeTransformedAgent(ctx: SyncContext, srcDir: string, file: string): void {
  const destPath = path.join(ctx.targetDir, ctx.target.agentsDir, file);
  if (decideConflict(ctx.conflict, destPath, `agent '${file}'`) === 'skip') return;

  const content = readFile(path.join(srcDir, file));
  const output = ctx.target.transform(content, {
    preserveComments: ctx.options.config.transform?.preserveComments ?? false,
  });
  ensureDirectory(path.dirname(destPath));
  writeFileAtomic(destPath, output);

  ctx.filesSynced.push(`agents/${file}`);
  log(`[OK]   '${file.replace(/\.md$/, '')}' Agent Synced to ${ctx.targetLabel}`, true);
}

// After a successful sync, refresh the per-target manifest with what was written.
function recordManifest(ctx: SyncContext): void {
  const current = loadManifest(ctx.manifestDir, ctx.targetName) ?? createManifest();
  const updated = updateManifestForSync(current, ctx.targetDir, ctx.targetName, ctx.filesSynced);
  saveManifest(ctx.manifestDir, ctx.targetName, updated);
}

// Build a merge context for a specific project source dir (agents vs skills).
function mergeContextFor(ctx: SyncContext, projectDir: string): MergeContext {
  return {
    targetDir: ctx.targetDir,
    targetLabel: ctx.targetLabel,
    toolkitDir: ctx.toolkitDir,
    projectDir,
    selector: ctx.selector,
    conflict: ctx.conflict,
    agentsDir: ctx.target.agentsDir,
    skillsDir: ctx.target.skillsDir,
    verbose: ctx.options.verbose ?? false,
  };
}

function appendFilesSynced(ctx: SyncContext, result: MergeResult, kind: 'agents' | 'skills'): void {
  for (const name of [...result.added, ...result.overwritten]) {
    ctx.filesSynced.push(kind === 'agents' ? `agents/${name}` : `skills/${name}/`);
  }
}

function listAgentFiles(dir: string): string[] {
  return exists(dir) ? readDirectory(dir).filter((f) => f.endsWith(FILE_EXTENSION)) : [];
}

function listSkillDirs(dir: string): string[] {
  return exists(dir) ? readDirectory(dir).filter((f) => isDirectory(path.join(dir, f))) : [];
}

// Remove everything except the `backups/` container so a fresh sync starts
// clean while preserving backups created earlier in this run.
function cleanupTargetDirectory(targetDir: string): void {
  if (!exists(targetDir)) return;
  for (const entry of readDirectory(targetDir)) {
    if (entry === BACKUPS_DIRNAME) continue;
    removeDirectory(path.join(targetDir, entry));
  }
}

function formatTimestamp(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}
