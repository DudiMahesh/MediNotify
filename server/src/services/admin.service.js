import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

export class AdminService {
  async getSystemStats() {
    const [
      totalUsers,
      activeUsers,
      totalMedicines,
      totalPrescriptions,
      totalReminders
    ] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.user.count({ where: { status: 'ACTIVE', deletedAt: null } }),
      prisma.medicine.count({ where: { deletedAt: null } }),
      prisma.prescription.count({ where: { deletedAt: null } }),
      prisma.reminder.count()
    ]);

    return {
      users: { total: totalUsers, active: activeUsers },
      medicines: totalMedicines,
      prescriptions: totalPrescriptions,
      reminders: totalReminders
    };
  }

  async listUsers(query) {
    const { page = 1, limit = 10, search = '' } = query;
    const skip = (Number(page) - 1) * Number(limit);
    
    const where = { deletedAt: null };
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: Number(limit),
        include: { role: true },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where })
    ]);

    return { users, total };
  }

  async updateUserStatus(userId, status) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError('User not found', 404);
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { status }
    });
    return updatedUser;
  }

  async deleteUser(userId) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError('User not found', 404);
    // Soft delete
    await prisma.user.update({
      where: { id: userId },
      data: { deletedAt: new Date() }
    });
    return { deleted: true };
  }

  async listCategories() {
    const categories = await prisma.medicineCategory.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { medicines: true } } }
    });
    return categories;
  }

  async listReports() {
    const reports = await prisma.report.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { user: { select: { fullName: true, email: true } } }
    });
    return reports;
  }
}

export const adminService = new AdminService();
