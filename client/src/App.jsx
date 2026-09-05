import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import { ToastProvider } from './contexts/ToastContext';

// Pages
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import TeamView from './pages/TeamView';
import TeamsPage from './pages/TeamsPage';
import JoinTeamPage from './pages/JoinTeamPage';
import ConverterPage from './pages/ConverterPage';
import ShareTimePage from './pages/ShareTimePage';
import SharedTimePage from './pages/SharedTimePage';

// Layout
import AppShell from './components/Layout/AppShell';

/**
 * Protected route wrapper — redirects to login if not authenticated.
 */
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <span className="material-symbols-outlined text-primary text-4xl animate-pulse text-glow block mb-sm">sync</span>
          <p className="font-label-mono text-label-mono text-on-surface-variant uppercase tracking-widest">Initializing...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <AppShell>{children}</AppShell>;
}

/**
 * Guest route wrapper — redirects to dashboard if already authenticated.
 */
function GuestRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return null;

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
}

/**
 * Main App with providers and routing.
 */
function AppRoutes() {
  return (
    <Routes>
      {/* Public: shared time link (no auth required) */}
      <Route path="/s/:id" element={<SharedTimePage />} />
      <Route path="/s/:id/:accessKey" element={<SharedTimePage />} />
      
      {/* Join Team Link */}
      <Route path="/join/:token" element={<JoinTeamPage />} />

      {/* Guest only */}
      <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
      <Route path="/signup" element={<GuestRoute><Signup /></GuestRoute>} />

      {/* Protected */}
      <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/converter" element={<ProtectedRoute><ConverterPage /></ProtectedRoute>} />
      <Route path="/teams" element={<ProtectedRoute><TeamsPage /></ProtectedRoute>} />
      <Route path="/teams/:id" element={<ProtectedRoute><TeamView /></ProtectedRoute>} />
      <Route path="/share" element={<ProtectedRoute><ShareTimePage /></ProtectedRoute>} />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <SocketProvider>
          <AppRoutes />
        </SocketProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
