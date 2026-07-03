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
    if (!user) throw ApiError.notFound('User not found');

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { status }
    });

    return updatedUser;
  }
}

export const adminService = new AdminService();
