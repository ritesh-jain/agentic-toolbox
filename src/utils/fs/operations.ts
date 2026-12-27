// Filesystem operations
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  Stats,
  statSync,
  writeFileSync,
} from 'fs';
import { dirname } from 'path';

export function readFile(filePath: string): string {
  return readFileSync(filePath, 'utf8');
}

export function writeFile(filePath: string, content: string): void {
  const dir = dirname(filePath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(filePath, content, 'utf8');
}

export function copyFile(src: string, dest: string): void {
  const destDir = dirname(dest);
  if (!existsSync(destDir)) {
    mkdirSync(destDir, { recursive: true });
  }
  copyFileSync(src, dest);
}

export function copyDirectory(src: string, dest: string): void {
  if (!existsSync(dest)) {
    mkdirSync(dest, { recursive: true });
  }
  cpSync(src, dest, { recursive: true });
}

/** Copy a file or directory tree (creating the destination's parent dir). */
export function copyPath(src: string, dest: string): void {
  ensureDirectory(dirname(dest));
  cpSync(src, dest, { recursive: true });
}

export function removeDirectory(dirPath: string): void {
  if (existsSync(dirPath)) {
    rmSync(dirPath, { recursive: true, force: true });
  }
}

/** Ensure a directory exists (recursive mkdir, no-op if present). */
export function ensureDirectory(dirPath: string): void {
  if (!existsSync(dirPath)) {
    mkdirSync(dirPath, { recursive: true });
  }
}

export function exists(filePath: string): boolean {
  return existsSync(filePath);
}

export function readDirectory(dirPath: string): string[] {
  if (!existsSync(dirPath)) {
    return [];
  }
  return readdirSync(dirPath);
}

export function stat(filePath: string): Stats {
  return statSync(filePath);
}

export function isDirectory(filePath: string): boolean {
  try {
    return statSync(filePath).isDirectory();
  } catch {
    return false;
  }
}

export function isFile(filePath: string): boolean {
  try {
    return statSync(filePath).isFile();
  } catch {
    return false;
  }
}
