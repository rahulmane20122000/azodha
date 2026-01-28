import prisma from '../config/database';
import { TodoistClient } from './todoist.service';
import { CreateProjectDTO, UpdateProjectDTO } from '../types';
import { NotFoundError, ValidationError } from '../utils/errors';
import { SyncService } from './sync.service';

export class ProjectService {
  private syncService: SyncService;

  constructor() {
    this.syncService = new SyncService();
  }

  async createProject(userId: string, data: CreateProjectDTO) {
    // Create local project
    const project = await prisma.project.create({
      data: {
        userId,
        name: data.name,
        color: data.color,
        syncStatus: 'PENDING',
      },
    });

    // Sync to Todoist if connected
    await this.syncService.syncProjectToTodoist(userId, project.id);

    return project;
  }

  async getProjects(userId: string) {
    const projects = await prisma.project.findMany({
      where: { userId },
      include: {
        tasks: {
          select: {
            id: true,
            title: true,
            isCompleted: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return projects;
  }

  async getProjectById(userId: string, projectId: string) {
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        userId,
      },
      include: {
        tasks: true,
      },
    });

    if (!project) {
      throw new NotFoundError('Project not found');
    }

    return project;
  }

  async updateProject(
    userId: string,
    projectId: string,
    data: UpdateProjectDTO
  ) {
    // Check if project exists and belongs to user
    const existingProject = await prisma.project.findFirst({
      where: {
        id: projectId,
        userId,
      },
    });

    if (!existingProject) {
      throw new NotFoundError('Project not found');
    }

    // Update local project
    const project = await prisma.project.update({
      where: { id: projectId },
      data: {
        ...data,
        syncStatus: 'PENDING',
      },
    });

    // Sync to Todoist if connected
    await this.syncService.syncProjectToTodoist(userId, project.id);

    return project;
  }

  async deleteProject(userId: string, projectId: string) {
    // Check if project exists and belongs to user
    const existingProject = await prisma.project.findFirst({
      where: {
        id: projectId,
        userId,
      },
    });

    if (!existingProject) {
      throw new NotFoundError('Project not found');
    }

    // Delete from Todoist if synced
    if (existingProject.todoistId) {
      try {
        const user = await prisma.user.findUnique({
          where: { id: userId },
        });

        if (user?.todoistToken) {
          const todoistClient = new TodoistClient(user.todoistToken);
          await todoistClient.deleteProject(existingProject.todoistId);
        }
      } catch (error) {
        console.error('Error deleting project from Todoist:', error);
        // Continue with local deletion even if Todoist deletion fails
      }
    }

    // Delete local project (cascade will delete tasks)
    await prisma.project.delete({
      where: { id: projectId },
    });

    return { message: 'Project deleted successfully' };
  }

  async bulkSyncProjects(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user?.todoistToken) {
      throw new ValidationError('Todoist not connected');
    }

    const todoistClient = new TodoistClient(user.todoistToken);
    const todoistProjects = await todoistClient.getProjects();

    const syncResults = [];

    for (const todoistProject of todoistProjects) {
      try {
        // Check if project already exists
        let localProject = await prisma.project.findFirst({
          where: {
            userId,
            todoistId: todoistProject.id,
          },
        });

        if (!localProject) {
          // Create new local project
          localProject = await prisma.project.create({
            data: {
              userId,
              name: todoistProject.name,
              color: todoistProject.color,
              todoistId: todoistProject.id,
              syncStatus: 'SYNCED',
              lastSyncedAt: new Date(),
            },
          });

          syncResults.push({
            action: 'created',
            project: localProject,
          });
        } else {
          // Update existing project
          localProject = await prisma.project.update({
            where: { id: localProject.id },
            data: {
              name: todoistProject.name,
              color: todoistProject.color,
              syncStatus: 'SYNCED',
              lastSyncedAt: new Date(),
            },
          });

          syncResults.push({
            action: 'updated',
            project: localProject,
          });
        }
      } catch (error) {
        console.error(`Error syncing project ${todoistProject.id}:`, error);
        syncResults.push({
          action: 'failed',
          projectId: todoistProject.id,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return {
      totalSynced: syncResults.length,
      results: syncResults,
    };
  }
}
