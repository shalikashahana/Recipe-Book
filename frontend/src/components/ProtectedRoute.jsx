import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './ui/Button';

/**
 * Route guard for pages accessible to both signed-in users and guests (e.g. /home).
 * Waits for Firebase's initial session check before redirecting unauthenticated visitors to "/".
 */
export function ProtectedRoute({ children }) {
  const { user, isGuest, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg text-ink px-6">
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 rounded-md border border-line bg-card px-5 py-4 text-[15px] font-medium text-ink"
        >
          <Spinner size={18} />
          <span>Checking your kitchen session...</span>
        </div>
      </main>
    );
  }

  if (!user && !isGuest) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />;
  }

  return children;
}
