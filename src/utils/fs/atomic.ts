// Atomic file writes
import { existsSync, mkdirSync, renameSync, unlinkSync, writeFileSync } from 'fs';
import { basename as path_basename, dirname, join } from 'path';
import { randomBytes } from 'crypto';

export function writeFileAtomic(filePath: string, content: string): void {
  const dir = dirname(filePath);
  const basename = path_basename(filePath);
  const tempFile = join(dir, `.${basename}.tmp.${randomBytes(8).toString('hex')}`);

  try {
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    writeFileSync(tempFile, content, 'utf8');
    renameSync(tempFile, filePath);
  } catch (error) {
    // Cleanup temp file on error
    if (existsSync(tempFile)) {
      unlinkSync(tempFile);
    }
    throw error;
  }
}
