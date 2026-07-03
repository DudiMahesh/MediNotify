/**
 * Centralized localStorage / sessionStorage keys.
 * Keeping them in one place avoids typo-driven bugs and makes it easy to
 * see everything the app persists on the client.
 */
export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'medinotify.accessToken',
  THEME: 'medinotify.theme',
  REMEMBER_ME: 'medinotify.rememberMe',
} as const;

export type ThemeMode = 'light' | 'dark';
