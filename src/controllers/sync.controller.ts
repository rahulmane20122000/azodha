import { Response } from 'express';
import { SyncService } from '../services/sync.service';
import { asyncHandler } from '../utils/asyncHandler';
import { ValidationError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';

export class SyncController {
  private syncService: SyncService;

  constructor() {
    this.syncService = new SyncService();
  }

  detectConflicts = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.userId;

    const result = await this.syncService.detectAndResolveConflicts(userId);

    res.status(200).json({
      success: true,
      message: 'Conflict detection completed',
      data: result,
    });
  });

  resolveConflict = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.userId;
    const { taskId, resolution } = req.body;

    if (!taskId || !resolution) {
      throw new ValidationError('Task ID and resolution are required');
    }

    if (resolution !== 'local' && resolution !== 'external') {
      throw new ValidationError(
        'Resolution must be either "local" or "external"'
      );
    }

    const result = await this.syncService.resolveConflict(
      userId,
      taskId,
      resolution
    );

    res.status(200).json({
      success: true,
      message: result.message,
    });
  });

  retryFailedSyncs = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.userId;

    const result = await this.syncService.retryFailedSyncs(userId);

    res.status(200).json({
      success: true,
      message: 'Failed syncs retried',
      data: result,
    });
  });

  getSyncLogs = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.userId;
    const limit = parseInt(req.query.limit as string) || 50;

    const result = await this.syncService.getSyncLogs(userId, limit);

    res.status(200).json({
      success: true,
      data: result,
    });
  });
}
