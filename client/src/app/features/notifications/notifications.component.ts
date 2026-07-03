import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { ToastService } from '../../shared/services/toast.service';
import { NotificationService } from '../../core/services/notification.service';
import { AppNotification, NotificationType } from '../../core/models/notification.model';

type Filter = 'all' | 'unread';

/** Notification feed — list, mark read, mark all read, delete. */
@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatButtonToggleModule,
  ],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css',
})
export class NotificationsComponent {
  private readonly service = inject(NotificationService);
  private readonly toast = inject(ToastService);

  readonly notifications = signal<AppNotification[]>([]);
  readonly loading = signal(false);
  readonly busyId = signal<string | null>(null);
  readonly filter = signal<Filter>('all');

  readonly unreadCount = computed(() => this.notifications().filter((n) => !n.isRead).length);
  readonly hasUnread = computed(() => this.unreadCount() > 0);

  ngOnInit(): void {
    this.load();
  }

  setFilter(value: Filter): void {
    this.filter.set(value);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.service.list({ unreadOnly: this.filter() === 'unread', limit: 50 }).subscribe({
      next: (page) => {
        this.notifications.set(page.notifications);
        this.loading.set(false);
        // Keep the toolbar badge in sync with what we just fetched.
        this.service.refreshUnreadCount();
      },
      error: (err) => {
        this.toast.error(err.error?.message || 'Failed to load notifications');
        this.loading.set(false);
      },
    });
  }

  markRead(n: AppNotification): void {
    if (n.isRead) return;
    this.busyId.set(n.id);
    this.service.markRead(n.id).subscribe({
      next: (updated) => {
        this.replace(updated);
        this.busyId.set(null);
      },
      error: (err) => {
        this.toast.error(err.error?.message || 'Action failed');
        this.busyId.set(null);
      },
    });
  }

  markAllRead(): void {
    if (!this.hasUnread()) return;
    this.service.markAllRead().subscribe({
      next: () => {
        this.notifications.update((list) =>
          list.map((n) => ({ ...n, isRead: true, status: 'READ' as const }))
        );
        // Unread filter now shows nothing — reload to reflect it.
        if (this.filter() === 'unread') this.load();
      },
      error: (err) => this.toast.error(err.error?.message || 'Action failed'),
    });
  }

  remove(n: AppNotification): void {
    this.busyId.set(n.id);
    this.service.delete(n.id, !n.isRead).subscribe({
      next: () => {
        this.notifications.update((list) => list.filter((x) => x.id !== n.id));
        this.busyId.set(null);
      },
      error: (err) => {
        this.toast.error(err.error?.message || 'Delete failed');
        this.busyId.set(null);
      },
    });
  }

  /** Material icon name per channel. */
  iconFor(type: NotificationType): string {
    const map: Record<NotificationType, string> = {
      EMAIL: 'mail',
      BROWSER: 'notifications',
      SYSTEM: 'medication',
    };
    return map[type] ?? 'notifications';
  }

  private replace(updated: AppNotification): void {
    this.notifications.update((list) => list.map((n) => (n.id === updated.id ? updated : n)));
  }
}
