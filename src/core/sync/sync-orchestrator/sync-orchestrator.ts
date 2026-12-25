// Sync orchestrator: iterate targets and delegate to the per-target executor.
import { SyncOptions, SyncResult, TargetConfig } from '@types';
import { getTargetConfig } from '@core/sync/targets/config';
import { syncTarget } from '@core/sync/sync-target';

export async function syncToTargets(options: SyncOptions): Promise<SyncResult[]> {
  const targets = options.targets || options.config.resolvedTargets;
  const results: SyncResult[] = [];
  for (const target of targets) {
    const targetConfig = getTargetConfig(target);
    results.push(await syncTarget(target, targetConfig, options));
  }
  return results;
}

export async function syncToTarget(
  target: TargetConfig['name'],
  options: SyncOptions,
): Promise<SyncResult> {
  const targetConfig = getTargetConfig(target);
  return syncTarget(target, targetConfig, options);
}
