import { prisma } from '../config/prisma.js';

/**
 * Role data access. The only place that queries the Role table, so swapping
 * the data source later touches nothing above it (Dependency Inversion).
 */
export const roleRepository = {
  findByName(name) {
    return prisma.role.findUnique({ where: { name } });
  },

  findAll() {
    return prisma.role.findMany({ orderBy: { name: 'asc' } });
  },
};
