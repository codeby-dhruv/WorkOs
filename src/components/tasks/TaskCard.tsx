import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock3, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { removeTask, updateTaskStatus, updateTaskSubtasks } from '../../services/taskService';
import type { Task } from '../../types';
import { clockTime, relativeTime, taskDay } from '../../utils/date';
import { TaskModal } from './TaskModal';

export function TaskCard({
  task,
  isOwner,
  onStatusChanged
}: {
  task: Task;
  isOwner: boolean;
  onStatusChanged?: (status: Task['status']) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busyAction, setBusyAction] = useState<'status' | 'delete' | null>(null);

  const handleStatus = async () => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    setBusyAction('status');
    try {
      await updateTaskStatus(task.taskId, nextStatus);
      setMenuOpen(false);
      onStatusChanged?.(nextStatus);
      toast.success(task.status === 'completed' ? 'Marked in progress' : 'Marked completed');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to update task');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelete = async () => {
    setBusyAction('delete');
    try {
      await removeTask(task.taskId);
      setMenuOpen(false);
      toast.success('Task deleted');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to delete task');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubtaskToggle = async (subtaskId: string, completed: boolean) => {
    if (!isOwner) return;

    const nextSubtasks = task.subtasks.map((subtask) =>
      subtask.id === subtaskId ? { ...subtask, completed } : subtask
    );

    try {
      await updateTaskSubtasks(task.taskId, nextSubtasks);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to update checklist');
    }
  };

  return (
    <>
      {menuOpen && (
        <button
          className="fixed inset-0 z-30 cursor-default"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <motion.article
        layout
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        className={`glass-panel relative overflow-visible rounded-[1.35rem] sm:rounded-3xl ${menuOpen ? 'z-40' : ''}`}
      >
        <div className="rounded-[1.35rem] p-3 sm:rounded-3xl sm:p-5">
          <div className="min-w-0">
            <div className="flex items-start gap-3">
              <img
                src={task.profileImage || `https://api.dicebear.com/9.x/initials/svg?seed=${task.username}`}
                alt=""
                className="h-11 w-11 shrink-0 rounded-full object-cover sm:h-12 sm:w-12"
                loading="lazy"
              />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-bold sm:text-base">{task.username}</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {taskDay(task.createdAt)} at {clockTime(task.createdAt)} - {relativeTime(task.updatedAt)}
                </p>
              </div>
              <div className="relative flex shrink-0 items-start gap-1">
                  <span
                    className={`inline-flex max-w-[7.5rem] truncate rounded-full px-3 py-1 text-xs font-bold sm:max-w-none ${
                      task.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300'
                    }`}
                  >
                    {task.status === 'completed' ? 'Completed' : 'In Progress...'}
                  </span>
                  {isOwner && (
                    <button
                      type="button"
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition focus:outline-none focus:ring-2 focus:ring-chat-mint/60 ${
                        menuOpen
                          ? 'border-chat-mint bg-chat-mint/15 text-chat-teal dark:text-chat-mint'
                          : 'border-zinc-200 bg-white/80 text-zinc-600 hover:bg-zinc-100 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300 dark:hover:bg-white/10'
                      }`}
                      onClick={(event) => {
                        event.stopPropagation();
                        setMenuOpen((open) => !open);
                      }}
                      aria-label="Task actions"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  )}
                  <AnimatePresence>
                    {menuOpen && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: -4 }}
                        className="absolute right-0 top-11 z-50 w-56 rounded-2xl border border-zinc-200 bg-white p-2 shadow-xl dark:border-white/10 dark:bg-zinc-900"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={busyAction === 'status'}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-zinc-100 disabled:opacity-60 dark:hover:bg-white/10"
                          onClick={handleStatus}
                        >
                          {task.status === 'completed' ? <Clock3 className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                          Mark {task.status === 'completed' ? 'In Progress' : 'Completed'}
                        </button>
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-zinc-100 dark:hover:bg-white/10"
                          onClick={() => {
                            setMenuOpen(false);
                            setEditing(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                          Edit task
                        </button>
                        <button
                          type="button"
                          disabled={busyAction === 'delete'}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:hover:bg-rose-500/10"
                          onClick={handleDelete}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete task
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
              </div>
            </div>

              <div className="mt-4 rounded-[1.15rem] bg-chat-soft/80 p-4 text-chat-ink dark:bg-chat-teal/24 dark:text-zinc-50 sm:rounded-[1.35rem]">
                <h4 className="text-base font-bold">{task.title}</h4>
                {task.description && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 opacity-80">{task.description}</p>}
              </div>

              {task.imageUrl && (
                <img
                  src={task.imageUrl}
                  alt={task.title}
                  className="mt-3 max-h-96 w-full rounded-[1.15rem] object-cover sm:rounded-3xl"
                  loading="lazy"
                />
              )}

              {task.subtasks.length > 0 && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    <span>Subtasks</span>
                    <span>{task.completedPercentage}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-200 dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-chat-mint transition-all"
                      style={{ width: `${task.completedPercentage}%` }}
                    />
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {task.subtasks.map((subtask) => (
                      <label
                        key={subtask.id}
                        className={`flex items-center gap-2 rounded-2xl bg-white/55 px-3 py-2 text-sm dark:bg-white/5 ${
                          isOwner ? 'cursor-pointer' : 'cursor-default'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={subtask.completed}
                          disabled={!isOwner}
                          onChange={(event) => handleSubtaskToggle(subtask.id, event.target.checked)}
                          className="sr-only"
                        />
                        <span className={`flex h-5 w-5 items-center justify-center rounded-full border transition ${
                          subtask.completed
                            ? 'border-chat-mint bg-chat-mint text-white'
                            : 'border-zinc-300 dark:border-white/20'
                        }`}>
                          {subtask.completed && <Check className="h-3 w-3" />}
                        </span>
                        <span className={subtask.completed ? 'text-zinc-400 line-through' : ''}>{subtask.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
          </div>
        </div>
      </motion.article>
      <TaskModal task={task} open={editing} onClose={() => setEditing(false)} />
    </>
  );
}
