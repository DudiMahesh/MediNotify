import { Router } from 'express';
import { categoryController } from '../../controllers/category.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../constants/roles.js';
import {
  createCategorySchema,
  updateCategorySchema,
  categoryIdParamSchema,
} from '../../validators/category.validators.js';

const router = Router();

// All category routes require authentication.
router.use(authenticate);

// Reading the category list is open to any authenticated user.
router.get('/', categoryController.list);

// Mutations are admin-only.
router.post(
  '/',
  authorize(ROLES.ADMIN),
  validate({ body: createCategorySchema }),
  categoryController.create
);
router.patch(
  '/:id',
  authorize(ROLES.ADMIN),
  validate({ params: categoryIdParamSchema, body: updateCategorySchema }),
  categoryController.update
);
router.delete(
  '/:id',
  authorize(ROLES.ADMIN),
  validate({ params: categoryIdParamSchema }),
  categoryController.remove
);

export default router;
