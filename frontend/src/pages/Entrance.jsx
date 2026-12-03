import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { checkHealth } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { getFriendlyAuthError, isCredentialFailure } from '../lib/authErrors';
import { ChefMascot } from '../components/ChefMascot';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';

/**
 * Entrance page ("/").
 * Connects the ChefMascot and login card to Firebase Auth (Google, Email/Password,
 * Sign Up, Password Reset, and Guest mode). Automatically redirects already-signed-in
 * users to "/home".
 */
export function Entrance() {
  const navigate = useNavigate();
  const {
    user,
    loading: authLoading,
    isFirebaseConfigured,
    loginWithGoogle,
    loginWithEmail,
    signupWithEmail,
    resetPassword,
    continueAsGuest,
  } = useAuth();

  const [backendStatus, setBackendStatus] = useState('checking'); // 'checking' | 'connected' | 'offline'
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [activeAction, setActiveAction] = useState(null); // null | 'google' | 'email' | 'reset' | 'guest'
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [mascotMood, setMascotMood] = useState('idle'); // 'idle' | 'happy' | 'sad' | 'confused'
  const [waveKey, setWaveKey] = useState(0);
  const [pendingSuccessNav, setPendingSuccessNav] = useState(false);

  const navTimerRef = useRef(null);

  // Clean up redirect timeout on unmount
  useEffect(() => {
    return () => {
      if (navTimerRef.current) {
        clearTimeout(navTimerRef.current);
      }
    };
  }, []);

  // If the visitor already has a live Firebase session, send them straight to /home
  useEffect(() => {
    if (!authLoading && user && !pendingSuccessNav) {
      navigate('/home', { replace: true });
    }
  }, [authLoading, user, pendingSuccessNav, navigate]);

  // Check backend readiness for the status badge
  useEffect(() => {
    let isMounted = true;

    async function verifyBackend() {
      try {
        const result = await checkHealth();
        if (isMounted) {
          setBackendStatus(result?.status === 'ok' ? 'connected' : 'offline');
        }
      } catch {
        if (isMounted) {
          setBackendStatus('offline');
        }
      }
    }

    verifyBackend();
    return () => {
      isMounted = false;
    };
  }, []);

  const isBusy = activeAction !== null || pendingSuccessNav;

  const clearFeedback = () => {
    if (errorMessage) setErrorMessage('');
    if (successMessage) setSuccessMessage('');
    if (mascotMood !== 'idle' && !pendingSuccessNav) setMascotMood('idle');
  };

  const handleModeSwitch = (nextMode) => {
    if (isBusy || nextMode === mode) return;
    setMode(nextMode);
    setErrorMessage('');
    setSuccessMessage('');
    setMascotMood('idle');
  };

  const celebrateAndEnterHome = (message) => {
    setErrorMessage('');
    setSuccessMessage(message);
    setMascotMood('happy');
    setWaveKey((prev) => prev + 1);
    setPendingSuccessNav(true);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delayMs = prefersReduced ? 120 : 650;

    navTimerRef.current = setTimeout(() => {
      navigate('/home', { replace: true });
    }, delayMs);
  };

  const handleAuthFailure = (error) => {
    setSuccessMessage('');
    setErrorMessage(getFriendlyAuthError(error));
    setMascotMood(isCredentialFailure(error) ? 'sad' : 'confused');
  };

  const handleGoogleLogin = async () => {
    if (isBusy) return;
    setActiveAction('google');
    setErrorMessage('');
    setSuccessMessage('');

    try {
      await loginWithGoogle();
      celebrateAndEnterHome('Signed in with Google. Heading into the kitchen...');
    } catch (error) {
      handleAuthFailure(error);
    } finally {
      setActiveAction(null);
    }
  };

  const handleEmailSubmit = async (event) => {
    event.preventDefault();
    if (isBusy) return;

    setActiveAction('email');
    setErrorMessage('');
    setSuccessMessage('');

    try {
      if (mode === 'signup') {
        await signupWithEmail(email, password, name);
        celebrateAndEnterHome('Account created. Welcome to Recipe Book!');
      } else {
        await loginWithEmail(email, password);
        celebrateAndEnterHome('Welcome back! Opening your recipes...');
      }
    } catch (error) {
      handleAuthFailure(error);
    } finally {
      setActiveAction(null);
    }
  };

  const handleForgotPassword = async () => {
    if (isBusy) return;
    setActiveAction('reset');
    setErrorMessage('');
    setSuccessMessage('');

    try {
      await resetPassword(email);
      setMascotMood('happy');
      setSuccessMessage(
        'Password reset email sent. Check your inbox and spam folder.'
      );
    } catch (error) {
      handleAuthFailure(error);
    } finally {
      setActiveAction(null);
    }
  };

  const handleGuestContinue = () => {
    if (isBusy) return;
    setActiveAction('guest');
    continueAsGuest();
    navigate('/home');
  };

  return (
    <main className="min-h-screen bg-bg text-ink">
      <div className="wrap flex min-h-screen flex-col justify-between py-6 sm:py-8">
        {/* Top bar: brand mark left, compact backend status badge tucked on the right */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-sm bg-accent text-accent-ink font-display text-[17px] font-medium"
              aria-hidden="true"
            >
              R
            </span>
            <span className="font-display text-[21px] font-medium tracking-tight text-ink">
              Recipe Book
            </span>
          </div>

          <div
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 text-[13px] font-medium ${
              backendStatus === 'connected'
                ? 'border-green/30 bg-green-soft text-green'
                : backendStatus === 'offline'
                  ? 'border-error/30 bg-error-soft text-error'
                  : 'border-line-strong bg-surface text-muted'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                backendStatus === 'connected'
                  ? 'bg-green'
                  : backendStatus === 'offline'
                    ? 'bg-error'
                    : 'bg-muted animate-pulse'
              }`}
              aria-hidden="true"
            />
            <span>
              {backendStatus === 'connected'
                ? 'Backend connected'
                : backendStatus === 'offline'
                  ? 'Backend offline'
                  : 'Checking API'}
            </span>
          </div>
        </header>

        {/* Centered Entrance Composition */}
        <section
          aria-label="Welcome and sign in"
          className="my-auto grid grid-cols-1 items-center gap-8 py-4 lg:grid-cols-12 lg:gap-12"
        >
          {/* Left / Center: Chef Mascot + Friendly Intro */}
          <div className="flex flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
            <ChefMascot
              className="mb-4"
              mood={mascotMood}
              waveKey={waveKey}
            />

            <span className="mb-3 inline-flex items-center rounded-pill border border-line bg-surface px-3 py-1 text-[13px] font-medium text-ink">
              3D recipe books + AI cooking tutor
            </span>

            <h1 className="mb-3 max-w-md text-[38px] leading-[1.06] sm:text-[48px]">
              Recipe Book
            </h1>

            <p className="max-w-md text-[18px] leading-relaxed text-muted">
              Open interactive dish books, switch to low-oil healthy swaps, and cook step by step with an AI tutor beside you.
            </p>
          </div>

          {/* Right / Below: Hairline Firebase Login Card */}
          <div className="mx-auto w-full max-w-md lg:col-span-6 lg:mx-0 lg:ml-auto">
            <Card className="p-6 sm:p-7">
              <div className="mb-4 flex flex-col gap-1">
                <h2 className="text-[24px] leading-tight text-ink">
                  {mode === 'signup' ? 'Create your kitchen account' : 'Step into the kitchen'}
                </h2>
                <p className="text-[14px] text-muted">
                  Sign in to save favorites and chat history, or explore as a guest.
                </p>
              </div>

              {/* Friendly notice if Firebase env vars are not set yet */}
              {!isFirebaseConfigured && (
                <div
                  role="status"
                  className="mb-4 rounded-sm border border-yellow/40 bg-yellow-soft px-4 py-2.5 text-[13px] leading-relaxed text-yellow-ink"
                >
                  Firebase keys are not set in <code className="font-medium">frontend/.env</code> yet. You can still enter using <strong>Continue as guest</strong> below.
                </div>
              )}

              {/* Continue with Google */}
              <Button
                variant="secondary"
                className="w-full"
                loading={activeAction === 'google'}
                disabled={isBusy}
                onClick={handleGoogleLogin}
              >
                {activeAction !== 'google' && (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                )}
                <span>
                  {activeAction === 'google'
                    ? 'Signing in with Google...'
                    : 'Continue with Google'}
                </span>
              </Button>

              <div className="my-4 flex items-center gap-3 text-[13px] text-muted">
                <span className="h-px flex-1 bg-line" aria-hidden="true" />
                <span>or use email</span>
                <span className="h-px flex-1 bg-line" aria-hidden="true" />
              </div>

              {/* Log in / Sign up toggle */}
              <div
                role="tablist"
                aria-label="Email authentication mode"
                className="mb-4 grid grid-cols-2 gap-1 rounded-sm border border-line bg-surface p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  disabled={isBusy}
                  onClick={() => handleModeSwitch('login')}
                  className={`h-10 rounded-sm text-[14px] font-medium transition-colors duration-fast cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                    mode === 'login'
                      ? 'bg-card text-ink border border-line'
                      : 'text-muted hover:text-ink border border-transparent'
                  }`}
                >
                  Log in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  disabled={isBusy}
                  onClick={() => handleModeSwitch('signup')}
                  className={`h-10 rounded-sm text-[14px] font-medium transition-colors duration-fast cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                    mode === 'signup'
                      ? 'bg-card text-ink border border-line'
                      : 'text-muted hover:text-ink border border-transparent'
                  }`}
                >
                  Sign up
                </button>
              </div>

              {/* Error or success feedback */}
              {errorMessage && (
                <div
                  role="alert"
                  className="mb-4 rounded-sm border border-error/30 bg-error-soft px-4 py-3 text-[14px] leading-snug text-error"
                >
                  {errorMessage}
                </div>
              )}

              {successMessage && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mb-4 rounded-sm border border-green/30 bg-green-soft px-4 py-3 text-[14px] leading-snug text-green"
                >
                  {successMessage}
                </div>
              )}

              <form onSubmit={handleEmailSubmit} className="flex flex-col gap-4" noValidate>
                {mode === 'signup' && (
                  <Input
                    label="Your name"
                    type="text"
                    autoComplete="name"
                    placeholder="Shalika Shahana"
                    disabled={isBusy}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      clearFeedback();
                    }}
                  />
                )}

                <Input
                  label="Email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  disabled={isBusy}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFeedback();
                  }}
                />

                <div className="flex flex-col gap-1.5">
                  <Input
                    label="Password"
                    type="password"
                    autoComplete={
                      mode === 'signup' ? 'new-password' : 'current-password'
                    }
                    placeholder={
                      mode === 'signup'
                        ? 'Create a password (6+ characters)'
                        : 'Enter your password'
                    }
                    disabled={isBusy}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFeedback();
                    }}
                  />

                  {mode === 'login' && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={handleForgotPassword}
                        className="inline-flex min-h-[36px] items-center px-1 text-[13px] font-medium text-muted underline-offset-4 hover:text-accent hover:underline cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {activeAction === 'reset'
                          ? 'Sending reset email...'
                          : 'Forgot password?'}
                      </button>
                    </div>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  className="mt-1 w-full"
                  loading={activeAction === 'email'}
                  disabled={isBusy}
                >
                  {activeAction === 'email'
                    ? mode === 'signup'
                      ? 'Creating account...'
                      : 'Logging in...'
                    : mode === 'signup'
                      ? 'Create account'
                      : 'Log in'}
                </Button>
              </form>

              <div className="mt-4 flex justify-center border-t border-line pt-4">
                <Button
                  variant="ghost"
                  className="w-full text-muted hover:text-ink"
                  loading={activeAction === 'guest'}
                  disabled={isBusy}
                  onClick={handleGuestContinue}
                >
                  Continue as guest
                </Button>
              </div>
            </Card>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4 text-[13px] text-muted">
          <span>Recipe Book</span>
          <span>6 dishes ready on the landing table</span>
        </footer>
      </div>
    </main>
  );
}
