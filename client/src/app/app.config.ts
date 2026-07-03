import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideAppInitializer,
  inject,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { AuthService } from './core/services/auth.service';

/**
 * Root application configuration (standalone bootstrap).
 *
 * - provideRouter:      app routing + bind route params to component @Input()s
 * - provideHttpClient:  fetch backend + auth (Bearer) and error interceptors
 * - provideAnimations:  Angular Material animations
 * - provideAppInitializer: silently restore the session from the refresh
 *   cookie BEFORE the first route renders, so guards see the correct auth
 *   state on a full page reload.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor, errorInterceptor])),
    provideAnimations(),
    provideAppInitializer(() => {
      const auth = inject(AuthService);
      // Resolve the initializer once the refresh attempt settles (success or
      // failure). Failure simply leaves the user unauthenticated.
      return firstValueFrom(auth.restoreSession());
    }),
  ],
};
