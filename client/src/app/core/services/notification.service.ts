import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, of, switchMap, timer } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PaginationMeta } from '../models/api-response.model';
import { AppNotification } from '../models/notification.model';
import { AuthService } from './auth.service';

export interface NotificationListQuery {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}

export interface NotificationPage {
  notifications: AppNotification[];
  meta: PaginationMeta;
}

/** How often the bell re-checks the unread count, in ms. */
const POLL_INTERVAL_MS = 60_000;

/**
 * Notifications for the authenticated user.
 *
 * Keeps a reactive `unreadCount` signal that the toolbar bell binds to. While a
 * session is active it polls `/notifications/unread-count` every minute; on
 * logout it stops and resets to zero. Mutations (mark read / delete) update the
 * signal optimistically so the badge feels instant.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly baseUrl = `${environment.apiUrl}/notifications`;

  private readonly _unreadCount = signal(0);
  /** Reactive unread-notification count (drives the bell badge). */
  readonly unreadCount = this._unreadCount.asReadonly();

  constructor() {
    // Poll only while authenticated; reset to 0 when signed out.
    toObservable(this.auth.isAuthenticated)
      .pipe(
        switchMap((authed) =>
          authed
            ? timer(0, POLL_INTERVAL_MS).pipe(switchMap(() => this.fetchUnreadCount()))
            : of(0)
        ),
        takeUntilDestroyed()
      )
      .subscribe((count) => this._unreadCount.set(count));
  }

  /** Fetch a page of notifications (newest first). */
  list(query: NotificationListQuery = {}): Observable<NotificationPage> {
    let params = new HttpParams();
    if (query.page) params = params.set('page', query.page);
    if (query.limit) params = params.set('limit', query.limit);
    if (query.unreadOnly) params = params.set('unreadOnly', 'true');

    return this.http
      .get<ApiResponse<{ notifications: AppNotification[] }>>(this.baseUrl, { params })
      .pipe(
        map((res) => ({
          notifications: res.data.notifications,
          meta: res.meta as PaginationMeta,
        }))
      );
  }

  /** Force-refresh the unread badge (e.g. after opening the notifications page). */
  refreshUnreadCount(): void {
    this.fetchUnreadCount().subscribe((count) => this._unreadCount.set(count));
  }

  markRead(id: string): Observable<AppNotification> {
    return this.http
      .patch<ApiResponse<{ notification: AppNotification }>>(`${this.baseUrl}/${id}/read`, {})
      .pipe(
        map((res) => res.data.notification),
        // Decrement optimistically — never go below zero.
        map((n) => {
          this._unreadCount.update((c) => Math.max(0, c - 1));
          return n;
        })
      );
  }

  markAllRead(): Observable<number> {
    return this.http
      .patch<ApiResponse<{ updated: number }>>(`${this.baseUrl}/read-all`, {})
      .pipe(
        map((res) => res.data.updated),
        map((updated) => {
          this._unreadCount.set(0);
          return updated;
        })
      );
  }

  delete(id: string, wasUnread: boolean): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.baseUrl}/${id}`).pipe(
      map((res) => {
        if (wasUnread) this._unreadCount.update((c) => Math.max(0, c - 1));
        return res;
      })
    );
  }

  /** Internal: read the unread count, swallowing errors (keeps last value). */
  private fetchUnreadCount(): Observable<number> {
    return this.http
      .get<ApiResponse<{ count: number }>>(`${this.baseUrl}/unread-count`)
      .pipe(
        map((res) => res.data.count),
        catchError(() => of(this._unreadCount()))
      );
  }
}
