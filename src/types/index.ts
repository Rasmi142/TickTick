export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending' | 'in-progress' | 'completed';

export interface Category {
  id: string;
  _id?: string;
  userId?: string;
  categoryName: string;
  name?: string;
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
  assignedMembers?: string;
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
