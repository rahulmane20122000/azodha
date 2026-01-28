import { Response } from 'express';
import { ProjectService } from '../services/project.service';
import { asyncHandler } from '../utils/asyncHandler';
import { ValidationError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';

export class ProjectController {
  private projectService: ProjectService;

  constructor() {
    this.projectService = new ProjectService();
  }

  createProject = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { name, color } = req.body;
    const userId = req.user!.userId;

    if (!name) {
      throw new ValidationError('Project name is required');
    }

    const result = await this.projectService.createProject(userId, {
      name,
      color,
    });

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: result,
    });
  });

  getProjects = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.userId;

    const result = await this.projectService.getProjects(userId);

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  getProjectById = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.userId;
    const { id } = req.params;

    const result = await this.projectService.getProjectById(userId, id);

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  updateProject = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { name, color } = req.body;
    const userId = req.user!.userId;
    const { id } = req.params;

    const result = await this.projectService.updateProject(userId, id, {
      name,
      color,
    });

    res.status(200).json({
      success: true,
      message: 'Project updated successfully',
      data: result,
    });
  });

  deleteProject = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.userId;
    const { id } = req.params;

    const result = await this.projectService.deleteProject(userId, id);

    res.status(200).json({
      success: true,
      message: result.message,
    });
  });

  bulkSyncProjects = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.userId;

    const result = await this.projectService.bulkSyncProjects(userId);

    res.status(200).json({
      success: true,
      message: 'Projects synced successfully',
      data: result,
    });
  });
}
