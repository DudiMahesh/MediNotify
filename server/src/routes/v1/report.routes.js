import { Router } from 'express';
import { reportController } from '../../controllers/report.controller.js';
import { authenticate } from '../../middleware/authenticate.js';

const router = Router();

// Secure all report routes
router.use(authenticate);

router.get('/adherence/csv', reportController.generateAdherenceCSV);
router.post('/', reportController.createReportRecord);
router.get('/', reportController.listReports);

export default router;
