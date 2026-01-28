import prisma from '../config/database';
import { TodoistClient } from './todoist.service';
import { ConflictError } from '../utils/errors';

export class SyncService {
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAY_MS = 1000;

  async syncProjectToTodoist(userId: string, projectId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    // Skip if Todoist not connected
    if (!user?.todoistToken) {
      return null;
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      return null;
    }

    const todoistClient = new TodoistClient(user.todoistToken);
    
    try {
      let todoistProject;

      if (project.todoistId) {
        // Update existing Todoist project
        todoistProject = await todoistClient.updateProject(
          project.todoistId,
          project.name,
          project.color || undefined
        );
      } else {
        // Create new Todoist project
        todoistProject = await todoistClient.createProject(
          project.name,
          project.color || undefined
        );
      }

      // Update local project with Todoist ID and sync status
      const updatedProject = await prisma.project.update({
        where: { id: projectId },
        data: {
          todoistId: todoistProject.id,
          syncStatus: 'SYNCED',
          lastSyncedAt: new Date(),
        },
      });

      // Log successful sync
      await this.logSync(
        userId,
        'project',
        projectId,
        project.todoistId ? 'UPDATE' : 'CREATE',
        'SUCCESS'
      );

      return updatedProject;
    } catch (error) {
      // Mark as failed and log
      await prisma.project.update({
        where: { id: projectId },
        data: { syncStatus: 'FAILED' },
      });

      await this.logSync(
        userId,
        'project',
        projectId,
        project.todoistId ? 'UPDATE' : 'CREATE',
        'FAILED',
        error instanceof Error ? error.message : 'Unknown error'
      );

      console.error('Error syncing project to Todoist:', error);
      return null;
    }
  }

