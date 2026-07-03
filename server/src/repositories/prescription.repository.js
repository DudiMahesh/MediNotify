import { prisma } from '../config/prisma.js';

// Count linked medicines so listings can show "used by N medicines".
const withMedicineCount = { _count: { select: { medicines: true } } };

/**
 * Prescription data access. Scoped to a user; soft-deleted (deletedAt) rows are
 * hidden from normal queries so history/links survive a delete.
 */
export const prescriptionRepository = {
  /**
   * Paginated list of a user's prescriptions, newest first.
   * @param {object} p
   * @param {string} p.userId
   * @param {string} [p.search]  case-insensitive match on title
   * @param {number} p.skip
   * @param {number} p.take
   */
  async findManyByUser({ userId, search, skip, take }) {
    const where = {
      userId,
      deletedAt: null,
      ...(search ? { title: { contains: search, mode: 'insensitive' } } : {}),
    };

    const [items, total] = await prisma.$transaction([
      prisma.prescription.findMany({
        where,
        include: withMedicineCount,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.prescription.count({ where }),
    ]);

    return { items, total };
  },

  findByIdForUser(id, userId) {
    return prisma.prescription.findFirst({
      where: { id, userId, deletedAt: null },
      include: withMedicineCount,
    });
  },

  create(data) {
    return prisma.prescription.create({ data, include: withMedicineCount });
  },

  updateById(id, data) {
    return prisma.prescription.update({ where: { id }, data, include: withMedicineCount });
  },

  /** Soft-delete: keep the row (linked medicines SetNull) and hide it. */
  softDeleteById(id) {
    return prisma.prescription.update({ where: { id }, data: { deletedAt: new Date() } });
  },
};
