import { Router } from 'express';
import { aiController } from '../../controllers/ai.controller.js';
import { authenticate } from '../../middleware/authenticate.js';

const router = Router();

// Secure all AI routes
router.use(authenticate);

router.get('/history', aiController.getHistory);
router.post('/chat', aiController.sendMessage);

export default router;
