import { prisma } from '../config/prisma.js';

export class ReportService {
  async generateAdherenceCSV(userId) {
    // Get all reminder history for this user
    const history = await prisma.reminderHistory.findMany({
      where: { userId },
      include: {
        medicine: { select: { name: true, dosage: true } }
      },
      orderBy: { scheduledFor: 'desc' }
    });

    // CSV Header
    let csv = 'Medicine,Dosage,Scheduled For,Status,Responded At\n';

    // CSV Rows
    for (const record of history) {
      const medName = `"${record.medicine.name.replace(/"/g, '""')}"`;
      const dosage = `"${record.medicine.dosage.replace(/"/g, '""')}"`;
      const scheduled = record.scheduledFor.toISOString();
      const status = record.status;
      const responded = record.respondedAt ? record.respondedAt.toISOString() : '';

      csv += `${medName},${dosage},${scheduled},${status},${responded}\n`;
    }

    return csv;
  }

  async createReportRecord(userId, data) {
    return prisma.report.create({
      data: {
        userId,
        type: data.type,
        format: data.format,
        title: data.title,
        fileUrl: data.fileUrl,
        periodStart: data.periodStart,
        periodEnd: data.periodEnd
      }
    });
  }

  async listReports(userId) {
    return prisma.report.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });
  }
}

export const reportService = new ReportService();
