import { reportService } from '../services/report.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const reportController = {
  generateAdherenceCSV: asyncHandler(async (req, res) => {
    const csvString = await reportService.generateAdherenceCSV(req.user.id);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="adherence_report_${new Date().toISOString().split('T')[0]}.csv"`);
    
    return res.send(csvString);
  }),

  createReportRecord: asyncHandler(async (req, res) => {
    const report = await reportService.createReportRecord(req.user.id, req.body);
    return sendSuccess(res, { data: { report }, message: 'Report record created' });
  }),

  listReports: asyncHandler(async (req, res) => {
    const reports = await reportService.listReports(req.user.id);
    return sendSuccess(res, { data: { reports }, message: 'Reports retrieved' });
  })
};
