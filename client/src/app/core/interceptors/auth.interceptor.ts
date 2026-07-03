import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';

/**
 * Attaches the in-memory access token as a Bearer header to our API requests,
 * and always sends credentials so the httpOnly refresh cookie flows.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const isApiCall = req.url.startsWith(environment.apiUrl) || req.url.startsWith('/api');

  if (!isApiCall) {
    return next(req);
  }

  let apiReq = req.clone({ withCredentials: true });
  const token = auth.accessToken;
  if (token) {
    apiReq = apiReq.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(apiReq);
};
