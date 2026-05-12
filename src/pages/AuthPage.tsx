import { FormEvent, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2, LockKeyhole, Mail, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { useAuth } from '../providers/AuthProvider';
import { loginUser, registerUser } from '../services/authService';

export function AuthPage() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user && !loading) {
    return <Navigate to={(location.state as { from?: { pathname: string } })?.from?.pathname ?? '/'} replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await registerUser(email, password, name || email.split('@')[0]);
        toast.success('Account created');
      } else {
        await loginUser(email, password);
        toast.success('Welcome back');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/70 bg-white/[0.78] shadow-soft backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/[0.72] md:grid-cols-[1fr_0.95fr]"
      >
        <div className="flex min-h-[24rem] flex-col justify-between bg-chat-teal p-8 text-white sm:p-10">
          <div>
            <img src="/workos.png" alt="Work OS" className="mb-8 h-16 w-16 rounded-2xl object-cover shadow-lg" />
            <h1 className="max-w-md text-3xl font-black leading-tight sm:text-5xl">Work OS</h1>
            <p className="mt-5 max-w-md text-sm leading-6 text-white/[0.78]">
              A shared task feed for fast teams, built around real-time progress, clean ownership, and a familiar chat rhythm.
            </p>
          </div>
          <div className="mt-10 grid grid-cols-3 gap-3 text-center text-xs font-semibold text-white/80">
            <span className="rounded-2xl bg-white/10 px-3 py-3">Live Sync</span>
            <span className="rounded-2xl bg-white/10 px-3 py-3">PWA Ready</span>
            <span className="rounded-2xl bg-white/10 px-3 py-3">Owner Safe</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-10">
          <div className="mb-8">
            <h2 className="text-2xl font-black">{mode === 'login' ? 'Sign in' : 'Create account'}</h2>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              {mode === 'login' ? 'Open your team task feed.' : 'Start with a simple team profile.'}
            </p>
          </div>

          <div className="space-y-4">
            {mode === 'register' && (
              <label className="relative block">
                <UserRound className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input className="field pl-11" value={name} onChange={(event) => setName(event.target.value)} placeholder="Full name" />
              </label>
            )}
            <label className="relative block">
              <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input className="field pl-11" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" required />
            </label>
            <label className="relative block">
              <LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input className="field pl-11" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" required minLength={6} />
            </label>
          </div>

          <button className="primary-button mt-6 w-full" disabled={submitting}>
            {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
            {mode === 'login' ? 'Sign In' : 'Register'}
          </button>

          <button
            type="button"
            className="mt-5 w-full text-center text-sm font-semibold text-chat-teal dark:text-chat-mint"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
          >
            {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Sign in'}
          </button>
        </form>
      </motion.section>
    </main>
  );
}
