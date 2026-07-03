import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/user.model';

/**
 * RBAC guard factory. Allows the route only if the current user's role is in
 * the allowed list; otherwise bounces to a safe default.
 *
 * Usage: canActivate: [authGuard, roleGuard('ADMIN')]
 */
export const roleGuard = (...allowedRoles: UserRole[]): CanActivateFn => {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const user = auth.user();
    if (user && allowedRoles.includes(user.role)) return true;
    return router.createUrlTree(['/dashboard']);
  };
};
