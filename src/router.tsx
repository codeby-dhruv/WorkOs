import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { MessagesPage } from './pages/MessagesPage';
import { ProfileSetupPage } from './pages/ProfileSetupPage';
import { TaskCreatePage } from './pages/TaskCreatePage';
import SplashPage from './pages/SplashPage';
import { ProtectedRoute } from './components/auth/ProtectedRoute';

export const router = createBrowserRouter([
  {
    path: '/splash',
    element: <SplashPage />
  },
  {
    path: '/auth',
    element: <AuthPage />
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'tasks/new', element: <TaskCreatePage /> },
      { path: 'messages', element: <MessagesPage /> },
      { path: 'profile', element: <ProfileSetupPage /> }
    ]
  },
  {
    path: '*',
    element: <Navigate to="/" replace />
  }
]);
