import { Router } from 'express';
import { reminderController } from '../../controllers/reminder.controller.js';
import { doseController } from '../../controllers/dose.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import {
  createReminderSchema,
  updateReminderSchema,
  reminderIdParamSchema,
  listReminderQuerySchema,
  listDoseQuerySchema,
  doseIdParamSchema,
  markDoseSchema,
  snoozeDoseSchema,
} from '../../validators/reminder.validators.js';

const router = Router();

// Every route operates on the authenticated user's own data.
router.use(authenticate);

// ─── Doses (ReminderHistory) ────────────────────────────────────
// Declared BEFORE '/:id' so "doses" is never captured as a reminder id.
router.get('/doses', validate({ query: listDoseQuerySchema }), doseController.list);
router.patch(
  '/doses/:id',
  validate({ params: doseIdParamSchema, body: markDoseSchema }),
  doseController.mark
);
router.patch(
  '/doses/:id/snooze',
  validate({ params: doseIdParamSchema, body: snoozeDoseSchema }),
  doseController.snooze
);

// ─── Reminders ──────────────────────────────────────────────────
router.get('/', validate({ query: listReminderQuerySchema }), reminderController.list);
router.post('/', validate({ body: createReminderSchema }), reminderController.create);
router.get('/:id', validate({ params: reminderIdParamSchema }), reminderController.getById);
router.patch(
  '/:id',
  validate({ params: reminderIdParamSchema, body: updateReminderSchema }),
  reminderController.update
);
router.delete('/:id', validate({ params: reminderIdParamSchema }), reminderController.remove);

export default router;
