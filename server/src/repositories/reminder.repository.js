import { prisma } from '../config/prisma.js';

// Pull a light medicine reference so responses can show the medicine name.
const withMedicine = { medicine: { select: { id: true, name: true, dosage: true, endDate: true } } };

/**
 * Reminder data access. Reminders are scoped to a user; they are NOT soft-deleted
 * (deleting a reminder cascades its history — see schema). The scheduler reads
 * due reminders through `findDue`.
 */
export const reminderRepository = {
  create(data) {
    return prisma.reminder.create({ data, include: withMedicine });
  },

  findByIdForUser(id, userId) {
    return prisma.reminder.findFirst({ where: { id, userId }, include: withMedicine });
  },

  findManyByUser({ userId, medicineId, isActive }) {
    return prisma.reminder.findMany({
      where: {
        userId,
        ...(medicineId ? { medicineId } : {}),
        ...(isActive === undefined ? {} : { isActive }),
      },
      include: withMedicine,
      orderBy: [{ isActive: 'desc' }, { timeOfDay: 'asc' }],
    });
  },

  updateById(id, data) {
    return prisma.reminder.update({ where: { id }, data, include: withMedicine });
  },

  deleteById(id) {
    return prisma.reminder.delete({ where: { id } });
  },

  /**
   * Active reminders whose nextRunAt has arrived (the cron scan's hot path).
   * Indexed by `@@index([isActive, nextRunAt])` in the schema. Also pulls the
   * owning user (email/name) so the scheduler can dispatch notifications.
   */
  findDue(now) {
    return prisma.reminder.findMany({
      where: { isActive: true, nextRunAt: { not: null, lte: now } },
      include: {
        ...withMedicine,
        user: { select: { id: true, fullName: true, email: true } },
      },
    });
  },
};
