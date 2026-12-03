import React from 'react';
import { Link } from 'react-router-dom';

/**
 * 404 NotFound placeholder page ("*").
 */
export function NotFound() {
  return (
    <main className="min-h-screen bg-bg text-ink py-16">
      <div className="wrap flex min-h-[calc(100vh-128px)] flex-col justify-between gap-8">
        <header className="border-b border-line pb-6">
          <Link
            to="/"
            className="font-display text-[22px] font-medium tracking-tight text-ink"
          >
            Recipe Book
          </Link>
        </header>

        <section className="max-w-xl py-8">
          <p className="mb-3 text-[13px] font-medium text-muted">404</p>
          <h1 className="mb-6">NotFound</h1>
          <p className="mb-8 text-[18px] leading-relaxed text-muted">
            This page does not exist in the kitchen yet.
          </p>
          <Link to="/" className="rb-btn rb-btn--primary">
            Return to Entrance
          </Link>
        </section>

        <footer className="border-t border-line pt-6 text-[13px] text-muted">
          Recipe Book — Step 0 Setup
        </footer>
      </div>
    </main>
  );
}
