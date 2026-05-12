import { AnimatePresence } from 'framer-motion';
import { ArrowLeft, Bell, Plus, TimerReset } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '../components/common/EmptyState';
import { FeedSkeleton } from '../components/common/Skeleton';
import { MemberList } from '../components/tasks/MemberList';
import { TaskCard } from '../components/tasks/TaskCard';
import { TaskModal } from '../components/tasks/TaskModal';
import { useAuth } from '../providers/AuthProvider';
import { subscribeTasks, subscribeUsers } from '../services/taskService';
import { useUiStore } from '../stores/uiStore';
import type { Task, UserProfile } from '../types';
import { fullDate, relativeTime, toDate } from '../utils/date';

export function DashboardPage() {
  const { user, profile } = useAuth();
  const { search } = useUiStore();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<UserProfile | null>(null);
  const [activeTaskView, setActiveTaskView] = useState<'today' | 'completed'>('today');

  useEffect(() => {
    const unsubscribeTasks = subscribeTasks((nextTasks) => {
      setTasks(nextTasks);
      setLoading(false);
    });
    const unsubscribeUsers = subscribeUsers(setUsers);
    return () => {
      unsubscribeTasks();
      unsubscribeUsers();
    };
  }, []);

  const scopedTasks = useMemo(() => {
    const term = search.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchesSearch =
        !term ||
        task.title.toLowerCase().includes(term) ||
        task.description.toLowerCase().includes(term) ||
        task.username.toLowerCase().includes(term);
      const matchesMember = !selectedMember || task.userId === selectedMember.uid;
      return matchesSearch && matchesMember;
    });
  }, [search, selectedMember, tasks]);

  const todayTasks = useMemo(
    () => scopedTasks.filter((task) => task.status === 'pending'),
    [scopedTasks]
  );

  const completedGroups = useMemo(() => {
    return scopedTasks
      .filter((task) => task.status === 'completed')
      .reduce<Record<string, Task[]>>((groups, task) => {
        const key = fullDate(task.updatedAt);
        return { ...groups, [key]: [...(groups[key] || []), task] };
      }, {});
  }, [scopedTasks]);

  const pendingCount = tasks.filter((task) => task.status === 'pending').length;
  const latestTask = tasks[0];
  const completedDates = Object.keys(completedGroups).sort(
    (a, b) =>
      toDate(completedGroups[b][0]?.updatedAt).getTime() -
      toDate(completedGroups[a][0]?.updatedAt).getTime()
  );

  return (
    <main className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[22rem_1fr]">
      <div className={`space-y-5 ${selectedMember ? 'hidden lg:block' : 'block'}`}>
        <section className="glass-panel rounded-3xl p-5">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Welcome back</p>
          <h1 className="mt-1 text-2xl font-black">{profile?.name || user?.email}</h1>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-3xl bg-chat-teal p-4 text-white">
              <Bell className="mb-3 h-5 w-5 text-chat-mint" />
              <p className="text-2xl font-black">{pendingCount}</p>
              <p className="text-xs text-white/75">
                Working on {pendingCount} {pendingCount === 1 ? 'task' : 'tasks'}
              </p>
            </div>
            <div className="rounded-3xl bg-white/80 p-4 dark:bg-white/5">
              <TimerReset className="mb-3 h-5 w-5 text-chat-mint" />
              <p className="truncate text-sm font-bold">{latestTask ? relativeTime(latestTask.updatedAt) : 'No updates'}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Recent update</p>
            </div>
          </div>
        </section>
        <MemberList
          users={users}
          tasks={tasks}
          selectedUserId={selectedMember?.uid}
          onSelectUser={(member) => {
            setSelectedMember(member);
            setActiveTaskView('today');
          }}
        />
      </div>

      <section className={`min-w-0 ${selectedMember ? 'block' : 'hidden lg:block'}`}>
        <div className="mb-4 flex flex-col gap-4">
          <div className="min-w-0">
            <button className="soft-button mb-3 lg:hidden" onClick={() => setSelectedMember(null)}>
              <ArrowLeft className="h-4 w-4" />
              Team
            </button>
            <h2 className="truncate text-xl font-black">
              {selectedMember ? `${selectedMember.name}'s Tasks` : 'Daily Work'}
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Active work stays in Today Tasks until it is completed.
            </p>
          </div>
          <div className="grid grid-cols-2 rounded-2xl bg-zinc-200/70 p-1 dark:bg-white/10 sm:max-w-sm">
            <button
              type="button"
              onClick={() => setActiveTaskView('today')}
              className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                activeTaskView === 'today'
                  ? 'bg-white text-chat-teal shadow-sm dark:bg-zinc-950 dark:text-chat-mint'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              Today Tasks
            </button>
            <button
              type="button"
              onClick={() => setActiveTaskView('completed')}
              className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                activeTaskView === 'completed'
                  ? 'bg-white text-chat-teal shadow-sm dark:bg-zinc-950 dark:text-chat-mint'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              Completed
            </button>
          </div>
        </div>

        {loading ? (
          <FeedSkeleton />
        ) : scopedTasks.length ? (
          <div>
            {activeTaskView === 'today' ? (
              <section>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-black">Today Tasks</h3>
                <span className="rounded-full bg-chat-mint/15 px-3 py-1 text-xs font-bold text-chat-teal dark:text-chat-mint">
                  {todayTasks.length}
                </span>
              </div>
              {todayTasks.length ? (
                <div className="space-y-4">
                  <AnimatePresence initial={false}>
                    {todayTasks.map((task) => (
                      <TaskCard
                        key={task.taskId}
                        task={task}
                        isOwner={task.userId === user?.uid}
                        onStatusChanged={(status) => {
                          if (status === 'completed') setActiveTaskView('completed');
                        }}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              ) : (
                <EmptyState title="No active tasks" message="Completed work is moved into the date-wise history below." />
              )}
            </section>
            ) : (
              <section>
              <h3 className="mb-3 text-base font-black">Completed Tasks</h3>
              {completedDates.length ? (
                <div className="space-y-6">
                  {completedDates.map((date) => (
                    <div key={date}>
                      <p className="mb-3 text-sm font-bold text-zinc-500 dark:text-zinc-400">Date: {date}</p>
                      <div className="space-y-4">
                        {completedGroups[date].map((task) => (
                          <TaskCard
                            key={task.taskId}
                            task={task}
                            isOwner={task.userId === user?.uid}
                            onStatusChanged={(status) => {
                              if (status === 'pending') setActiveTaskView('today');
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="No completed tasks yet" message="Completed tasks will appear here grouped by completion date." />
              )}
            </section>
            )}
          </div>
        ) : (
          <EmptyState title="No tasks found" message="Select another team member or add a new task to start the workflow." />
        )}
      </section>

      <button
        className="fixed bottom-6 right-5 z-30 flex h-16 w-16 items-center justify-center rounded-full bg-chat-mint text-chat-teal shadow-2xl shadow-chat-mint/30 transition hover:scale-105 active:scale-95"
        onClick={() => setModalOpen(true)}
        aria-label="Add task"
      >
        <Plus className="h-8 w-8" />
      </button>
      <TaskModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </main>
  );
}
