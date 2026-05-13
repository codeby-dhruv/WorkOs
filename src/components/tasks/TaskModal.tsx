import { AnimatePresence, motion } from 'framer-motion';
import { ImagePlus, Loader2, Plus, Save, Trash2, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../providers/AuthProvider';
import { createTask, updateTask } from '../../services/taskService';
import type { Subtask, Task } from '../../types';
import { calculateProgress, makeSubtask } from '../../utils/tasks';

export function TaskModal({
  open,
  onClose,
  task
}: {
  open: boolean;
  onClose: () => void;
  task?: Task;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end bg-black/40 px-3 pb-3 backdrop-blur-sm sm:items-center sm:justify-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            className="glass-panel max-h-[92vh] w-full overflow-y-auto rounded-3xl p-5 sm:max-w-2xl"
          >
            <TaskForm task={task} onClose={onClose} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function TaskForm({
  task,
  onClose,
  pageMode = false
}: {
  task?: Task;
  onClose: () => void;
  pageMode?: boolean;
}) {
  const { profile } = useAuth();
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [subtasks, setSubtasks] = useState<Subtask[]>(task?.subtasks ?? []);
  const [subtaskText, setSubtaskText] = useState('');
  const [image, setImage] = useState<File | undefined>();
  const [saving, setSaving] = useState(false);
  const progress = useMemo(() => calculateProgress(subtasks), [subtasks]);

  useEffect(() => {
    setTitle(task?.title ?? '');
    setDescription(task?.description ?? '');
    setSubtasks(task?.subtasks ?? []);
    setImage(undefined);
    setSubtaskText('');
  }, [task]);

  const addSubtask = () => {
    if (!subtaskText.trim()) return;
    setSubtasks((items) => [...items, makeSubtask(subtaskText)]);
    setSubtaskText('');
  };

  const reset = () => {
    if (!task) {
      setTitle('');
      setDescription('');
      setSubtasks([]);
      setImage(undefined);
    }
    setSubtaskText('');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!profile) {
      toast.error('Please complete your profile first.');
      return;
    }
    if (!title.trim()) {
      toast.error('Task title is required.');
      return;
    }

    setSaving(true);
    try {
      if (task) {
        await updateTask(task.taskId, { title, description, subtasks });
        toast.success('Task updated');
      } else {
        await createTask({ title, description, subtasks, image }, profile);
        toast.success('Task added');
      }
      reset();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to save task');
    } finally {
      setSaving(false);
    }
  };

  return (
          <form onSubmit={handleSubmit}>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">{task ? 'Edit Task' : 'New Task'}</h2>
                {!pageMode && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Updates sync across the team instantly</p>
                )}
              </div>
              {!pageMode && (
                <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>

            <div className="space-y-4">
              <input className="field" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Task title" />
              <textarea
                className="field min-h-32 resize-none"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Description"
              />

              {!task && (
                <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-dashed border-chat-mint/50 bg-chat-mint/10 px-4 py-4 text-sm font-semibold text-chat-teal dark:text-chat-mint">
                  <span className="flex items-center gap-2">
                    <ImagePlus className="h-5 w-5" />
                    {image ? image.name : 'Optional work image'}
                  </span>
                  <input type="file" accept="image/*" className="hidden" onChange={(event) => setImage(event.target.files?.[0])} />
                </label>
              )}

              <div className="rounded-3xl bg-white/70 p-4 dark:bg-white/5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-bold">Checklist</span>
                  <span className="text-xs font-semibold text-zinc-500">{progress}% complete</span>
                </div>
                <div className="mb-3 flex gap-2">
                  <input
                    className="field py-2"
                    value={subtaskText}
                    onChange={(event) => setSubtaskText(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        addSubtask();
                      }
                    }}
                    placeholder="Add subtask"
                  />
                  <button type="button" className="soft-button aspect-square px-3" onClick={addSubtask} aria-label="Add subtask">
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
                <div className="space-y-2">
                  {subtasks.map((subtask) => (
                    <div key={subtask.id} className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2 dark:bg-zinc-950/60">
                      <input
                        type="checkbox"
                        checked={subtask.completed}
                        onChange={(event) =>
                          setSubtasks((items) =>
                            items.map((item) => (item.id === subtask.id ? { ...item, completed: event.target.checked } : item))
                          )
                        }
                        className="h-5 w-5 accent-chat-mint"
                      />
                      <span className="flex-1 text-sm">{subtask.title}</span>
                      <button
                        type="button"
                        className="icon-button h-8 w-8 text-rose-500"
                        aria-label="Remove subtask"
                        onClick={() => setSubtasks((items) => items.filter((item) => item.id !== subtask.id))}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button className="primary-button mt-5 w-full" disabled={saving}>
              {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
              {task ? 'Save Changes' : 'Add Task'}
            </button>
          </form>
  );
}
