import axios, { AxiosInstance } from 'axios';
import { config } from '../config';
import { TodoistProject, TodoistTask } from '../types';

export class TodoistClient {
  private client: AxiosInstance;

  constructor(private accessToken: string) {
    this.client = axios.create({
      baseURL: config.todoist.apiUrl,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });
  }

  // Project Methods
  async getProjects(): Promise<TodoistProject[]> {
    const response = await this.client.get('/projects');
    return response.data;
  }

  async createProject(name: string, color?: string): Promise<TodoistProject> {
    const response = await this.client.post('/projects', {
      name,
      color: color || 'gray',
    });
    return response.data;
  }

  async updateProject(
    projectId: string,
    name: string,
    color?: string
  ): Promise<TodoistProject> {
    const response = await this.client.post(`/projects/${projectId}`, {
      name,
      ...(color && { color }),
    });
    return response.data;
  }

  async deleteProject(projectId: string): Promise<void> {
    await this.client.delete(`/projects/${projectId}`);
  }

  // Task Methods
  async getTasks(projectId?: string): Promise<TodoistTask[]> {
    const params = projectId ? { project_id: projectId } : {};
    const response = await this.client.get('/tasks', { params });
    return response.data;
  }

  async getTask(taskId: string): Promise<TodoistTask> {
    const response = await this.client.get(`/tasks/${taskId}`);
    return response.data;
  }

  async createTask(
    content: string,
    projectId: string,
    description?: string
  ): Promise<TodoistTask> {
    const response = await this.client.post('/tasks', {
      content,
      project_id: projectId,
      ...(description && { description }),
    });
    return response.data;
  }

  async updateTask(
    taskId: string,
    content?: string,
    description?: string
  ): Promise<TodoistTask> {
    const response = await this.client.post(`/tasks/${taskId}`, {
      ...(content && { content }),
      ...(description && { description }),
    });
    return response.data;
  }

  async closeTask(taskId: string): Promise<void> {
    await this.client.post(`/tasks/${taskId}/close`);
  }

  async reopenTask(taskId: string): Promise<void> {
    await this.client.post(`/tasks/${taskId}/reopen`);
  }

  async deleteTask(taskId: string): Promise<void> {
    await this.client.delete(`/tasks/${taskId}`);
  }
}
