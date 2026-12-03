import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Simple editorial footer for /home.
 */
export function Footer() {
  return (
    <footer className="border-t border-line bg-surface py-12 text-ink">
      <div className="wrap flex flex-col gap-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-2">
            <span className="font-display text-[22px] font-medium tracking-tight text-ink">
              Recipe Book
            </span>
            <p className="max-w-md text-[14px] text-muted">
              Interactive 3D recipe books with healthy low-oil swaps, nutrition estimates, and a recipe-grounded AI tutor.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[14px] font-medium text-ink">
            <Link to="/" className="hover:text-accent transition-colors duration-fast">
              Entrance
            </Link>
            <a href="#how-it-works" className="hover:text-accent transition-colors duration-fast">
              How it works
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-[13px] text-muted">
          <span>Recipe Book · {new Date().getFullYear()}</span>
          <span>Nutrition values are estimates and not medical advice.</span>
        </div>
      </div>
    </footer>
  );
}
