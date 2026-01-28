import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';

const router = Router();
const authController = new AuthController();

// Public routes
router.post('/signup', authController.signup);
router.post('/login', authController.login);

// Protected routes
router.post('/connect-todoist', authenticate, authController.connectTodoist);
router.post(
  '/disconnect-todoist',
  authenticate,
  authController.disconnectTodoist
);
router.get(
  '/connection-status',
  authenticate,
  authController.getConnectionStatus
);

export default router;
