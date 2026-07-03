import { prisma } from '../config/prisma.js';

const withMedicine = { medicine: { select: { id: true, name: true, dosage: true } } };

/**
 * Dose history ("ReminderHistory") data access. Each row is one scheduled dose,
 * created by the scheduler and acted on by the user (taken / skipped / snoozed).
 */
export const reminderHistoryRepository = {
  create(data) {
    return prisma.reminderHistory.create({ data, include: withMedicine });
  },

  findByIdForUser(id, userId) {
    return prisma.reminderHistory.findFirst({ where: { id, userId }, include: withMedicine });
  },

  /**
   * List a user's doses, optionally filtered by status and a scheduledFor range.
   * @param {object} p
   * @param {string} p.userId
   * @param {string} [p.status]  DoseStatus
   * @param {Date}   [p.from]    inclusive lower bound on scheduledFor
   * @param {Date}   [p.to]      exclusive upper bound on scheduledFor
   */
  findManyByUser({ userId, status, from, to }) {
    const scheduledFor = {};
    if (from) scheduledFor.gte = from;
    if (to) scheduledFor.lt = to;

    return prisma.reminderHistory.findMany({
      where: {
        userId,
        ...(status ? { status } : {}),
        ...(from || to ? { scheduledFor } : {}),
      },
      include: withMedicine,
      orderBy: { scheduledFor: 'asc' },
    });
  },

  updateById(id, data) {
    return prisma.reminderHistory.update({ where: { id }, data, include: withMedicine });
  },
};
