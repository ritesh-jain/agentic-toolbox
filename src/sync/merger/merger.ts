// Project merge logic — the copy/merge orchestrator for non-transform agents and
// for skills (recursive directory copy). Selection- and conflict-aware: it honors
// the config selection (empty = none) and the per-file conflict policy, and emits
// the same `[OK]`/override warnings as the transform path. Transform targets
// (opencode/claude) keep their inline transform loop in sync-target because a
// plain copy would drop the transform.
import path from 'path';
import { FILE_EXTENSION, type ConflictMode } from '@types';
import type { Selector } from '@sync/selection';
import {
  copyFile,
  copyPath,
  exists,
  readDirectory,
  isDirectory,
  ensureDirectory,
  log,
  logger,
} from '@utils';
import { decideConflict } from '@sync/conflict';

export interface MergeResult {
  overwritten: string[];
  added: string[];
  skipped: string[];
}

/** Everything the merge loops need. `toolkitDir` contains `agents/` and `skills/`. */
export interface MergeContext {
  targetDir: string;
  /** Target directory label used in logs, e.g. `.opencode`. */
  targetLabel: string;
  toolkitDir: string;
  projectDir: string;
  selector: Selector;
  conflict: ConflictMode;
  agentsDir: string;
  skillsDir: string;
  verbose: boolean;
}

type WriteOutcome = 'written' | 'skipped';

/** Merge toolkit + project agents (project overrides toolkit) with conflict policy. */
export function mergeAgents(ctx: MergeContext): MergeResult {
  const result: MergeResult = { overwritten: [], added: [], skipped: [] };
  const toolkitAgentsDir = path.join(ctx.toolkitDir, 'agents');

  if (!exists(toolkitAgentsDir)) {
    log(`    Toolkit agents directory not found: ${toolkitAgentsDir}`, ctx.verbose);
  }
  const toolkitFiles = listAgentFiles(toolkitAgentsDir);
  for (const file of toolkitFiles) {
    if (!ctx.selector.agent(file)) continue;
    (writeAgent(ctx, toolkitAgentsDir, file) === 'written' ? result.added : result.skipped).push(
      file,
    );
  }

  if (!exists(ctx.projectDir)) {
    log(`    Project agents directory not found: ${ctx.projectDir}`, ctx.verbose);
  }
  const projectFiles = listAgentFiles(ctx.projectDir);
  const toolkitSet = new Set(toolkitFiles);
  for (const file of projectFiles) {
    if (!ctx.selector.agent(file)) continue;
    const overrides = toolkitSet.has(file);
    if (overrides) logger.warn(`Conflict: project agent '${file}' overrides toolkit template`);
    const outcome = writeAgent(ctx, ctx.projectDir, file);
    if (outcome === 'skipped') result.skipped.push(file);
    else (overrides ? result.overwritten : result.added).push(file);
  }

  return result;
}

/** Merge toolkit + project skills (project overrides toolkit) with conflict policy. */
export function mergeSkills(ctx: MergeContext): MergeResult {
  const result: MergeResult = { overwritten: [], added: [], skipped: [] };
  const toolkitSkillsDir = path.join(ctx.toolkitDir, 'skills');

  if (!exists(toolkitSkillsDir)) {
    log(`    Toolkit skills directory not found: ${toolkitSkillsDir}`, ctx.verbose);
  }
  const toolkitDirs = listSkillDirs(toolkitSkillsDir);
  for (const dir of toolkitDirs) {
    if (!ctx.selector.skill(dir)) continue;
    (writeSkill(ctx, toolkitSkillsDir, dir) === 'written' ? result.added : result.skipped).push(
      dir,
    );
  }

  if (!exists(ctx.projectDir)) {
    log(`    Project skills directory not found: ${ctx.projectDir}`, ctx.verbose);
  }
  const projectDirs = listSkillDirs(ctx.projectDir);
  const toolkitSet = new Set(toolkitDirs);
  for (const dir of projectDirs) {
    if (!ctx.selector.skill(dir)) continue;
    const overrides = toolkitSet.has(dir);
    if (overrides) logger.warn(`Conflict: project skill '${dir}' overrides toolkit template`);
    const outcome = writeSkill(ctx, ctx.projectDir, dir);
    if (outcome === 'skipped') result.skipped.push(dir);
    else (overrides ? result.overwritten : result.added).push(dir);
  }

  return result;
}

function writeAgent(ctx: MergeContext, srcDir: string, file: string): WriteOutcome {
  const destPath = path.join(ctx.targetDir, ctx.agentsDir, file);
  if (decideConflict(ctx.conflict, destPath, `agent '${file}'`) === 'skip') return 'skipped';
  ensureDirectory(path.dirname(destPath));
  copyFile(path.join(srcDir, file), destPath);
  log(`[OK]   '${file.replace(/\.md$/, '')}' Agent Synced to ${ctx.targetLabel}`, true);
  return 'written';
}

function writeSkill(ctx: MergeContext, srcDir: string, dir: string): WriteOutcome {
  const destPath = path.join(ctx.targetDir, ctx.skillsDir, dir);
  if (decideConflict(ctx.conflict, destPath, `skill '${dir}'`) === 'skip') return 'skipped';
  ensureDirectory(path.dirname(destPath));
  copyPath(path.join(srcDir, dir), destPath);
  log(`[OK]   '${dir}' Skill Synced to ${ctx.targetLabel}`, true);
  return 'written';
}

function listAgentFiles(dir: string): string[] {
  return exists(dir) ? readDirectory(dir).filter((f) => f.endsWith(FILE_EXTENSION)) : [];
}

function listSkillDirs(dir: string): string[] {
  return exists(dir) ? readDirectory(dir).filter((f) => isDirectory(path.join(dir, f))) : [];
}
