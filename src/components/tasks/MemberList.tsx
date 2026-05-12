import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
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
    <aside className="glass-panel rounded-3xl p-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold">Team</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Live task presence</p>
        </div>
        <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-chat-mint/15 px-2 text-xs font-bold text-chat-teal dark:text-chat-mint">
          {users.length}
        </span>
      </div>
      <div className="space-y-2">
        {users.map((user, index) => {
          const lastTask = tasks.find((task) => task.userId === user.uid);
          const activeCount = tasks.filter((task) => task.userId === user.uid && task.status === 'pending').length;
          return (
            <motion.button
              key={user.uid}
              type="button"
              onClick={() => onSelectUser(user)}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              className={`flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-white/70 dark:hover:bg-white/5 ${
                selectedUserId === user.uid ? 'bg-chat-mint/15 ring-1 ring-chat-mint/40' : ''
              }`}
            >
              <div className="relative">
                <img
                  src={user.profileImage || `https://api.dicebear.com/9.x/initials/svg?seed=${user.name}`}
                  alt=""
                  className="h-12 w-12 rounded-full object-cover"
                  loading="lazy"
                />
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-chat-mint dark:border-zinc-950" />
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
            </motion.button>
          );
        })}
      </div>
    </aside>
  );
}
