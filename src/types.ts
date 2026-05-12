import type { Timestamp } from 'firebase/firestore';

export type TaskStatus = 'pending' | 'completed';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  profileImage?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  taskId: string;
  userId: string;
  username: string;
  profileImage?: string;
  title: string;
  description: string;
  imageUrl?: string;
  status: TaskStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  subtasks: Subtask[];
  completedPercentage: number;
}
