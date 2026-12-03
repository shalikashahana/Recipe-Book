import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ChefMascot } from './ChefMascot';
import { Card } from './ui/Card';
import { Spinner } from './ui/Button';

/**
 * Route guard for user-only features (such as Favorites and saved chat history).
 * Guests and signed-out visitors are blocked with a friendly "Please log in" card.
 */
export function RequireLogin({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg text-ink px-6">
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 rounded-md border border-line bg-card px-5 py-4 text-[15px] font-medium text-ink"
        >
          <Spinner size={18} />
          <span>Checking your account...</span>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg py-12 text-ink">
        <div className="wrap flex justify-center">
          <Card className="flex w-full max-w-md flex-col items-center p-8 text-center">
            <ChefMascot mood="confused" className="mb-3" />

            <h1 className="mb-3 text-[28px] leading-tight text-ink">
              Please log in
            </h1>

            <p className="mb-6 text-[16px] leading-relaxed text-muted">
              Guest mode lets you browse recipes, while saving favorites and personal notes requires a signed-in account.
            </p>

            <div className="flex w-full flex-col gap-3 sm:flex-row">
              <Link to="/" className="rb-btn rb-btn--primary flex-1">
                Log in to continue
              </Link>
              <Link to="/home" className="rb-btn rb-btn--secondary flex-1">
                Back to home
              </Link>
            </div>
          </Card>
        </div>
      </main>
    );
  }

  return children;
}
