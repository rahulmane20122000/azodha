import { Response } from 'express';
import { TaskService } from '../services/task.service';
import { asyncHandler } from '../utils/asyncHandler';
import { ValidationError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';

export class TaskController {
  private taskService: TaskService;

  constructor() {
    this.taskService = new TaskService();
  }

  createTask = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { projectId, title, description } = req.body;
    const userId = req.user!.userId;

    if (!projectId || !title) {
      throw new ValidationError('Project ID and title are required');
    }

    const result = await this.taskService.createTask(userId, {
      projectId,
      title,
      description,
    });

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: result,
    });
  });

  getTasks = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.userId;
    const projectId = req.query.projectId as string | undefined;

    const result = await this.taskService.getTasks(userId, projectId);

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  getTaskById = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.userId;
    const { id } = req.params;

    const result = await this.taskService.getTaskById(userId, id);

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  updateTask = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { title, description, isCompleted } = req.body;
    const userId = req.user!.userId;
    const { id } = req.params;

    const result = await this.taskService.updateTask(userId, id, {
      title,
      description,
      isCompleted,
    });

    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      data: result,
    });
  });

  deleteTask = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.userId;
    const { id } = req.params;

    const result = await this.taskService.deleteTask(userId, id);

    res.status(200).json({
      success: true,
      message: result.message,
    });
  });

  bulkSyncTasks = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.userId;
    const projectId = req.query.projectId as string | undefined;

    const result = await this.taskService.bulkSyncTasks(userId, projectId);

    res.status(200).json({
      success: true,
      message: 'Tasks synced successfully',
      data: result,
    });
  });
}
