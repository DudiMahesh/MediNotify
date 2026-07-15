import { Router } from 'express';
import { adminController } from '../../controllers/admin.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';

const router = Router();

// All admin routes require authentication + ADMIN role
router.use(authenticate, authorize('ADMIN'));

router.get('/stats',                  adminController.getSystemStats);
router.get('/users',                  adminController.listUsers);
router.patch('/users/:id/status',     adminController.updateUserStatus);
router.delete('/users/:id',           adminController.deleteUser);
router.get('/categories',             adminController.listCategories);
router.get('/reports',                adminController.listReports);

export default router;

