import { Router } from 'express';
import { SyncController } from '../controllers/sync.controller';
import { authenticate } from '../middleware/auth';

const router = Router();
const syncController = new SyncController();

// All routes are protected
router.use(authenticate);

router.post('/detect-conflicts', syncController.detectConflicts);
router.post('/resolve-conflict', syncController.resolveConflict);
router.post('/retry-failed', syncController.retryFailedSyncs);
router.get('/logs', syncController.getSyncLogs);

export default router;
