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
  lockType?: 'pin' | 'biometric' | 'none';
  pin?: string;
  biometricCredentialId?: string;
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
  estimatedMinutes?: number;
  energyLevel?: 'high' | 'medium' | 'low';
  dependencies?: string[];
  postponeCount?: number;
  scheduledDate?: string;
  scheduledSlot?: string;
  focusMinutesLogged?: number;
  completedAt?: string | null;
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
  workspaceMode?: 'team' | 'personal';
  workspaceRole?: 'Owner' | 'Admin' | 'Editor' | 'Viewer';
  hasExternalTeam?: boolean;
  sharedTeamName?: string | null;
  sharedTeamRole?: 'Owner' | 'Admin' | 'Editor' | 'Viewer' | null;
  canEditWorkspace?: boolean;
  canManageTeam?: boolean;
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
  link?: string;
  isRead: boolean;
  createdAt: string;
}
