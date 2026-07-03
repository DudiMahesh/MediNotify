import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { config } from '../config/env.js';

/** Hash a plaintext password with the configured bcrypt cost factor. */
export const hashPassword = (plain) => bcrypt.hash(plain, config.bcrypt.saltRounds);

/** Constant-time compare of a plaintext password against a stored hash. */
export const comparePassword = (plain, hash) => bcrypt.compare(plain, hash);

/**
 * Generate a password-reset token.
 *
 * We return the RAW token (emailed to the user) and its SHA-256 HASH (stored
 * in the DB). Storing only the hash means a database leak does not expose
 * usable reset tokens — the same pattern as storing password hashes.
 */
export const generateResetToken = () => {
  const raw = crypto.randomBytes(32).toString('hex');
  const hash = hashResetToken(raw);
  return { raw, hash };
};

/** Hash a raw reset token for lookup/comparison. */
export const hashResetToken = (raw) =>
  crypto.createHash('sha256').update(raw).digest('hex');
