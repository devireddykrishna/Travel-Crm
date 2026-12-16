import React, { useState } from 'react';
import {
  Building2,
  CalendarRange,
  CarFront,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Receipt,
  Settings,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { NavSection, OperatorSession, WorkspaceProfile } from '../types/crm';

interface NavItem {
  id: NavSection;
  label: string;
  count?: number;
  icon: React.ComponentType<{ className?: string }>;
}

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Command Center',
  bookings: 'Bookings & GST Billing',
  invoices: 'Invoices History',
  drivers: 'Drivers Roster',
  vehicles: 'Fleet & Maintenance',
  leads: 'Leads Pipeline',
  customers: 'Customers & Corporate Accounts',
  payments: 'Operational Payments Ledger',
  expenses: 'Expenses Report',
  settings: 'Workspace & Subscription',
};

export function AppShell({
  activeSection,
  onSelectSection,
  session,
  workspace,
  counts,
  primaryActionLabel,
  onPrimaryAction,
  isCloudAuthenticated,
  onGoogleSignIn,
  onSignOut,
  children,
}: {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  session: OperatorSession;
  workspace: WorkspaceProfile;
  counts: {
    bookings: number;
    drivers: number;
    vehicles: number;
    leads: number;
    customers: number;
    payments: number;
  };
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  isCloudAuthenticated?: boolean;
  onGoogleSignIn?: () => Promise<void>;
  onSignOut: () => void;
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'bookings', label: 'Bookings & GST', count: counts.bookings, icon: CalendarRange },
    { id: 'invoices', label: 'Invoices History', count: counts.bookings, icon: FileText },
    { id: 'drivers', label: 'Drivers Roster', count: counts.drivers, icon: Users },
    { id: 'vehicles', label: 'Fleet Vehicles', count: counts.vehicles, icon: CarFront },
    { id: 'leads', label: 'Leads Pipeline', count: counts.leads, icon: UserPlus },
    { id: 'customers', label: 'Customers', count: counts.customers, icon: Building2 },
    { id: 'payments', label: 'Payments Ledger', count: counts.payments, icon: CreditCard },
    { id: 'expenses', label: 'Expenses', icon: Receipt },
    { id: 'settings', label: 'Workspace Settings', icon: Settings },
  ];

  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 py-5 border-b border-slate-200">
        <div className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
          FleetCRM
        </div>
        <div className="mt-1 text-xs text-slate-500 truncate">{workspace.agencyName}</div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span
                  className={`text-xs font-mono tabular-nums ${
                    active ? 'text-slate-300' : 'text-slate-400'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 space-y-2">
        <div className="text-xs font-medium text-slate-900 truncate">{session.displayName}</div>
        <div className="text-xs text-slate-500 truncate">
          {isCloudAuthenticated ? session.email : `${session.role} · ${workspace.subPlanName}`}
        </div>
        {!isCloudAuthenticated && onGoogleSignIn && (
          <button
            type="button"
            onClick={() => void onGoogleSignIn()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            Sign in with Google
          </button>
        )}
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          {isCloudAuthenticated ? 'Sign Out' : 'Switch Account'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 no-print">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-3 p-1.5 text-slate-500 hover:text-slate-900"
            >
              <X className="w-4 h-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-md cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                {workspace.invoicePrefix}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="text-base font-semibold text-slate-900 truncate">
                {SECTION_TITLES[activeSection]}
              </h1>
            </div>
          </div>

          {primaryActionLabel && onPrimaryAction && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {primaryActionLabel}
            </button>
          )}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
