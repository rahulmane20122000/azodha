import prisma from '../config/database';
import { TodoistClient } from './todoist.service';
import { CreateTaskDTO, UpdateTaskDTO } from '../types';
import { NotFoundError, ValidationError } from '../utils/errors';
import { SyncService } from './sync.service';

export class TaskService {
  private syncService: SyncService;

  constructor() {
    this.syncService = new SyncService();
  }

  async createTask(userId: string, data: CreateTaskDTO) {
    // Verify project exists and belongs to user
    const project = await prisma.project.findFirst({
      where: {
        id: data.projectId,
        userId,
      },
    });

    if (!project) {
      throw new NotFoundError('Project not found');
    }

    // Create local task
    const task = await prisma.task.create({
      data: {
        userId,
        projectId: data.projectId,
        title: data.title,
        description: data.description,
        syncStatus: 'PENDING',
      },
    });

    // Sync to Todoist if connected
    await this.syncService.syncTaskToTodoist(userId, task.id);

    return task;
  }

  async getTasks(userId: string, projectId?: string) {
    const where: any = { userId };
    
    if (projectId) {
      // Verify project belongs to user
      const project = await prisma.project.findFirst({
        where: {
          id: projectId,
          userId,
        },
      });

      if (!project) {
        throw new NotFoundError('Project not found');
      }

      where.projectId = projectId;
    }

    const tasks = await prisma.task.findMany({
      where,
      include: {
        project: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return tasks;
  }

  async getTaskById(userId: string, taskId: string) {
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        userId,
      },
      include: {
        project: true,
      },
    });

    if (!task) {
      throw new NotFoundError('Task not found');
    }

    return task;
  }

  async updateTask(userId: string, taskId: string, data: UpdateTaskDTO) {
    // Check if task exists and belongs to user
    const existingTask = await prisma.task.findFirst({
      where: {
        id: taskId,
        userId,
      },
    });

    if (!existingTask) {
      throw new NotFoundError('Task not found');
    }

    // Update local task
    const task = await prisma.task.update({
      where: { id: taskId },
      data: {
        ...data,
        syncStatus: 'PENDING',
      },
    });

    // Sync to Todoist if connected
    await this.syncService.syncTaskToTodoist(userId, task.id);

    return task;
  }

  async deleteTask(userId: string, taskId: string) {
    // Check if task exists and belongs to user
    const existingTask = await prisma.task.findFirst({
      where: {
        id: taskId,
        userId,
      },
    });

    if (!existingTask) {
      throw new NotFoundError('Task not found');
    }

    // Delete from Todoist if synced
    if (existingTask.todoistId) {
      try {
        const user = await prisma.user.findUnique({
          where: { id: userId },
        });

        if (user?.todoistToken) {
          const todoistClient = new TodoistClient(user.todoistToken);
          await todoistClient.deleteTask(existingTask.todoistId);
        }
      } catch (error) {
        console.error('Error deleting task from Todoist:', error);
        // Continue with local deletion even if Todoist deletion fails
      }
    }

    // Delete local task
    await prisma.task.delete({
      where: { id: taskId },
    });

    return { message: 'Task deleted successfully' };
  }

  async bulkSyncTasks(userId: string, projectId?: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user?.todoistToken) {
      throw new ValidationError('Todoist not connected');
    }

    // If projectId provided, verify it belongs to user
    if (projectId) {
      const project = await prisma.project.findFirst({
        where: {
          id: projectId,
          userId,
        },
      });

      if (!project) {
        throw new NotFoundError('Project not found');
      }
    }

    const todoistClient = new TodoistClient(user.todoistToken);
    
    // Get Todoist project ID if local projectId is provided
    let todoistProjectId: string | undefined;
    if (projectId) {
      const project = await prisma.project.findUnique({
        where: { id: projectId },
      });
      todoistProjectId = project?.todoistId || undefined;
    }

    const todoistTasks = await todoistClient.getTasks(todoistProjectId);
    const syncResults = [];

    for (const todoistTask of todoistTasks) {
      try {
        // Find the local project
        const localProject = await prisma.project.findFirst({
          where: {
            userId,
            todoistId: todoistTask.project_id,
          },
        });

        if (!localProject) {
          console.log(`Project not found for task ${todoistTask.id}`);
          continue;
        }

        // Check if task already exists
        let localTask = await prisma.task.findFirst({
          where: {
            userId,
            todoistId: todoistTask.id,
          },
        });

        if (!localTask) {
          // Create new local task
          localTask = await prisma.task.create({
            data: {
              userId,
              projectId: localProject.id,
              title: todoistTask.content,
              description: todoistTask.description,
              isCompleted: todoistTask.is_completed,
              todoistId: todoistTask.id,
              syncStatus: 'SYNCED',
              lastSyncedAt: new Date(),
              externalUpdatedAt: todoistTask.updated_at
                ? new Date(todoistTask.updated_at)
                : new Date(todoistTask.created_at),
            },
          });

          syncResults.push({
            action: 'created',
            task: localTask,
          });
        } else {
          // Update existing task
          localTask = await prisma.task.update({
            where: { id: localTask.id },
            data: {
              title: todoistTask.content,
              description: todoistTask.description,
              isCompleted: todoistTask.is_completed,
              syncStatus: 'SYNCED',
              lastSyncedAt: new Date(),
              externalUpdatedAt: todoistTask.updated_at
                ? new Date(todoistTask.updated_at)
                : new Date(todoistTask.created_at),
            },
          });

          syncResults.push({
            action: 'updated',
            task: localTask,
          });
        }
      } catch (error) {
        console.error(`Error syncing task ${todoistTask.id}:`, error);
        syncResults.push({
          action: 'failed',
          taskId: todoistTask.id,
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
