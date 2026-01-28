export interface IUser {
  id: string;
  email: string;
  name?: string | null;
  todoistToken?: string | null;
  todoistUserId?: string | null;
  isConnected: boolean;
}

export interface IProject {
  id: string;
  userId: string;
  name: string;
  color?: string | null;
  todoistId?: string | null;
  syncStatus: 'PENDING' | 'SYNCED' | 'FAILED' | 'CONFLICT';
  lastSyncedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITask {
  id: string;
  userId: string;
  projectId: string;
  title: string;
  description?: string | null;
  isCompleted: boolean;
  todoistId?: string | null;
  syncStatus: 'PENDING' | 'SYNCED' | 'FAILED' | 'CONFLICT';
  lastSyncedAt?: Date | null;
  localUpdatedAt: Date;
  externalUpdatedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTaskDTO {
  projectId: string;
  title: string;
  description?: string;
}

export interface UpdateTaskDTO {
  title?: string;
  description?: string;
  isCompleted?: boolean;
}

export interface CreateProjectDTO {
  name: string;
  color?: string;
}

export interface UpdateProjectDTO {
  name?: string;
  color?: string;
}

export interface TodoistTask {
  id: string;
  project_id: string;
  content: string;
  description: string;
  is_completed: boolean;
  created_at: string;
  updated_at?: string;
}

export interface TodoistProject {
  id: string;
  name: string;
  color: string;
  parent_id?: string;
}

export interface AuthPayload {
  userId: string;
  email: string;
}
