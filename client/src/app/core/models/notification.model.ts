/** Delivery channel actually used for a notification. */
export type NotificationType = 'EMAIL' | 'BROWSER' | 'SYSTEM';

/** Delivery / read lifecycle of a notification. */
export type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED' | 'READ';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  status: NotificationStatus;
  reminderHistoryId: string | null;
  isRead: boolean;
  sentAt: string | null;
  readAt: string | null;
  createdAt: string;
}
