import { Router } from 'express';
import { medicineController } from '../../controllers/medicine.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import {
  createMedicineSchema,
  updateMedicineSchema,
  listMedicineQuerySchema,
  medicineIdParamSchema,
} from '../../validators/medicine.validators.js';

const router = Router();

// Every route operates on the authenticated user's own medicines.
router.use(authenticate);

router.get('/', validate({ query: listMedicineQuerySchema }), medicineController.list);
router.post('/', validate({ body: createMedicineSchema }), medicineController.create);

router.get('/:id', validate({ params: medicineIdParamSchema }), medicineController.getById);
router.patch(
  '/:id',
  validate({ params: medicineIdParamSchema, body: updateMedicineSchema }),
  medicineController.update
);
router.delete('/:id', validate({ params: medicineIdParamSchema }), medicineController.remove);

export default router;
