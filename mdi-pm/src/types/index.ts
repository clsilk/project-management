/** Base user type — populated from Entra token claims */
export interface User {
  id: number;
  email: string;
  displayName: string;
  roles: string[];
  isActive: boolean;
}

/** Standard API error response */
export interface ApiError {
  error: string;
}

/** Role constants */
export type Role = 'Employee' | 'Admin';

// ── Project Management Types ──────────────────────────────────────────────────

export type Priority = 'low' | 'medium' | 'high' | 'critical';

export interface Project {
  id: number;
  name: string;
  description: string | null;
  createdBy: number;
  createdAt: string;
  memberCount?: number;
  taskCount?: number;
  myRole?: ProjectRole;
}

export type ProjectRole = 'Admin' | 'Member' | 'Viewer';

export interface ProjectMember {
  userId: number;
  email: string;
  displayName: string;
  role: ProjectRole;
  joinedAt: string;
}

export interface Column {
  id: number;
  projectId: number;
  name: string;
  position: number;
  isDefault: boolean;
  tasks?: Task[];
}

export interface Task {
  id: number;
  columnId: number;
  projectId: number;
  title: string;
  description: string | null;
  assigneeId: number | null;
  assigneeDisplayName: string | null;
  assigneeEmail: string | null;
  priority: Priority;
  dueDate: string | null;
  position: number;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
  commentCount?: number;
}

export interface TaskComment {
  id: number;
  taskId: number;
  userId: number;
  userDisplayName: string;
  body: string;
  createdAt: string;
}

export interface Board {
  project: Project;
  columns: (Column & { tasks: Task[] })[];
}
