import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 * Keeps already-authenticated users away from guest-only pages (login,
 * register, forgot/reset). Sends them to their role's home instead.
 */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) return true;
  return router.createUrlTree([auth.isAdmin() ? '/admin' : '/dashboard']);
};
