import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { CheckSquare, LogOut, MessageCircle, Moon, Search, Sun, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../providers/AuthProvider';
import { logoutUser } from '../services/authService';
import { useUiStore } from '../stores/uiStore';

export function AppLayout() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme, search, setSearch, bottomNavHidden } = useUiStore();
  const isMessagesRoute = location.pathname.startsWith('/messages');
  const isTasksRoute = location.pathname === '/' || location.pathname.startsWith('/tasks');
  const profileImage =
    profile?.profileImage || `https://api.dicebear.com/9.x/initials/svg?seed=${profile?.name || profile?.email || 'Work OS'}`;

  const handleLogout = async () => {
    await logoutUser();
    toast.success('Signed out');
  };

  return (
    <div className={`min-h-screen bg-white text-zinc-950 dark:bg-[#111b21] dark:text-zinc-50 ${bottomNavHidden ? 'pb-0 sm:pb-8' : 'pb-24 sm:pb-8'}`}>
      <header className={`sticky top-0 z-40 border-b border-black/5 bg-white/95 dark:border-white/10 dark:bg-[#111b21] ${
        isMessagesRoute || isTasksRoute ? 'hidden sm:block' : ''
      }`}>
        <div className="mx-auto flex max-w-[1800px] items-center gap-3 px-4 py-3 sm:px-6">
          <button
            onClick={() => navigate('/profile')}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
            aria-label="Open profile"
          >
            <img
              src={profileImage}
              alt=""
              className="h-11 w-11 rounded-full object-cover ring-2 ring-chat-mint/50"
              loading="lazy"
            />
            <div className="min-w-0">
              <p className="truncate text-base font-bold">Work OS</p>
              <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                {profile?.name || 'Set up your profile'}
              </p>
            </div>
          </button>

          <div className="hidden w-full max-w-md items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-4 py-2 dark:border-white/10 dark:bg-white/5 md:flex">
            <Search className="h-4 w-4 text-zinc-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search people, chats, or tasks"
              className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-400"
            />
          </div>

          <button className="icon-button md:hidden" onClick={() => setSearch(search ? '' : search)} aria-label="Search">
            <Search className="h-5 w-5" />
          </button>
          <button className="icon-button" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button className="icon-button hidden sm:inline-flex" onClick={() => navigate('/')} aria-label="Tasks">
            <CheckSquare className="h-5 w-5" />
          </button>
          <button className="icon-button hidden sm:inline-flex" onClick={() => navigate('/messages')} aria-label="Messages">
            <MessageCircle className="h-5 w-5" />
          </button>
          <button className="icon-button hidden sm:inline-flex" onClick={() => navigate('/profile')} aria-label="Profile">
            <UserRound className="h-5 w-5" />
          </button>
          <button className="icon-button" onClick={handleLogout} aria-label="Sign out">
            <LogOut className="h-5 w-5" />
          </button>
        </div>
        <div className="px-4 pb-3 md:hidden">
          <div className="mx-auto flex max-w-[1800px] items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-4 py-2 dark:border-white/10 dark:bg-white/5">
            <Search className="h-4 w-4 text-zinc-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search people, chats, or tasks"
              className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-400"
            />
          </div>
        </div>
      </header>
      <Outlet />
      <nav className={`fixed inset-x-0 bottom-0 z-50 bg-white px-4 pb-3 dark:bg-[#111b21] sm:hidden ${bottomNavHidden ? 'hidden' : 'block'}`}>
        <div className="mx-auto grid max-w-sm grid-cols-3 items-end rounded-[1.75rem] border border-white/80 bg-white/95 px-2 py-2 shadow-[0_-12px_42px_rgba(11,20,26,0.16)] backdrop-blur-xl dark:border-white/10 dark:bg-[#111b21]/95">
          <BottomNavButton active={location.pathname === '/'} label="Home" onClick={() => navigate('/')}>
            <CheckSquare className="h-5 w-5" />
          </BottomNavButton>
          <BottomNavButton active={location.pathname.startsWith('/messages')} label="Chats" onClick={() => navigate('/messages')}>
            <MessageCircle className="h-6 w-6" />
          </BottomNavButton>
          <BottomNavButton active={location.pathname.startsWith('/profile')} label="Profile" onClick={() => navigate('/profile')}>
            <UserRound className="h-5 w-5" />
          </BottomNavButton>
        </div>
      </nav>
    </div>
  );
}

function BottomNavButton({
  active,
  label,
  children,
  onClick
}: {
  active: boolean;
  label: string;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center justify-end gap-1 text-[10px] font-semibold text-zinc-500 transition outline-none focus:outline-none dark:text-zinc-400"
    >
      <span
        className={`flex items-center justify-center rounded-full transition ${
          active
            ? 'h-12 w-12 bg-black text-white shadow-lg shadow-black/20 dark:bg-white dark:text-black'
            : 'h-9 w-9 text-zinc-500 dark:text-zinc-300'
        }`}
      >
        {children}
      </span>
      <span className={active ? 'text-zinc-950 dark:text-white' : ''}>{label}</span>
    </button>
  );
}
