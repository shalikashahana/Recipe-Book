import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NavbarSearch } from './NavbarSearch';

function getUserInitials(user) {
  const source = (user?.displayName || user?.email || 'Chef').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function getDisplayName(user) {
  if (user?.displayName?.trim()) return user.displayName.trim();
  if (user?.email?.includes('@')) return user.email.split('@')[0];
  return 'Chef';
}

/**
 * Shared top navigation bar displayed on /home and secondary pages.
 * When `overlayHero` is true, stays transparent over the dark video hero at scroll top,
 * applies a soft blurred backdrop on scroll, and switches to light surface colors once
 * the light sections below the hero reach the top edge.
 */
export function Navbar({ overlayHero = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const [isScrolled, setIsScrolled] = useState(false);
  const [overLightSection, setOverLightSection] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const menuContainerRef = useRef(null);

  const isLibraryActive = location.pathname.startsWith('/library');
  const librarySearchQuery = isLibraryActive
    ? new URLSearchParams(location.search).get('q') || ''
    : '';

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photoURL]);

  useEffect(() => {
    const updateNavAppearance = () => {
      setIsScrolled(window.scrollY > 12);

      if (!overlayHero) {
        setOverLightSection(true);
        return;
      }

      const prefersReduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      if (prefersReduced) {
        setOverLightSection(true);
        return;
      }

      const nextSection = document.getElementById('how-it-works');
      if (nextSection) {
        setOverLightSection(nextSection.getBoundingClientRect().top <= 76);
      } else {
        setOverLightSection(false);
      }
    };

    updateNavAppearance();
    window.addEventListener('scroll', updateNavAppearance, { passive: true });
    window.addEventListener('resize', updateNavAppearance, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateNavAppearance);
      window.removeEventListener('resize', updateNavAppearance);
    };
  }, [overlayHero]);

  // Close profile dropdown on Escape or outside click
  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    const handlePointerDown = (event) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [menuOpen]);

  const useDarkText = !overlayHero || overLightSection;

  const headerClasses = useDarkText
    ? isScrolled
      ? 'border-line bg-bg/88 text-ink backdrop-blur-md'
      : 'border-line bg-bg text-ink'
    : isScrolled
      ? 'border-card/15 bg-ink/72 text-card backdrop-blur-md'
      : 'border-transparent bg-transparent text-card';

  const profileTriggerClasses = useDarkText
    ? 'border-line-strong bg-card text-ink hover:border-[color-mix(in_oklab,var(--color-ink)_36%,transparent)] hover:bg-surface'
    : 'border-card/30 bg-ink/45 text-card hover:border-card/55 hover:bg-ink/65';

  const loginLinkClasses = useDarkText
    ? 'rb-btn rb-btn--primary h-11 px-5 text-[15px]'
    : 'rb-btn h-11 border border-card/35 bg-card/15 px-5 text-[15px] text-card backdrop-blur-sm hover:bg-card/25 hover:border-card/60';

  const displayName = getDisplayName(user);
  const initials = getUserInitials(user);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 h-16 border-b transition-[background-color,backdrop-filter,border-color,color] duration-fast ease-ui sm:h-[72px] ${headerClasses}`}
    >
      <div className="wrap flex h-full items-center justify-between gap-3 sm:gap-6">
        {/* Left: Brand logo */}
        <Link
          to="/home"
          className="flex shrink-0 items-center gap-2 font-display text-[19px] font-medium tracking-tight sm:text-[21px]"
        >
          <span
            className="inline-flex h-8 w-8 items-center justify-center rounded-sm bg-accent text-accent-ink font-display text-[16px] font-medium"
            aria-hidden="true"
          >
            R
          </span>
          <span>Recipe Book</span>
        </Link>

        {/* Center: Live recipe search bar (desktop & tablet) */}
        <div className="hidden max-w-md flex-1 md:block">
          <NavbarSearch
            inputId="navbar-search-desktop"
            useDarkText={useDarkText}
            initialQuery={librarySearchQuery}
          />
        </div>

        {/* Right: Mobile search trigger, Library link + Account menu or Log in */}
        <nav
          className="flex shrink-0 items-center gap-2 sm:gap-5"
          aria-label="Main navigation"
        >
          <button
            type="button"
            aria-expanded={mobileSearchOpen}
            aria-label={mobileSearchOpen ? 'Close search bar' : 'Open search bar'}
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-sm border transition-colors duration-fast md:hidden ${
              useDarkText
                ? 'border-line bg-card text-ink hover:bg-surface'
                : 'border-card/30 bg-ink/40 text-card hover:bg-ink/60'
            }`}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </button>

          <Link
            to="/library"
            aria-current={isLibraryActive ? 'page' : undefined}
            className={`relative inline-flex h-11 items-center px-2 text-[15px] font-medium transition-colors duration-fast ${
              useDarkText
                ? isLibraryActive
                  ? 'text-ink'
                  : 'text-ink/85 hover:text-accent'
                : isLibraryActive
                  ? 'text-card'
                  : 'text-card/90 hover:text-card'
            }`}
          >
            <span>Library</span>
            {isLibraryActive && (
              <span
                className="absolute inset-x-2 bottom-2 h-0.5 rounded-pill bg-accent"
                aria-hidden="true"
              />
            )}
          </Link>

          {user ? (
            <div ref={menuContainerRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label={`Account menu for ${displayName}`}
                onClick={() => setMenuOpen((prev) => !prev)}
                className={`inline-flex h-11 items-center gap-2.5 rounded-pill border pl-1.5 pr-3 text-[14px] font-medium transition-colors duration-fast cursor-pointer ${profileTriggerClasses}`}
              >
                {user.photoURL && !avatarFailed ? (
                  <img
                    src={user.photoURL}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <span
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent text-[13px] font-medium text-accent-ink"
                    aria-hidden="true"
                  >
                    {initials}
                  </span>
                )}

                <span className="hidden max-w-[140px] truncate sm:inline">
                  {displayName}
                </span>

                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className={`transition-transform duration-fast ${
                    menuOpen ? 'rotate-180' : ''
                  }`}
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="User account options"
                  className="absolute right-0 mt-2 w-60 rounded-md border border-line bg-card p-2 text-ink shadow-hover"
                >
                  <div className="border-b border-line px-3 py-2.5">
                    <p className="m-0 truncate text-[14px] font-medium text-ink">
                      {displayName}
                    </p>
                    {user.email && (
                      <p className="m-0 truncate text-[13px] text-muted">
                        {user.email}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 pt-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      disabled
                      aria-disabled="true"
                      className="flex h-11 w-full cursor-not-allowed items-center justify-between rounded-sm px-3 text-left text-[14px] text-muted opacity-70"
                    >
                      <span>Profile</span>
                      <span className="rounded-pill bg-surface px-2 py-0.5 text-[13px] text-muted">
                        Soon
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      disabled={loggingOut}
                      onClick={handleLogout}
                      className="flex h-11 w-full items-center rounded-sm px-3 text-left text-[14px] font-medium text-error transition-colors duration-fast hover:bg-error-soft cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loggingOut ? 'Logging out...' : 'Log out'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link to="/" className={loginLinkClasses}>
              Log in
            </Link>
          )}
        </nav>
      </div>

      {mobileSearchOpen && (
        <div
          className={`border-b px-4 py-3 md:hidden ${
            useDarkText
              ? 'border-line bg-bg text-ink'
              : 'border-card/15 bg-ink/90 text-card backdrop-blur-md'
          }`}
        >
          <NavbarSearch
            inputId="navbar-search-mobile"
            useDarkText={useDarkText}
            initialQuery={librarySearchQuery}
            autoFocus
            onNavigate={() => setMobileSearchOpen(false)}
          />
        </div>
      )}
    </header>
  );
}
