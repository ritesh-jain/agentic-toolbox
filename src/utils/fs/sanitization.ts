// Path sanitization utilities
import { isAbsolute, join, relative as path_relative, resolve } from 'path';
import { getParentProjectRoot, DEFAULT_CONFIG_NAME } from './paths';
import { ValidationError, ValidationErrorCode } from '@utils/errors';

/**
 * Sanitizes a file path, ensuring it is a valid string, free of null bytes,
 * and contained within the expected root directory (preventing directory traversal).
 */
export function sanitizePath(filePath: string, rootDir: string = getParentProjectRoot()): string {
  if (!filePath || typeof filePath !== 'string') {
    throw new ValidationError({
      code: ValidationErrorCode.VALIDATION_FAILED,
      message: 'Path must be a non-empty string',
      details: { path: filePath },
    });
  }

  // Reject null bytes (common injection attack)
  if (filePath.includes('\0')) {
    throw new ValidationError({
      code: ValidationErrorCode.VALIDATION_FAILED,
      message: `Invalid path containing null bytes: "${filePath}"`,
      details: { path: filePath },
    });
  }

  // Resolve absolute path against rootDir
  const normalizedRoot = resolve(rootDir);
  const resolved = resolve(normalizedRoot, filePath);

  // Check for path traversal outside rootDir
  const relative = path_relative(normalizedRoot, resolved);
  if (relative.startsWith('..') || isAbsolute(relative)) {
    throw new ValidationError({
      code: ValidationErrorCode.VALIDATION_FAILED,
      message: `Path traversal detected: "${filePath}" resolves outside project root "${normalizedRoot}"`,
      details: { path: filePath, resolved, rootDir: normalizedRoot },
    });
  }

  return resolved;
}

/**
 * Sanitizes a config file path. Defaults to `agentic-toolbox.json` in the project root if omitted.
 * Verifies that the path ends with `.json` and does not traverse outside the project root.
 */
export function sanitizeConfigPath(
  customPath?: string,
  rootDir: string = getParentProjectRoot(),
): string {
  if (!customPath) {
    return join(rootDir, DEFAULT_CONFIG_NAME);
  }

  const sanitized = sanitizePath(customPath, rootDir);

  if (!sanitized.endsWith('.json')) {
    throw new ValidationError({
      code: ValidationErrorCode.VALIDATION_FAILED,
      message: `Config file must be a JSON file (.json), got: "${customPath}"`,
      details: { path: customPath, sanitized },
    });
  }

  return sanitized;
}
