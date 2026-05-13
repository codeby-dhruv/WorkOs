import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { TaskForm } from '../components/tasks/TaskModal';
import { useUiStore } from '../stores/uiStore';

export function TaskCreatePage() {
  const navigate = useNavigate();
  const setBottomNavHidden = useUiStore((state) => state.setBottomNavHidden);

  useEffect(() => {
    setBottomNavHidden(true);
    return () => setBottomNavHidden(false);
  }, [setBottomNavHidden]);

  return (
    <main className="min-h-screen bg-[#e5ddd5] bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.42)_1px,transparent_0)] bg-[length:18px_18px] px-4 py-4 dark:bg-[#0b141a] sm:min-h-[calc(100vh-5.5rem)] sm:px-6 sm:py-6">
      <div className="mx-auto max-w-2xl">
        <button
          type="button"
          className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-zinc-700 shadow-sm transition hover:bg-zinc-100 focus:outline-none dark:bg-[#202c33] dark:text-white dark:hover:bg-white/10"
          onClick={() => navigate('/')}
          aria-label="Back to tasks"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <section className="rounded-[1.5rem] border border-white/80 bg-white p-5 shadow-[0_18px_70px_rgba(28,54,67,0.14)] dark:border-white/10 dark:bg-[#111b21]">
          <TaskForm pageMode onClose={() => navigate('/')} />
        </section>
      </div>
    </main>
  );
}
