import { prisma } from '../config/prisma.js';

/**
 * Notification data access.
 *
 * A notification is one delivered (or attempted) message to a user — generated
 * by the system (e.g. a due dose) and surfaced in the in-app feed. `readAt`
 * being null means "unread". Rows are hard-deletable by their owner.
 */
export const notificationRepository = {
  create(data) {
    return prisma.notification.create({ data });
  },

  /**
   * Paginated list of a user's notifications, newest first.
   * @param {object} p
   * @param {string} p.userId
   * @param {boolean} [p.unreadOnly]  restrict to unread (readAt = null)
   * @param {number} p.skip
   * @param {number} p.take
   */
  async findManyByUser({ userId, unreadOnly, skip, take }) {
    const where = {
      userId,
      ...(unreadOnly ? { readAt: null } : {}),
    };

    const [items, total] = await prisma.$transaction([
      prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
      prisma.notification.count({ where }),
    ]);

    return { items, total };
  },

  /** Count a user's unread notifications (drives the bell badge). */
  countUnread(userId) {
    return prisma.notification.count({ where: { userId, readAt: null } });
  },

  /** Fetch one notification owned by the user (ownership guard). */
  findByIdForUser(id, userId) {
    return prisma.notification.findFirst({ where: { id, userId } });
  },

  updateById(id, data) {
    return prisma.notification.update({ where: { id }, data });
  },

  /** Mark every unread notification for a user as read. Returns the count updated. */
  markAllRead(userId, readAt) {
    return prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { status: 'READ', readAt },
    });
  },

  deleteById(id) {
    return prisma.notification.delete({ where: { id } });
  },
};
