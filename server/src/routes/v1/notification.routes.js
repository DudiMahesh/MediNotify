import { Router } from 'express';
import { notificationController } from '../../controllers/notification.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import {
  listNotificationQuerySchema,
  notificationIdParamSchema,
} from '../../validators/notification.validators.js';

const router = Router();

// Every route operates on the authenticated user's own notifications.
router.use(authenticate);

// Specific paths BEFORE '/:id' so they're never captured as an id.
router.get('/unread-count', notificationController.unreadCount);
router.patch('/read-all', notificationController.markAllRead);

router.get('/', validate({ query: listNotificationQuerySchema }), notificationController.list);
router.patch(
  '/:id/read',
  validate({ params: notificationIdParamSchema }),
  notificationController.markRead
);
router.delete(
  '/:id',
  validate({ params: notificationIdParamSchema }),
  notificationController.remove
);

export default router;
