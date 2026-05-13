import { ChevronRight, UsersRound } from 'lucide-react';
import type { Task, UserProfile } from '../../types';
import { relativeTime } from '../../utils/date';

export function MemberList({
  users,
  tasks,
  selectedUserId,
  onSelectUser
}: {
  users: UserProfile[];
  tasks: Task[];
  selectedUserId?: string;
  onSelectUser: (user: UserProfile) => void;
}) {
  return (
    <aside className="flex h-full min-h-0 flex-col overflow-hidden bg-white dark:bg-[#111b21] sm:rounded-[1.75rem] sm:border sm:border-white/80 sm:shadow-[0_18px_70px_rgba(28,54,67,0.18)] sm:dark:border-white/10">
      <div className="px-5 pb-4 pt-5 sm:p-4">
        <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black tracking-normal">Tasks</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Team workload and daily progress</p>
        </div>
          <span className="inline-flex h-10 min-w-10 items-center justify-center rounded-full bg-chat-mint/15 px-3 text-sm font-black text-chat-teal dark:text-chat-mint">
            {users.length}
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-zinc-100 px-3 py-3 text-xs font-bold text-zinc-500 dark:bg-white/10 dark:text-zinc-300">
          <UsersRound className="h-4 w-4 text-chat-teal dark:text-chat-mint" />
          Live task presence
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-4 pb-4 sm:px-3">
        {users.map((user) => {
          const lastTask = tasks.find((task) => task.userId === user.uid);
          const activeCount = tasks.filter((task) => task.userId === user.uid && task.status === 'pending').length;
          return (
            <button
              key={user.uid}
              type="button"
              onClick={() => onSelectUser(user)}
              className={`flex w-full items-center gap-3 rounded-[1.35rem] p-2.5 text-left transition hover:bg-zinc-50 dark:hover:bg-white/5 ${
                selectedUserId === user.uid ? 'bg-zinc-100 dark:bg-white/10' : ''
              }`}
            >
              <div className="relative shrink-0">
                <img
                  src={user.profileImage || `https://api.dicebear.com/9.x/initials/svg?seed=${user.name}`}
                  alt=""
                  className="h-12 w-12 rounded-full object-cover"
                  loading="lazy"
                />
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-chat-mint dark:border-[#111b21]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-bold">{user.name}</p>
                  <p className="shrink-0 text-[11px] text-zinc-400">
                    {lastTask ? relativeTime(lastTask.updatedAt) : 'New'}
                  </p>
                </div>
                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                  {activeCount > 0
                    ? `Working on ${activeCount} ${activeCount === 1 ? 'task' : 'tasks'}`
                    : lastTask
                      ? lastTask.title
                      : 'No task activity yet'}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-zinc-300 dark:text-zinc-600" />
            </button>
          );
        })}
      </div>
    </aside>
  );
}
