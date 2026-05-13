import { RefreshCw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export function PwaUpdatePrompt() {
  const updateRef = useRef<ReturnType<typeof registerSW> | null>(null);
  const intervalRef = useRef<number | undefined>(undefined);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    updateRef.current = registerSW({
      immediate: true,
      onNeedRefresh() {
        setUpdateAvailable(true);
      },
      onRegisteredSW(_, registration) {
        if (!registration) return;

        if (intervalRef.current) window.clearInterval(intervalRef.current);
        intervalRef.current = window.setInterval(() => {
          if (!navigator.onLine) return;
          void registration.update();
        }, 60 * 1000);
      }
    });

    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, []);

  if (!updateAvailable) return null;

  const applyUpdate = async () => {
    setUpdating(true);
    await updateRef.current?.(true);
  };

  return (
    <div className="fixed inset-x-0 bottom-4 z-[80] px-4 sm:bottom-6">
      <div className="mx-auto flex max-w-md items-center gap-3 rounded-[1.35rem] border border-white/80 bg-white/95 p-3 shadow-[0_18px_70px_rgba(11,20,26,0.28)] backdrop-blur-xl dark:border-white/10 dark:bg-[#111b21]/95">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-chat-mint/15 text-chat-teal dark:text-chat-mint">
          <RefreshCw className={`h-5 w-5 ${updating ? 'animate-spin' : ''}`} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black">Update available</p>
          <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">Install the latest Work OS version.</p>
        </div>
        <button
          type="button"
          className="rounded-full bg-chat-teal px-4 py-2 text-xs font-bold text-white transition hover:bg-[#064d45] disabled:opacity-60 dark:bg-chat-mint dark:text-zinc-950"
          onClick={applyUpdate}
          disabled={updating}
        >
          {updating ? 'Updating' : 'Update'}
        </button>
        <button
          type="button"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 focus:outline-none dark:hover:bg-white/10 dark:hover:text-white"
          onClick={() => setUpdateAvailable(false)}
          aria-label="Dismiss update"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
