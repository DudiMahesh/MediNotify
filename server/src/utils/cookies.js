import { config } from '../config/env.js';

/** Name of the httpOnly cookie that carries the refresh token. */
export const REFRESH_COOKIE = 'refresh_token';

/**
 * Cookie options for the refresh token.
 *
 * - httpOnly: JS cannot read it → mitigates XSS token theft.
 * - secure:   HTTPS-only in production.
 * - sameSite: 'none' in production (client on Vercel, API on Render = cross-site)
 *             requires secure; 'lax' in dev where the CLI proxy makes it same-site.
 */
export const refreshCookieOptions = (remember = false) => ({
  httpOnly: true,
  secure: config.isProd,
  sameSite: config.isProd ? 'none' : 'lax',
  path: '/',
  maxAge: (remember ? 30 : 7) * 86_400_000, // 30d or 7d
});

export const setRefreshCookie = (res, token, remember = false) =>
  res.cookie(REFRESH_COOKIE, token, refreshCookieOptions(remember));

export const clearRefreshCookie = (res) =>
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    secure: config.isProd,
    sameSite: config.isProd ? 'none' : 'lax',
    path: '/',
  });
