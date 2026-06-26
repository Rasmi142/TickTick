export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending' | 'in-progress' | 'completed';

export interface Category {
  id: string;
  _id?: string;
  userId?: string;
  categoryName: string;
  name?: string;
}

export interface Note {
  id: string;
  _id?: string;
  userId: string;
  title: string;
  content: string;
  color: string;
  imageUrl?: string;
  isLocked: boolean;
  pin?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Subtask {
  id: string;
  title: string;
  isCompleted: boolean;
}

export interface Task {
  id: string;
  _id?: string;
  title: string;
  description: string;
  deadline: string; // ISO string
  priority: TaskPriority;
  categoryId?: string | Category | any;
  status: TaskStatus;
  userId: string;
  assignees?: string[];
  attachments?: string[];
  tags?: string[];
  subtasks?: Subtask[];
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  password?: string;
  role: 'user' | 'admin';
  isActive?: boolean;
  avatarUrl?: string;
  teamId?: string;
  settings?: any;
}

export interface TeamMember {
  userId: string;
  role: string;
  status?: string;
}

export interface Team {
  id: string;
  _id?: string;
  name: string;
  ownerId: string;
  members: TeamMember[];
}

export interface Notification {
  id: string;
  _id?: string;
  message: string;
  userId: string;
  taskId?: string | null;
  isRead: boolean;
  createdAt: string;
}
