import { Injectable, signal, effect, inject, DOCUMENT } from '@angular/core';
import { STORAGE_KEYS, ThemeMode } from '../constants/storage-keys';

/**
 * ThemeService — manages light/dark mode for the whole app.
 *
 * - Exposes a reactive `theme` signal that components can read.
 * - Persists the choice in localStorage so it survives reloads.
 * - Falls back to the user's OS preference on first visit.
 * - Drives styling by toggling the `.dark` class on <html>, which our
 *   global styles use to switch both Tailwind `dark:` utilities and
 *   Angular Material's `color-scheme`.
 *
 * SOLID: single responsibility (theming only), injectable & mockable.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  /** The current theme as a reactive signal (read-only to consumers). */
  readonly theme = signal<ThemeMode>(this.resolveInitialTheme());

  constructor() {
    // Whenever `theme` changes, apply it to the DOM and persist it.
    effect(() => {
      const mode = this.theme();
      const root = this.document.documentElement;
      root.classList.toggle('dark', mode === 'dark');
      localStorage.setItem(STORAGE_KEYS.THEME, mode);
    });
  }

  /** Toggle between light and dark. */
  toggle(): void {
    this.theme.update((mode) => (mode === 'dark' ? 'light' : 'dark'));
  }

  /** Explicitly set a theme. */
  setTheme(mode: ThemeMode): void {
    this.theme.set(mode);
  }

  /** Read the saved theme, or fall back to the OS preference. */
  private resolveInitialTheme(): ThemeMode {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME) as ThemeMode | null;
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }
}
