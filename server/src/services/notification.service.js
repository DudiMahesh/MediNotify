import { AppError } from '../utils/AppError.js';
import { notificationRepository } from '../repositories/notification.repository.js';
import { toPublicNotification } from '../utils/sanitize.js';
import { recordAudit } from '../utils/audit.js';
import { logger } from '../config/logger.js';
import { sendMail, isEmailConfigured } from '../integrations/email/transport.js';
import { doseReminderTemplate } from '../integrations/email/templates.js';

/**
 * Notification logic.
 *
 * Two distinct surfaces live here:
 *   • System-facing  — `notifyDose()` is called by the scheduler to turn a
 *     generated dose into a stored notification, delivered by email when SMTP
 *     is configured (otherwise an in-app SYSTEM entry). It is deliberately
 *     NON-throwing: a notification failure must never abort dose generation.
 *   • User-facing    — list / unread count / mark read / delete, all scoped to
 *     the authenticated user.
 *
 * The `type` field records the channel actually used (EMAIL vs SYSTEM); the
 * in-app feed lists every notification regardless of channel.
 */
export const notificationService = {
  // ─── System-facing ────────────────────────────────────────────

  /**
   * Create (and deliver) a reminder notification for a freshly generated dose.
   * @param {object} p
   * @param {{ id: string, fullName: string, email: string }} p.user
   * @param {{ id: string, name: string, dosage?: string }} p.medicine
   * @param {{ id: string, scheduledFor: Date }} p.dose  the ReminderHistory row
   * @returns {Promise<object|null>} the created notification (or null on failure)
   */
  async notifyDose({ user, medicine, dose }) {
    try {
      const emailEnabled = isEmailConfigured();
      const channel = emailEnabled ? 'EMAIL' : 'SYSTEM';

      const title = `Time for ${medicine.name}`;
      const message = medicine.dosage
        ? `Take ${medicine.name} (${medicine.dosage}) now.`
        : `Take ${medicine.name} now.`;

      // Persist first as PENDING so a delivery crash still leaves a record.
      const notification = await notificationRepository.create({
        userId: user.id,
        type: channel,
        title,
        message,
        status: 'PENDING',
        reminderHistoryId: dose.id,
      });

      // Attempt email delivery; an in-app SYSTEM entry is "delivered" on create.
      let status = 'SENT';
      if (channel === 'EMAIL') {
        const { subject, html } = doseReminderTemplate({
          userName: user.fullName,
          medicine,
          scheduledFor: dose.scheduledFor,
        });
        const result = await sendMail({ to: user.email, subject, html });
        status = result.sent ? 'SENT' : 'FAILED';
      }

      return await notificationRepository.updateById(notification.id, {
        status,
        sentAt: status === 'SENT' ? new Date() : null,
      });
    } catch (err) {
      // Swallow — the scheduler must keep generating doses for other users.
      logger.error({ err, userId: user?.id, doseId: dose?.id }, 'Failed to create dose notification');
      return null;
    }
  },

  // ─── User-facing ──────────────────────────────────────────────

  async list(userId, query) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const { items, total } = await notificationRepository.findManyByUser({
      userId,
      unreadOnly: query.unreadOnly,
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      notifications: items.map(toPublicNotification),
      meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  },

  async unreadCount(userId) {
    const count = await notificationRepository.countUnread(userId);
    return { count };
  },

  async markRead(userId, id) {
    const existing = await notificationRepository.findByIdForUser(id, userId);
    if (!existing) throw AppError.notFound('Notification not found');

    // Idempotent: re-marking an already-read item is a no-op.
    if (existing.readAt) return toPublicNotification(existing);

    const updated = await notificationRepository.updateById(id, {
      status: 'READ',
      readAt: new Date(),
    });
    return toPublicNotification(updated);
  },

  async markAllRead(userId) {
    const { count } = await notificationRepository.markAllRead(userId, new Date());
    return { updated: count };
  },

  async remove(userId, id) {
    const existing = await notificationRepository.findByIdForUser(id, userId);
    if (!existing) throw AppError.notFound('Notification not found');

    await notificationRepository.deleteById(id);
    await recordAudit({
      actorId: userId,
      action: 'NOTIFICATION_DELETED',
      entity: 'Notification',
      entityId: id,
    });
    return { message: 'Notification deleted' };
  },
};
