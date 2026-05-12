import { CheckCircle2 } from 'lucide-react';

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div className="glass-panel flex flex-col items-center rounded-3xl px-6 py-14 text-center">
      <CheckCircle2 className="mb-4 h-12 w-12 text-chat-mint" />
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-500 dark:text-zinc-400">{message}</p>
    </div>
  );
}
