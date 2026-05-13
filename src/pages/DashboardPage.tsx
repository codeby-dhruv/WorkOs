import { ArrowLeft, CheckCircle2, ListTodo, Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { FeedSkeleton } from '../components/common/Skeleton';
import { MemberList } from '../components/tasks/MemberList';
import { TaskCard } from '../components/tasks/TaskCard';
import { TaskModal } from '../components/tasks/TaskModal';
import { useAuth } from '../providers/AuthProvider';
import { subscribeTasks } from '../services/taskService';
import { useTeamStore } from '../stores/teamStore';
import { useUiStore } from '../stores/uiStore';
import type { Task, UserProfile } from '../types';
import { fullDate, relativeTime, toDate } from '../utils/date';

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { search, setBottomNavHidden } = useUiStore();
  const { users, startUsersSubscription } = useTeamStore();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<UserProfile | null>(null);
  const [activeTaskView, setActiveTaskView] = useState<'today' | 'completed'>('today');

  useEffect(() => {
    startUsersSubscription();
    const unsubscribeTasks = subscribeTasks((nextTasks) => {
      setTasks(nextTasks);
      setLoading(false);
    });
    return () => {
      unsubscribeTasks();
    };
  }, [startUsersSubscription]);

  useEffect(() => {
    setBottomNavHidden(Boolean(selectedMember));
    return () => setBottomNavHidden(false);
  }, [selectedMember, setBottomNavHidden]);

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
    <main className={`grid w-full bg-white dark:bg-[#111b21] sm:mx-auto sm:h-[calc(100vh-5.5rem)] sm:max-w-[1800px] sm:gap-5 sm:bg-transparent sm:px-6 sm:py-5 sm:dark:bg-transparent lg:grid-cols-[24rem_1fr] xl:grid-cols-[26rem_1fr] ${
      selectedMember ? 'h-screen' : 'h-[calc(100vh-6.25rem)]'
    }`}>
      <div className={`min-h-0 ${selectedMember ? 'hidden lg:block' : 'block'}`}>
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

      <section className={`min-h-0 ${selectedMember ? 'block' : 'hidden lg:block'}`}>
        <div className="flex h-full min-h-0 flex-col overflow-hidden bg-white dark:bg-[#111b21] sm:rounded-[1.75rem] sm:border sm:border-white/80 sm:shadow-[0_18px_70px_rgba(28,54,67,0.18)] sm:dark:border-white/10">
          <div className="border-b border-black/5 bg-white px-4 py-3 dark:border-white/10 dark:bg-[#111b21] sm:px-5 sm:py-4">
            {selectedMember ? (
              <div className="mb-3 flex items-center gap-3 lg:hidden">
                <button className="icon-button" onClick={() => setSelectedMember(null)} type="button" aria-label="Back to team">
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <img
                  src={selectedMember.profileImage || `https://api.dicebear.com/9.x/initials/svg?seed=${selectedMember.name}`}
                  alt=""
                  className="h-11 w-11 rounded-full object-cover"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-base font-black">{selectedMember.name}</h2>
                  <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{selectedMember.email}</p>
                </div>
              </div>
            ) : null}
            <div className="hidden items-center justify-between gap-4 lg:flex">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wide text-chat-teal dark:text-chat-mint">
                  {selectedMember ? 'Member workspace' : 'Team workspace'}
                </p>
                <h2 className="truncate text-lg font-black xl:text-xl">
                  {selectedMember ? `${selectedMember.name}'s Tasks` : 'Daily Work'}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  <span>{pendingCount} active</span>
                  <span className="h-1 w-1 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                  <span>{latestTask ? relativeTime(latestTask.updatedAt) : 'No updates'}</span>
                  <span className="h-1 w-1 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                  <span>{Object.values(completedGroups).flat().length} completed</span>
                </div>
              </div>
              <div className="grid w-64 shrink-0 grid-cols-2 rounded-full bg-zinc-100 p-1 text-xs font-bold dark:bg-white/10 xl:w-72">
                <button
                  type="button"
                  onClick={() => setActiveTaskView('today')}
                  className={`flex items-center justify-center gap-2 rounded-full px-3 py-2.5 transition ${
                    activeTaskView === 'today'
                      ? 'bg-white text-zinc-950 shadow-sm dark:bg-[#202c33] dark:text-white'
                      : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  <ListTodo className="h-4 w-4" />
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTaskView('completed')}
                  className={`flex items-center justify-center gap-2 rounded-full px-3 py-2.5 transition ${
                    activeTaskView === 'completed'
                      ? 'bg-white text-zinc-950 shadow-sm dark:bg-[#202c33] dark:text-white'
                      : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Done
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 rounded-full bg-zinc-100 p-1 text-xs font-bold dark:bg-white/10 lg:hidden">
              <button
                type="button"
                onClick={() => setActiveTaskView('today')}
                className={`flex items-center justify-center gap-2 rounded-full px-3 py-2.5 transition ${
                  activeTaskView === 'today'
                    ? 'bg-white text-zinc-950 shadow-sm dark:bg-[#202c33] dark:text-white'
                    : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <ListTodo className="h-4 w-4" />
                Today
              </button>
              <button
                type="button"
                onClick={() => setActiveTaskView('completed')}
                className={`flex items-center justify-center gap-2 rounded-full px-3 py-2.5 transition ${
                  activeTaskView === 'completed'
                    ? 'bg-white text-zinc-950 shadow-sm dark:bg-[#202c33] dark:text-white'
                    : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                Done
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto bg-[#e5ddd5] bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.42)_1px,transparent_0)] bg-[length:18px_18px] p-4 dark:bg-[#0b141a] sm:p-5">
            {loading ? (
              <FeedSkeleton />
            ) : scopedTasks.length ? (
              activeTaskView === 'today' ? (
                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-base font-black">Today Tasks</h3>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-chat-teal shadow-sm dark:bg-[#202c33] dark:text-chat-mint">
                      {todayTasks.length}
                    </span>
                  </div>
                  {todayTasks.length ? (
                    <div className="space-y-4">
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
                          <p className="mb-3 inline-flex rounded-full bg-white px-3 py-1 text-sm font-bold text-zinc-500 shadow-sm dark:bg-[#202c33] dark:text-zinc-300">
                            {date}
                          </p>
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
              )
            ) : (
              <EmptyState title="No tasks found" message="Select another team member or add a new task to start the workflow." />
            )}
          </div>
        </div>
      </section>

      <button
        className={`fixed bottom-24 right-5 z-30 h-14 w-14 items-center justify-center rounded-full bg-chat-mint text-chat-teal shadow-2xl shadow-chat-mint/30 transition hover:scale-105 active:scale-95 sm:bottom-8 sm:flex sm:h-16 sm:w-16 ${
          selectedMember ? 'hidden' : 'flex'
        }`}
        onClick={() => {
          if (window.matchMedia('(max-width: 639px)').matches) {
            navigate('/tasks/new');
            return;
          }
          setModalOpen(true);
        }}
        aria-label="Add task"
      >
        <Plus className="h-7 w-7 sm:h-8 sm:w-8" />
      </button>
      <TaskModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </main>
  );
}
