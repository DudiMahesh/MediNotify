import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../../shared/services/toast.service';

/**
 * Centralized HTTP error handling:
 *  • On 401 for a normal API call → try ONE silent /refresh and replay the
 *    request. If refresh fails, clear session and redirect to login.
 *  • For other errors → surface a toast with the server's message.
 *
 * Auth endpoints themselves are excluded from the refresh-retry to avoid loops.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);
  const router = inject(Router);

  const isAuthFlow =
    req.url.includes('/auth/login') ||
    req.url.includes('/auth/register') ||
    req.url.includes('/auth/refresh');

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !isAuthFlow) {
        return auth.refresh().pipe(
          switchMap((token) => {
            if (!token) {
              router.navigate(['/auth/login']);
              return throwError(() => err);
            }
            const retried = req.clone({
              setHeaders: { Authorization: `Bearer ${token}` },
              withCredentials: true,
            });
            return next(retried);
          })
        );
      }

      const message =
        (err.error && typeof err.error === 'object' && err.error.message) ||
        'Something went wrong. Please try again.';
      if (err.status !== 401) {
        toast.error(message);
      }
      return throwError(() => err);
    })
  );
};