  async syncTaskToTodoist(userId: string, taskId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    // Skip if Todoist not connected
    if (!user?.todoistToken) {
      return null;
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: true,
      },
    });

    if (!task) {
      return null;
    }

    // Project must be synced first
    if (!task.project.todoistId) {
      await this.syncProjectToTodoist(userId, task.projectId);
      
      // Refetch project
      const updatedProject = await prisma.project.findUnique({
        where: { id: task.projectId },
      });

      if (!updatedProject?.todoistId) {
        console.error('Cannot sync task: project not synced to Todoist');
        return null;
      }
    }

    const todoistClient = new TodoistClient(user.todoistToken);
    const project = await prisma.project.findUnique({
      where: { id: task.projectId },
    });

    if (!project?.todoistId) {
      return null;
    }

    try {
      let todoistTask;

      if (task.todoistId) {
        // Update existing Todoist task
        todoistTask = await todoistClient.updateTask(
          task.todoistId,
          task.title,
          task.description || undefined
        );

        // Handle completion status
        if (task.isCompleted) {
          await todoistClient.closeTask(task.todoistId);
        } else {
          await todoistClient.reopenTask(task.todoistId);
        }
      } else {
        // Create new Todoist task
        todoistTask = await todoistClient.createTask(
          task.title,
          project.todoistId,
          task.description || undefined
        );

        if (task.isCompleted) {
          await todoistClient.closeTask(todoistTask.id);
        }
      }

      // Update local task with Todoist ID and sync status
      const updatedTask = await prisma.task.update({
        where: { id: taskId },
        data: {
          todoistId: todoistTask.id,
          syncStatus: 'SYNCED',
          lastSyncedAt: new Date(),
          externalUpdatedAt: new Date(),
        },
      });

      // Log successful sync
      await this.logSync(
        userId,
        'task',
        taskId,
        task.todoistId ? 'UPDATE' : 'CREATE',
        'SUCCESS'
      );

      return updatedTask;
    } catch (error) {
      // Mark as failed and log
      await prisma.task.update({
        where: { id: taskId },
        data: { syncStatus: 'FAILED' },
      });

      await this.logSync(
        userId,
        'task',
        taskId,
        task.todoistId ? 'UPDATE' : 'CREATE',
        'FAILED',
        error instanceof Error ? error.message : 'Unknown error'
      );

      console.error('Error syncing task to Todoist:', error);
      return null;
    }
  }

  async detectAndResolveConflicts(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user?.todoistToken) {
      return { message: 'Todoist not connected' };
    }

    const todoistClient = new TodoistClient(user.todoistToken);
    const conflicts: any[] = [];

    // Get all synced tasks
    const localTasks = await prisma.task.findMany({
      where: {
        userId,
        todoistId: { not: null },
      },
    });

    for (const localTask of localTasks) {
      if (!localTask.todoistId) continue;

      try {
        const todoistTask = await todoistClient.getTask(localTask.todoistId);
        
        const externalUpdateTime = todoistTask.updated_at
          ? new Date(todoistTask.updated_at)
          : new Date(todoistTask.created_at);
        
        const localUpdateTime = localTask.localUpdatedAt;
        const lastSyncTime = localTask.lastSyncedAt || new Date(0);

        // Check if both local and external were updated after last sync
        const localChangedAfterSync = localUpdateTime > lastSyncTime;
        const externalChangedAfterSync = externalUpdateTime > lastSyncTime;

        if (localChangedAfterSync && externalChangedAfterSync) {
          // Conflict detected
          conflicts.push({
            taskId: localTask.id,
            localData: {
              title: localTask.title,
              description: localTask.description,
              isCompleted: localTask.isCompleted,
              updatedAt: localTask.localUpdatedAt,
            },
            externalData: {
              title: todoistTask.content,
              description: todoistTask.description,
              isCompleted: todoistTask.is_completed,
              updatedAt: externalUpdateTime,
            },
          });

          // Mark as conflict
          await prisma.task.update({
            where: { id: localTask.id },
            data: { syncStatus: 'CONFLICT' },
          });
        } else if (externalChangedAfterSync) {
          // External changes only - pull them
          await prisma.task.update({
            where: { id: localTask.id },
            data: {
              title: todoistTask.content,
              description: todoistTask.description,
              isCompleted: todoistTask.is_completed,
              externalUpdatedAt: externalUpdateTime,
              syncStatus: 'SYNCED',
              lastSyncedAt: new Date(),
            },
          });
        } else if (localChangedAfterSync) {
          // Local changes only - push them
          await this.syncTaskToTodoist(userId, localTask.id);
        }
      } catch (error) {
        console.error(`Error checking task ${localTask.id}:`, error);
      }
    }

    return {
      conflictsDetected: conflicts.length,
      conflicts,
    };
  }

  async resolveConflict(
    userId: string,
    taskId: string,
    resolution: 'local' | 'external'
  ) {
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        userId,
        syncStatus: 'CONFLICT',
      },
    });

    if (!task) {
      throw new ConflictError('No conflict found for this task');
    }

    if (!task.todoistId) {
      throw new ConflictError('Task not synced with Todoist');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user?.todoistToken) {
      throw new ConflictError('Todoist not connected');
    }

    const todoistClient = new TodoistClient(user.todoistToken);

    if (resolution === 'local') {
      // Keep local version, push to Todoist
      await this.syncTaskToTodoist(userId, taskId);
    } else {
      // Keep external version, pull from Todoist
      const todoistTask = await todoistClient.getTask(task.todoistId);
      
      await prisma.task.update({
        where: { id: taskId },
        data: {
          title: todoistTask.content,
          description: todoistTask.description,
          isCompleted: todoistTask.is_completed,
          externalUpdatedAt: todoistTask.updated_at
            ? new Date(todoistTask.updated_at)
            : new Date(todoistTask.created_at),
          syncStatus: 'SYNCED',
          lastSyncedAt: new Date(),
        },
      });
    }

    return { message: 'Conflict resolved successfully' };
  }

  async retryFailedSyncs(userId: string) {
    // Retry failed projects
    const failedProjects = await prisma.project.findMany({
      where: {
        userId,
        syncStatus: 'FAILED',
      },
    });

    for (const project of failedProjects) {
      await this.syncProjectToTodoist(userId, project.id);
    }

    // Retry failed tasks
    const failedTasks = await prisma.task.findMany({
      where: {
        userId,
        syncStatus: 'FAILED',
      },
    });

    for (const task of failedTasks) {
      await this.syncTaskToTodoist(userId, task.id);
    }

    return {
      retriedProjects: failedProjects.length,
      retriedTasks: failedTasks.length,
    };
  }

  private async logSync(
    userId: string,
    entityType: 'project' | 'task',
    entityId: string,
    operation: 'CREATE' | 'UPDATE' | 'DELETE',
    status: 'SUCCESS' | 'FAILED' | 'RETRYING',
    errorMessage?: string
  ) {
    await prisma.syncLog.create({
      data: {
        userId,
        entityType,
        entityId,
        operation,
        status,
        errorMessage,
      },
    });
  }

  async getSyncLogs(userId: string, limit: number = 50) {
    return prisma.syncLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
