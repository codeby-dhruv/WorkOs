import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../providers/AuthProvider';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-transparent">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <span className="absolute inset-0 animate-ping rounded-3xl bg-chat-mint/30" />
            <img src="/workos.png" alt="Work OS" className="relative h-20 w-20 rounded-3xl object-cover shadow-soft" />
          </div>
          <p className="text-sm font-bold text-chat-teal dark:text-chat-mint">Loading Work OS</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  return children;
}
