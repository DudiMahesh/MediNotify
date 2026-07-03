import { Router } from 'express';
import { userController } from '../../controllers/user.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { uploadSingle } from '../../middleware/upload.js';
import { updateProfileSchema, changePasswordSchema } from '../../validators/user.validators.js';

const router = Router();

// Every route here operates on the authenticated user's own account.
router.use(authenticate);

router.get('/me', userController.getProfile);
router.patch('/me', validate({ body: updateProfileSchema }), userController.updateProfile);
router.patch('/me/password', validate({ body: changePasswordSchema }), userController.changePassword);

router.post('/me/avatar', uploadSingle('image'), userController.uploadAvatar);
router.delete('/me/avatar', userController.removeAvatar);

router.delete('/me', userController.deleteAccount);

export default router;
