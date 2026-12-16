import React, { useState } from 'react';
import type { OperatorSession } from '../types/crm';

export function LoginScreen({
  agencyName,
  onSignIn,
}: {
  agencyName: string;
  onSignIn: (email: string, displayName: string, role: OperatorSession['role']) => void;
}) {
  const [role, setRole] = useState<OperatorSession['role']>('Tenant Operator');
  const [displayName, setDisplayName] = useState('Krishna Devireddy');
  const [email, setEmail] = useState('ops@kaveritravels.example.in');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSignIn(email, displayName, role);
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

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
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

          <p className="text-xs text-slate-500 text-center">
            Workspace data persists locally in this browser session.
          </p>
        </form>
      </div>
    </div>
  );
}
