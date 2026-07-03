import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import categoryRoutes from './category.routes.js';
import medicineRoutes from './medicine.routes.js';
import reminderRoutes from './reminder.routes.js';
import notificationRoutes from './notification.routes.js';
import prescriptionRoutes from './prescription.routes.js';
import adminRoutes from './admin.routes.js';
import aiRoutes from './ai.routes.js';
import reportRoutes from './report.routes.js';

/**
 * API v1 root router. Every feature router mounts here, keeping a single
 * place that documents the full surface of the versioned API.
 */
const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/medicines', medicineRoutes);
router.use('/reminders', reminderRoutes); // includes /reminders/doses
router.use('/notifications', notificationRoutes);
router.use('/prescriptions', prescriptionRoutes);
router.use('/admin', adminRoutes);
router.use('/ai', aiRoutes);
router.use('/reports', reportRoutes);

export default router;
