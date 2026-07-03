import { prisma } from '../config/prisma.js';

/** Always pull the category relation so responses can show its name. */
const withCategory = { category: true };

/**
 * Medicine data access. Every query is scoped to a user (ownership) and excludes
 * soft-deleted rows (deletedAt set) unless explicitly asked otherwise.
 */
export const medicineRepository = {
  /**
   * Paginated, filtered list of a user's medicines.
   * @param {object} p
   * @param {string} p.userId
   * @param {string} [p.search]      case-insensitive match on name
   * @param {string} [p.categoryId]  filter by category
   * @param {string} [p.frequency]   filter by MedicineFrequency
   * @param {number} p.skip
   * @param {number} p.take
   * @param {object} p.orderBy
   */
  async findManyByUser({ userId, search, categoryId, frequency, skip, take, orderBy }) {
    const where = {
      userId,
      deletedAt: null,
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(frequency ? { frequency } : {}),
    };

    // Run the page query and the total count in a single round-trip.
    const [items, total] = await prisma.$transaction([
      prisma.medicine.findMany({ where, include: withCategory, orderBy, skip, take }),
      prisma.medicine.count({ where }),
    ]);

    return { items, total };
  },

  /** Fetch a single medicine that belongs to the given user (ownership guard). */
  findByIdForUser(id, userId) {
    return prisma.medicine.findFirst({
      where: { id, userId, deletedAt: null },
      include: withCategory,
    });
  },

  create(data) {
    return prisma.medicine.create({ data, include: withCategory });
  },

  updateById(id, data) {
    return prisma.medicine.update({ where: { id }, data, include: withCategory });
  },

  /** Soft-delete: keep the row for adherence history, hide it from listings. */
  softDeleteById(id) {
    return prisma.medicine.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  },
};
