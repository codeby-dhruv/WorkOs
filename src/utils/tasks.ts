import type { Subtask } from '../types';

export function calculateProgress(subtasks: Subtask[]) {
  if (!subtasks.length) return 0;
  const completed = subtasks.filter((item) => item.completed).length;
  return Math.round((completed / subtasks.length) * 100);
}

export function makeSubtask(title: string): Subtask {
  return {
    id: crypto.randomUUID(),
    title: title.trim(),
    completed: false
  };
}
