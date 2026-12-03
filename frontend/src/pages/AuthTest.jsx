// TODO: remove or admin-protect this page before deploying
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { Navbar } from '../components/Navbar';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

function ResultBadge({ status }) {
  if (status === 'success') {
    return (
      <span className="inline-flex items-center rounded-pill border border-green/30 bg-green-soft px-3 py-1 text-[13px] font-medium text-green">
        Success
      </span>
    );
  }
  if (status === 'failure') {
    return (
      <span className="inline-flex items-center rounded-pill border border-error/30 bg-error-soft px-3 py-1 text-[13px] font-medium text-error">
        Failure
      </span>
    );
  }
  if (status === 'running') {
    return (
      <span className="inline-flex items-center rounded-pill border border-line-strong bg-surface px-3 py-1 text-[13px] font-medium text-muted">
        Checking...
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-pill border border-line bg-surface px-3 py-1 text-[13px] font-medium text-muted">
      Not tested
    </span>
  );
}

/**
 * Hidden end-to-end Firebase authentication diagnostic page ("/auth-test").
 * Shows current frontend user state and tests backend GET /me & GET /admin/ping.
 */
export function AuthTest() {
  // TODO: remove or admin-protect this page before deploying
  const {
    user,
    loading: authLoading,
    isGuest,
    isFirebaseConfigured,
    logout,
  } = useAuth();

  const [meResult, setMeResult] = useState({
    status: 'idle',
    httpStatus: null,
    data: null,
    error: '',
  });

  const [adminResult, setAdminResult] = useState({
    status: 'idle',
    httpStatus: null,
    data: null,
    error: '',
  });

  const [unauthResult, setUnauthResult] = useState({
    status: 'idle',
    httpStatus: null,
    data: null,
    error: '',
  });

  const [isRunningAll, setIsRunningAll] = useState(false);
  const [isTestingNoToken, setIsTestingNoToken] = useState(false);

  const runBackendChecks = useCallback(async () => {
    setIsRunningAll(true);
    setMeResult({ status: 'running', httpStatus: null, data: null, error: '' });
    setAdminResult({ status: 'running', httpStatus: null, data: null, error: '' });

    const [meOutcome, adminOutcome] = await Promise.allSettled([
      apiRequest('/me', { method: 'GET' }),
      apiRequest('/admin/ping', { method: 'GET' }),
    ]);

    if (meOutcome.status === 'fulfilled') {
      setMeResult({
        status: 'success',
        httpStatus: 200,
        data: meOutcome.value,
        error: '',
      });
    } else {
      setMeResult({
        status: 'failure',
        httpStatus: meOutcome.reason?.status || null,
        data: null,
        error: meOutcome.reason?.message || 'Request failed.',
      });
    }

    if (adminOutcome.status === 'fulfilled') {
      setAdminResult({
        status: 'success',
        httpStatus: 200,
        data: adminOutcome.value,
        error: '',
      });
    } else {
      setAdminResult({
        status: 'failure',
        httpStatus: adminOutcome.reason?.status || null,
        data: null,
        error: adminOutcome.reason?.message || 'Request failed.',
      });
    }

    setIsRunningAll(false);
  }, []);

  const runNoTokenMeCheck = async () => {
    setIsTestingNoToken(true);
    setUnauthResult({ status: 'running', httpStatus: null, data: null, error: '' });

    try {
      const payload = await apiRequest('/me', {
        method: 'GET',
        skipAuth: true,
      });
      setUnauthResult({
        status: 'failure',
        httpStatus: 200,
        data: payload,
        error: 'Expected HTTP 401 without a token, but request succeeded.',
      });
    } catch (error) {
      const code = error?.status || null;
      setUnauthResult({
        status: code === 401 ? 'success' : 'failure',
        httpStatus: code,
        data: null,
        error: error?.message || 'Request failed.',
      });
    } finally {
      setIsTestingNoToken(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      runBackendChecks();
    }
  }, [authLoading, user?.uid, runBackendChecks]);

  const sessionLabel = authLoading
    ? 'Checking session...'
    : user
      ? 'Signed in'
      : isGuest
        ? 'Guest mode'
        : 'Signed out';

  return (
    <div className="min-h-screen bg-bg text-ink">
      <Navbar />

      <main className="wrap pt-28 pb-16">
        {/* TODO: remove or admin-protect this page before deploying */}
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
          <div className="flex flex-col gap-2">
            <p className="text-[13px] font-medium text-muted">
              Diagnostics · /auth-test
            </p>
            <h1 className="text-[32px] leading-tight sm:text-[40px]">
              Authentication Verification
            </h1>
            <p className="max-w-2xl text-[16px] text-muted">
              Checks your current Firebase session on the frontend and verifies token and admin checks against the FastAPI backend.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              loading={isRunningAll}
              disabled={authLoading}
              onClick={runBackendChecks}
            >
              Re-run checks
            </Button>
            <Link to="/home" className="rb-btn rb-btn--secondary">
              Go to home
            </Link>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* 1. Frontend Auth State */}
          <Card className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[22px]">Frontend Session</h2>
              <span
                className={`inline-flex items-center rounded-pill border px-3 py-1 text-[13px] font-medium ${
                  user
                    ? 'border-green/30 bg-green-soft text-green'
                    : isGuest
                      ? 'border-yellow/40 bg-yellow-soft text-yellow-ink'
                      : 'border-line-strong bg-surface text-muted'
                }`}
              >
                {sessionLabel}
              </span>
            </div>

            <dl className="grid grid-cols-1 gap-3 border-t border-line pt-4 text-[14px]">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Firebase config</dt>
                <dd className="font-medium text-ink">
                  {isFirebaseConfigured ? 'Configured' : 'Missing in frontend/.env'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Name</dt>
                <dd className="font-medium text-ink">
                  {user?.displayName || (isGuest ? 'Guest visitor' : '—')}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Email</dt>
                <dd className="font-medium text-ink">{user?.email || '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Firebase UID</dt>
                <dd className="font-mono text-[13px] text-ink">
                  {user?.uid || '—'}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-3 border-t border-line pt-4">
              {user || isGuest ? (
                <Button
                  variant="secondary"
                  onClick={logout}
                  disabled={isRunningAll}
                >
                  Log out
                </Button>
              ) : (
                <Link to="/" className="rb-btn rb-btn--secondary">
                  Open login page
                </Link>
              )}
            </div>
          </Card>

          {/* 2. Backend GET /me Check */}
          <Card className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[22px]">Backend Token Check</h2>
                <p className="text-[13px] text-muted">GET /me (Bearer token required)</p>
              </div>
              <ResultBadge status={meResult.status} />
            </div>

            {meResult.status === 'success' && (
              <div className="rounded-sm border border-green/30 bg-green-soft p-4 text-[14px] text-green">
                <p className="m-0 mb-2 font-medium">
                  Token accepted by backend (HTTP {meResult.httpStatus})
                </p>
                <pre className="m-0 overflow-x-auto text-[13px] text-ink">
                  {JSON.stringify(meResult.data, null, 2)}
                </pre>
              </div>
            )}

            {meResult.status === 'failure' && (
              <div className="rounded-sm border border-error/30 bg-error-soft p-4 text-[14px] text-error">
                <p className="m-0 mb-1 font-medium">
                  Token rejected{meResult.httpStatus ? ` (HTTP ${meResult.httpStatus})` : ''}
                </p>
                <p className="m-0 text-[13px]">{meResult.error}</p>
              </div>
            )}

            {meResult.status === 'running' && (
              <p className="m-0 text-[14px] text-muted">Calling GET /me...</p>
            )}
          </Card>

          {/* 3. Backend GET /admin/ping Check */}
          <Card className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[22px]">Admin Authorization Check</h2>
                <p className="text-[13px] text-muted">GET /admin/ping (ADMIN_EMAILS only)</p>
              </div>
              <ResultBadge status={adminResult.status} />
            </div>

            {adminResult.status === 'success' && (
              <div className="rounded-sm border border-green/30 bg-green-soft p-4 text-[14px] text-green">
                <p className="m-0 mb-2 font-medium">
                  Admin access confirmed (HTTP {adminResult.httpStatus})
                </p>
                <pre className="m-0 overflow-x-auto text-[13px] text-ink">
                  {JSON.stringify(adminResult.data, null, 2)}
                </pre>
              </div>
            )}

            {adminResult.status === 'failure' && (
              <div className="rounded-sm border border-error/30 bg-error-soft p-4 text-[14px] text-error">
                <p className="m-0 mb-1 font-medium">
                  Admin check failed{adminResult.httpStatus ? ` (HTTP ${adminResult.httpStatus})` : ''}
                </p>
                <p className="m-0 text-[13px]">{adminResult.error}</p>
              </div>
            )}

            {adminResult.status === 'running' && (
              <p className="m-0 text-[14px] text-muted">Calling GET /admin/ping...</p>
            )}
          </Card>

          {/* 4. Unauthenticated 401 Check */}
          <Card className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[22px]">No-Token Check (Expect 401)</h2>
                <p className="text-[13px] text-muted">
                  Calls GET /me without sending an Authorization header
                </p>
              </div>
              <ResultBadge status={unauthResult.status} />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                loading={isTestingNoToken}
                onClick={runNoTokenMeCheck}
              >
                Test GET /me without token
              </Button>
            </div>

            {unauthResult.status === 'success' && (
              <div className="rounded-sm border border-green/30 bg-green-soft p-4 text-[14px] text-green">
                <p className="m-0 mb-1 font-medium">
                  Blocked cleanly as expected (HTTP {unauthResult.httpStatus})
                </p>
                <p className="m-0 text-[13px]">{unauthResult.error}</p>
              </div>
            )}

            {unauthResult.status === 'failure' && (
              <div className="rounded-sm border border-error/30 bg-error-soft p-4 text-[14px] text-error">
                <p className="m-0 mb-1 font-medium">
                  Unexpected response{unauthResult.httpStatus ? ` (HTTP ${unauthResult.httpStatus})` : ''}
                </p>
                <p className="m-0 text-[13px]">{unauthResult.error}</p>
              </div>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}
