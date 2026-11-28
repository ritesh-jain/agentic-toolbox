// Per-target sync executor: prepares the target dir, then syncs the selected
// agents and skills (transform-aware for agents), honoring backup/incremental.
import fs from 'fs';
import path from 'path';
import { SyncOptions, SyncResult, TargetConfig, FILE_EXTENSION, type ConflictMode } from '@/types/index.js';
import { getParentProjectRoot, getToolkitDir } from '@/utils/fs/paths.js';
import { sanitizePath } from '@/utils/fs/sanitization.js';
import { transformAgentContent } from '@/core/transform/index.js';
import { createSelector, type Selector } from '../selection/selection.js';
import { getTarget } from '../targets/index.js';
import type { BaseTarget } from '../targets/base-target.js';
import {
  loadManifest,
  saveManifest,
  createManifest,
  updateManifestForSync,
  type SyncManifest,
} from '../manifest/manifest.js';
import { log, logger } from '@/utils/logging/index.js';

interface SyncContext {
  targetDir: string;
  toolkitAgentsDir: string;
  toolkitSkillsDir: string;
  projectAgentsDir: string;
  projectSkillsDir: string;
  selector: Selector;
  incremental: boolean;
  manifest: SyncManifest | null;
  manifestFiles: string[];
  filesSynced: string[];
  targetName: TargetConfig['name'];
  targetConfig: TargetConfig;
  target: BaseTarget;
  options: SyncOptions;
  conflict: ConflictMode;
}

