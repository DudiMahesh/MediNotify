import { prisma } from '../config/prisma.js';

/**
 * Medicine-category data access. Categories are a small, shared reference table
 * (managed by admins, read by everyone), so no soft delete is needed here.
 */
export const categoryRepository = {
  findAll() {
    return prisma.medicineCategory.findMany({ orderBy: { name: 'asc' } });
  },

  findById(id) {
    return prisma.medicineCategory.findUnique({ where: { id } });
  },

  findByName(name) {
    return prisma.medicineCategory.findUnique({ where: { name } });
  },

  create(data) {
    return prisma.medicineCategory.create({ data });
  },

  updateById(id, data) {
    return prisma.medicineCategory.update({ where: { id }, data });
  },

  deleteById(id) {
    // onDelete: SetNull on Medicine.categoryId — medicines survive, lose the tag.
    return prisma.medicineCategory.delete({ where: { id } });
  },

  /** Number of medicines currently tagged with this category (for admin context). */
  countMedicines(id) {
    return prisma.medicine.count({ where: { categoryId: id, deletedAt: null } });
  },
};
