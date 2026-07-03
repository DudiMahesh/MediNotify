import { Router } from 'express';
import { prescriptionController } from '../../controllers/prescription.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { uploadSingle, uploadSingleOptional } from '../../middleware/upload.js';
import {
  createPrescriptionSchema,
  updatePrescriptionSchema,
  prescriptionIdParamSchema,
  listPrescriptionQuerySchema,
} from '../../validators/prescription.validators.js';

const router = Router();

// Every route operates on the authenticated user's own prescriptions.
router.use(authenticate);

router.get('/', validate({ query: listPrescriptionQuerySchema }), prescriptionController.list);

// Multer parses the multipart form (populating req.body) BEFORE validation.
router.post(
  '/',
  uploadSingle('image'),
  validate({ body: createPrescriptionSchema }),
  prescriptionController.create
);

router.get('/:id', validate({ params: prescriptionIdParamSchema }), prescriptionController.getById);

router.patch(
  '/:id',
  uploadSingleOptional('image'),
  validate({ params: prescriptionIdParamSchema, body: updatePrescriptionSchema }),
  prescriptionController.update
);

router.delete(
  '/:id',
  validate({ params: prescriptionIdParamSchema }),
  prescriptionController.remove
);

export default router;
