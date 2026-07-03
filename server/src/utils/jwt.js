import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

/**
 * JWT helpers.
 *
 * Two token types with SEPARATE secrets so a leaked access token can never
 * be replayed as a refresh token (and vice-versa):
 *   • Access token  — short-lived (15m), sent in Authorization header.
 *   • Refresh token — long-lived (7d / 30d remember), stored in an httpOnly
 *                     cookie and used only to mint new access tokens.
 */

/** @param {{ sub: string, email: string, role: string }} payload */
export const signAccessToken = (payload) =>
  jwt.sign(payload, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiresIn,
  });

/** @param {{ sub: string, remember?: boolean }} payload */
export const signRefreshToken = (payload, remember = false) =>
  jwt.sign({ ...payload, type: 'refresh' }, config.jwt.refreshSecret, {
    expiresIn: remember
      ? config.jwt.refreshRememberExpiresIn
      : config.jwt.refreshExpiresIn,
  });

export const verifyAccessToken = (token) =>
  jwt.verify(token, config.jwt.accessSecret);

export const verifyRefreshToken = (token) =>
  jwt.verify(token, config.jwt.refreshSecret);
