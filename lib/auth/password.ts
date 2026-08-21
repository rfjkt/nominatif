/**
 * Hybrid Password Verification & Migration
 * Supports both legacy bcrypt (from old next-auth) and current argon2
 */

import * as argon2 from 'argon2';
import * as bcrypt from 'bcryptjs';

// Hash algorithm identifiers
const ARGON2_PREFIX = '$argon2';
const BCRYPT_PREFIX = '$2';

/**
 * Detect hash algorithm from hash string
 */
export function detectHashAlgorithm(hash: string): 'argon2' | 'bcrypt' | 'unknown' {
  if (!hash || typeof hash !== 'string') return 'unknown';
  if (hash.startsWith(ARGON2_PREFIX)) return 'argon2';
  if (hash.startsWith(BCRYPT_PREFIX)) return 'bcrypt';
  return 'unknown';
}

/**
 * Verify password - supports both bcrypt (legacy) and argon2 (current)
 * Returns object with verification result and migration flag
 */
export async function verifyPasswordHybrid(
  hash: string,
  plain: string
): Promise<{ valid: boolean; needsMigration: boolean }> {
  if (!hash || !plain) {
    return { valid: false, needsMigration: false };
  }

  const algorithm = detectHashAlgorithm(hash);

  switch (algorithm) {
    case 'argon2':
      try {
        const valid = await argon2.verify(hash, plain);
        return { valid, needsMigration: false };
      } catch {
        return { valid: false, needsMigration: false };
      }

    case 'bcrypt':
      try {
        const valid = await bcrypt.compare(plain, hash);
        return { valid, needsMigration: valid }; // Migrate if valid
      } catch {
        return { valid: false, needsMigration: false };
      }

    case 'unknown':
      // Unknown hash format - could be plaintext or corrupted
      console.warn('[PASSWORD] Unknown hash format detected');
      return { valid: false, needsMigration: false };
  }
}

/**
 * Hash password with current algorithm (argon2id)
 */
export async function hashPassword(password: string): Promise<string> {
  return await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 2 ** 16, // 64 MB
    timeCost: 3,
    parallelism: 1,
  });
}

/**
 * Legacy verify (argon2 only) - for backward compatibility
 * @deprecated Use verifyPasswordHybrid instead
 */
export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  const result = await verifyPasswordHybrid(hash, plain);
  return result.valid;
}
