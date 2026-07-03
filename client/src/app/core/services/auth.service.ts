import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { User } from '../models/user.model';
import {
  AuthData,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
} from '../models/auth.model';

/**
 * AuthService — single source of truth for authentication state.
 *
 * Token strategy:
 *  • Access token  → kept ONLY in memory (never localStorage) to limit XSS
 *                    theft. Lost on full reload and restored via /refresh.
 *  • Refresh token → httpOnly cookie managed by the server; the browser sends
 *                    it automatically with `withCredentials: true`.
 *
 * Session state is exposed as Signals so components/guards react to it.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/auth`;

  private readonly _user = signal<User | null>(null);
  private accessTokenValue: string | null = null;

  /** Reactive, read-only session state. */
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);
  readonly isAdmin = computed(() => this._user()?.role === 'ADMIN');

  /** In-memory access token (read by the auth interceptor). */
  get accessToken(): string | null {
    return this.accessTokenValue;
  }

  login(payload: LoginRequest): Observable<User> {
    return this.http
      .post<ApiResponse<AuthData>>(`${this.baseUrl}/login`, payload, { withCredentials: true })
      .pipe(
        map((res) => res.data),
        tap((data) => this.setSession(data)),
        map((data) => data.user)
      );
  }

  register(payload: RegisterRequest): Observable<User> {
    return this.http
      .post<ApiResponse<AuthData>>(`${this.baseUrl}/register`, payload, { withCredentials: true })
      .pipe(
        map((res) => res.data),
        tap((data) => this.setSession(data)),
        map((data) => data.user)
      );
  }

  forgotPassword(payload: ForgotPasswordRequest): Observable<ApiResponse<{ devResetUrl?: string } | null>> {
    return this.http.post<ApiResponse<{ devResetUrl?: string } | null>>(
      `${this.baseUrl}/forgot-password`,
      payload
    );
  }

  resetPassword(payload: ResetPasswordRequest): Observable<ApiResponse<null>> {
    return this.http.post<ApiResponse<null>>(`${this.baseUrl}/reset-password`, payload);
  }

  /** Mint a fresh access token using the refresh cookie. */
  refresh(): Observable<string | null> {
    return this.http
      .post<ApiResponse<AuthData>>(`${this.baseUrl}/refresh`, {}, { withCredentials: true })
      .pipe(
        map((res) => res.data),
        tap((data) => this.setSession(data)),
        map((data) => data.accessToken),
        catchError(() => {
          this.clearSession();
          return of(null);
        })
      );
  }

  logout(): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/logout`, {}, { withCredentials: true }).pipe(
      tap(() => this.clearSession()),
      catchError(() => {
        this.clearSession();
        return of(null);
      })
    );
  }

  /** Called once at app startup to restore a session from the refresh cookie. */
  restoreSession(): Observable<string | null> {
    return this.refresh();
  }

  /** Update the cached user (e.g. after a profile edit) so the UI reflects it. */
  updateCurrentUser(user: User): void {
    this._user.set(user);
  }

  private setSession(data: AuthData): void {
    this.accessTokenValue = data.accessToken;
    this._user.set(data.user);
  }

  private clearSession(): void {
    this.accessTokenValue = null;
    this._user.set(null);
  }
}
