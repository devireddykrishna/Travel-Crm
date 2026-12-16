import React, { useState } from 'react';
import type { OperatorSession } from '../types/crm';

export function LoginScreen({
  agencyName,
  onSignIn,
  onGoogleSignIn,
}: {
  agencyName: string;
  onSignIn: (email: string, displayName: string, role: OperatorSession['role']) => void;
  onGoogleSignIn: () => Promise<void>;
}) {
  const [role, setRole] = useState<OperatorSession['role']>('Tenant Operator');
  const [displayName, setDisplayName] = useState('Fleet Operator');
  const [email, setEmail] = useState('operator@fleetcrm.local');
  const [authError, setAuthError] = useState<string>('');
  const [signingIn, setSigningIn] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSignIn(email, displayName, role);
  };

  const handleGoogleClick = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await onGoogleSignIn();
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'Google Sign-In could not be completed.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-8">
        <div className="pb-6 border-b border-slate-200">
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">FleetCRM</h1>
          <p className="mt-1 text-sm text-slate-500">
            Travel CRM &amp; Admin Operations Command Center
          </p>
        </div>

        <div className="mt-6 space-y-4">
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void handleGoogleClick()}
            className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            {signingIn ? 'Signing in...' : 'Sign in with Google'}
          </button>

          {authError && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
              {authError}
            </p>
          )}

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-slate-400">
              or continue locally
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-5">
          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">
              Workspace Access Mode
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-md">
              {(['Tenant Operator', 'Master Admin'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setRole(option)}
                  className={`px-3 py-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    role === option
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="login-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              Operator Name
            </label>
            <input
              id="login-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 mb-1.5">
              Work Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Open {agencyName}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
