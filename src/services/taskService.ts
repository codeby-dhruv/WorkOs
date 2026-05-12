import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { compressImageForFirestore } from '../lib/image';
import type { Subtask, Task, TaskStatus, UserProfile } from '../types';
import { calculateProgress } from '../utils/tasks';

export function subscribeTasks(callback: (_tasks: Task[]) => void) {
  const taskQuery = query(collection(db, 'tasks'), orderBy('updatedAt', 'desc'), limit(120));
  return onSnapshot(
    taskQuery,
    (snapshot) => {
      callback(
        snapshot.docs.map((item) => ({
          ...(item.data() as Omit<Task, 'taskId'>),
          taskId: item.id
        }))
      );
    },
    (error) => {
      console.error('Task listener failed', error);
      callback([]);
    }
  );
}

export function subscribeUsers(callback: (_users: UserProfile[]) => void) {
  return onSnapshot(
    query(collection(db, 'users'), orderBy('updatedAt', 'desc')),
    (snapshot) => {
      callback(snapshot.docs.map((item) => item.data() as UserProfile));
    },
    (error) => {
      console.error('User listener failed', error);
      callback([]);
    }
  );
}

interface TaskInput {
  title: string;
  description: string;
  subtasks: Subtask[];
  image?: File;
}

export async function createTask(input: TaskInput, owner: UserProfile) {
  let imageUrl = '';

  if (input.image) {
    imageUrl = await compressImageForFirestore(input.image);
  }

  return addDoc(collection(db, 'tasks'), {
    userId: owner.uid,
    username: owner.name,
    profileImage: owner.profileImage || '',
    title: input.title.trim(),
    description: input.description.trim(),
    imageUrl,
    status: 'pending' satisfies TaskStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    subtasks: input.subtasks,
    completedPercentage: calculateProgress(input.subtasks)
  });
}

export async function updateTask(
  taskId: string,
  input: Pick<TaskInput, 'title' | 'description' | 'subtasks'>
) {
  return updateDoc(doc(db, 'tasks', taskId), {
    title: input.title.trim(),
    description: input.description.trim(),
    subtasks: input.subtasks,
    completedPercentage: calculateProgress(input.subtasks),
    updatedAt: serverTimestamp()
  });
}

export async function updateTaskStatus(taskId: string, status: TaskStatus) {
  return updateDoc(doc(db, 'tasks', taskId), {
    status,
    updatedAt: serverTimestamp()
  });
}

export async function updateTaskSubtasks(taskId: string, subtasks: Subtask[]) {
  return updateDoc(doc(db, 'tasks', taskId), {
    subtasks,
    completedPercentage: calculateProgress(subtasks),
    updatedAt: serverTimestamp()
  });
}

export async function removeTask(taskId: string) {
  return deleteDoc(doc(db, 'tasks', taskId));
}