export async function syncTarget(
  targetName: TargetConfig['name'],
  targetConfig: TargetConfig,
  options: SyncOptions
): Promise<SyncResult> {
  const parentProjectRoot = getParentProjectRoot();
  const targetDir = sanitizePath(targetConfig.directory, parentProjectRoot);
  const incremental = options.config.sync?.incremental === true;

  log(`  Syncing to ${targetConfig.directory}...`, options.verbose);

  try {
    if (!options.dryRun) {
      prepareTarget(targetDir, options);
    }

    const ctx: SyncContext = {
      targetDir,
      toolkitAgentsDir: path.join(getToolkitDir(), 'agents'),
      toolkitSkillsDir: path.join(getToolkitDir(), 'skills'),
      projectAgentsDir: sanitizePath(options.config.paths?.agents || 'agents', parentProjectRoot),
      projectSkillsDir: sanitizePath(options.config.paths?.skills || 'skills', parentProjectRoot),
      selector: createSelector(options.config),
      incremental,
      manifest: incremental && !options.dryRun ? (loadManifest(targetDir) ?? createManifest()) : null,
      manifestFiles: [],
      filesSynced: [],
      targetName,
      targetConfig,
      target: getTarget(targetName),
      options,
      conflict: options.config.sync?.incremental ? 'overwrite' : (options.config.sync?.conflict ?? 'warn'),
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

    syncAgents(ctx);
    syncSkills(ctx);
    persistManifest(ctx);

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

// Backup (if enabled) → cleanup (unless incremental) → ensure agents/ + skills/.
// The backup is written INSIDE the target dir (<dir>/.bak-<ts>) and preserved
// across cleanup, so it never shows up as a sibling in the parent project.
function prepareTarget(targetDir: string, options: SyncOptions): void {
  if ((options.config.sync?.backup || options.config.sync?.conflict === 'backup') && fs.existsSync(targetDir)) {
    const backupDir = path.join(targetDir, `.bak-${formatTimestamp(new Date())}`);
    fs.mkdirSync(backupDir, { recursive: true });
    for (const entry of fs.readdirSync(targetDir)) {
      if (entry.startsWith('.bak-')) continue;
      fs.cpSync(path.join(targetDir, entry), path.join(backupDir, entry), { recursive: true });
    }
    log(`[OK]   Backup created at ${backupDir}`, true);
  }
  if (!options.config.sync?.incremental) {
    cleanupTargetDirectory(targetDir);
  }
  createTargetDirectories(targetDir);
}

// Dry-run: list the selected entries without writing anything.
function planDryRun(ctx: SyncContext): void {
  logger.info(`Dry run: would sync to ${ctx.targetConfig.directory}`);
  for (const file of listAgentFiles(ctx.toolkitAgentsDir)) {
    if (ctx.selector.agent(file)) ctx.filesSynced.push(`agents/${file}`);
  }
  for (const file of listAgentFiles(ctx.projectAgentsDir)) {
    if (ctx.selector.agent(file)) ctx.filesSynced.push(`agents/${file}`);
  }
  for (const dir of listSkillDirs(ctx.toolkitSkillsDir)) {
    if (ctx.selector.skill(dir)) ctx.filesSynced.push(`skills/${dir}/`);
  }
  for (const dir of listSkillDirs(ctx.projectSkillsDir)) {
    if (ctx.selector.skill(dir)) ctx.filesSynced.push(`skills/${dir}/`);
  }
  for (const entry of ctx.filesSynced) {
    logger.info(`  ${entry}`);
  }
}

function syncAgents(ctx: SyncContext): void {
  if (ctx.target.transforms) {
    const toolkitNames = new Set<string>();
    for (const file of listAgentFiles(ctx.toolkitAgentsDir)) {
      if (!ctx.selector.agent(file)) continue;
      writeAgent(ctx, ctx.toolkitAgentsDir, file, true);
      toolkitNames.add(file);
    }
    if (!fs.existsSync(ctx.toolkitAgentsDir)) log(`    Toolkit agents directory not found: ${ctx.toolkitAgentsDir}`, ctx.options.verbose);
    for (const file of listAgentFiles(ctx.projectAgentsDir)) {
      if (!ctx.selector.agent(file)) continue;
      if (toolkitNames.has(file)) logger.warn(`Conflict: project agent '${file}' overrides toolkit template`);
      writeAgent(ctx, ctx.projectAgentsDir, file, true);
    }
    if (!fs.existsSync(ctx.projectAgentsDir)) log(`    Project agents directory not found: ${ctx.projectAgentsDir}`, ctx.options.verbose);
  } else {
    const toolkitFiles = listAgentFiles(ctx.toolkitAgentsDir);
    if (!fs.existsSync(ctx.toolkitAgentsDir)) log(`    Toolkit agents directory not found: ${ctx.toolkitAgentsDir}`, ctx.options.verbose);
    for (const file of toolkitFiles) {
      if (!ctx.selector.agent(file)) continue;
      copyAgent(ctx, ctx.toolkitAgentsDir, file);
    }
    const projectFiles = listAgentFiles(ctx.projectAgentsDir);
    if (!fs.existsSync(ctx.projectAgentsDir)) log(`    Project agents directory not found: ${ctx.projectAgentsDir}`, ctx.options.verbose);
    const toolkitSet = new Set(toolkitFiles);
    for (const file of projectFiles) {
      if (!ctx.selector.agent(file)) continue;
      if (toolkitSet.has(file)) logger.warn(`Conflict: project agent '${file}' overrides toolkit template`);
      copyAgent(ctx, ctx.projectAgentsDir, file);
    }
  }
}

// Transform + write one agent (incremental skips unchanged).
function writeAgent(ctx: SyncContext, srcDir: string, file: string, transform: boolean): void {
  const destPath = path.join(ctx.targetDir, 'agents', file);
  if (ctx.conflict === 'warn' && fs.existsSync(destPath)) {
    logger.warn(`Conflict: '${file}' already exists — skipped (conflict=warn)`);
    return;
  }
  const srcPath = path.join(srcDir, file);
  const content = fs.readFileSync(srcPath, 'utf8');
  const out = transform
    ? ctx.target.transform(content, ctx.options.config.transform?.preserveComments ?? false)
    : content;
  const name = file.replace(/\.md$/, '');
  if (ctx.incremental && fs.existsSync(destPath) && fs.readFileSync(destPath, 'utf8') === out) {
    log(`    '${name}' unchanged (skipped)`, ctx.options.verbose);
  } else {
    fs.writeFileSync(destPath, out);
  }
  ctx.filesSynced.push(`agents/${file}`);
  ctx.manifestFiles.push(`agents/${file}`);
  log(`[OK]   '${name}' Agent Synced to ${ctx.targetConfig.directory}`, true);
}

function copyAgent(ctx: SyncContext, srcDir: string, file: string): void {
  const destPath = path.join(ctx.targetDir, 'agents', file);
  if (ctx.conflict === 'warn' && fs.existsSync(destPath)) {
    logger.warn(`Conflict: '${file}' already exists — skipped (conflict=warn)`);
    return;
  }
  fs.copyFileSync(path.join(srcDir, file), destPath);
  const name = file.replace(/\.md$/, '');
  ctx.filesSynced.push(`agents/${file}`);
  ctx.manifestFiles.push(`agents/${file}`);
  log(`[OK]   '${name}' Agent Synced to ${ctx.targetConfig.directory}`, true);
}

function syncSkills(ctx: SyncContext): void {
  const toolkitDirs = listSkillDirs(ctx.toolkitSkillsDir);
  if (!fs.existsSync(ctx.toolkitSkillsDir)) log(`    Toolkit skills directory not found: ${ctx.toolkitSkillsDir}`, ctx.options.verbose);
  for (const dir of toolkitDirs) {
    if (!ctx.selector.skill(dir)) continue;
    copySkill(ctx, ctx.toolkitSkillsDir, dir);
  }
  const projectDirs = listSkillDirs(ctx.projectSkillsDir);
  if (!fs.existsSync(ctx.projectSkillsDir)) log(`    Project skills directory not found: ${ctx.projectSkillsDir}`, ctx.options.verbose);
  const toolkitSet = new Set(toolkitDirs);
  for (const dir of projectDirs) {
    if (!ctx.selector.skill(dir)) continue;
    if (toolkitSet.has(dir)) logger.warn(`Conflict: project skill '${dir}' overrides toolkit template`);
    copySkill(ctx, ctx.projectSkillsDir, dir);
  }
}

function copySkill(ctx: SyncContext, srcDir: string, dir: string): void {
  const destPath = path.join(ctx.targetDir, 'skills', dir);
  if (ctx.conflict === 'warn' && fs.existsSync(destPath)) {
    logger.warn(`Conflict: skill '${dir}' already exists — skipped (conflict=warn)`);
    return;
  }
  fs.cpSync(path.join(srcDir, dir), destPath, { recursive: true });
  ctx.filesSynced.push(`skills/${dir}/`);
  ctx.manifestFiles.push(`skills/${dir}/`);
  log(`[OK]   '${dir}' Skill Synced to ${ctx.targetConfig.directory}`, true);
}

function persistManifest(ctx: SyncContext): void {
  if (!ctx.incremental || !ctx.manifest) return;
  const updated = updateManifestForSync(ctx.manifest, ctx.targetDir, ctx.targetName, ctx.manifestFiles);
  saveManifest(ctx.targetDir, updated);
  log(`    Manifest updated (${ctx.manifestFiles.length} file(s) tracked)`, ctx.options.verbose);
}

function listAgentFiles(dir: string): string[] {
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(FILE_EXTENSION)) : [];
}

function listSkillDirs(dir: string): string[] {
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => fs.statSync(path.join(dir, f)).isDirectory()) : [];
}

// Remove everything in the target dir except tool backups (`.bak-*`).
function cleanupTargetDirectory(targetDir: string): void {
  if (!fs.existsSync(targetDir)) return;
  for (const entry of fs.readdirSync(targetDir)) {
    if (entry.startsWith('.bak-')) continue;
    fs.rmSync(path.join(targetDir, entry), { recursive: true, force: true });
  }
}

function createTargetDirectories(targetDir: string): void {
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