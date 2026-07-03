import { prisma } from '../config/prisma.js';

/**
 * User data access. All user-table queries live here; services depend on this
 * abstraction rather than Prisma directly. Soft-deleted users (deletedAt set)
 * are excluded by default.
 */
export const userRepository = {
  findByEmail(email, { includeDeleted = false } = {}) {
    return prisma.user.findFirst({
      where: { email, ...(includeDeleted ? {} : { deletedAt: null }) },
      include: { role: true },
    });
  },

  findById(id, { includeDeleted = false } = {}) {
    return prisma.user.findFirst({
      where: { id, ...(includeDeleted ? {} : { deletedAt: null }) },
      include: { role: true },
    });
  },

  create(data) {
    return prisma.user.create({ data, include: { role: true } });
  },

  updateById(id, data) {
    return prisma.user.update({ where: { id }, data, include: { role: true } });
  },

  /** Soft-delete: mark as deleted without removing the row (auditable/restorable). */
  softDeleteById(id) {
    return prisma.user.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  },

  /** Find a user holding a still-valid (unexpired) reset-token hash. */
  findByValidResetToken(resetTokenHash) {
    return prisma.user.findFirst({
      where: {
        resetTokenHash,
        resetTokenExpiry: { gt: new Date() },
        deletedAt: null,
      },
      include: { role: true },
    });
  },
};
