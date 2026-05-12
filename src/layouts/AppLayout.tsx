import { Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Moon, Search, Sun, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../providers/AuthProvider';
import { logoutUser } from '../services/authService';
import { useUiStore } from '../stores/uiStore';

export function AppLayout() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { theme, toggleTheme, search, setSearch } = useUiStore();

  const handleLogout = async () => {
    await logoutUser();
    toast.success('Signed out');
  };

  return (
    <div className="min-h-screen pb-24 text-zinc-950 dark:text-zinc-50 lg:pb-8">
      <header className="sticky top-0 z-40 border-b border-white/50 bg-white/80 backdrop-blur-2xl dark:border-white/10 dark:bg-zinc-950/[0.72]">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            onClick={() => navigate('/profile')}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
            aria-label="Open profile"
          >
            <img
              src="/workos.png"
              alt="Work OS"
              className="h-11 w-11 rounded-2xl object-cover ring-2 ring-chat-mint/50"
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
              placeholder="Search people or tasks"
              className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-400"
            />
          </div>

          <button className="icon-button md:hidden" onClick={() => setSearch(search ? '' : search)} aria-label="Search">
            <Search className="h-5 w-5" />
          </button>
          <button className="icon-button" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button className="icon-button" onClick={() => navigate('/profile')} aria-label="Profile">
            <UserRound className="h-5 w-5" />
          </button>
          <button className="icon-button" onClick={handleLogout} aria-label="Sign out">
            <LogOut className="h-5 w-5" />
          </button>
        </div>
        <div className="px-4 pb-3 md:hidden">
          <div className="mx-auto flex max-w-7xl items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-4 py-2 dark:border-white/10 dark:bg-white/5">
            <Search className="h-4 w-4 text-zinc-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search people or tasks"
              className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-400"
            />
          </div>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
