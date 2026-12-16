import { useState } from 'react';
import type { NavSection } from './types/crm';
import { useCrmStore } from './store/useCrmStore';
import { AppShell } from './components/AppShell';
import { LoginScreen } from './components/LoginScreen';
import { DashboardOverview } from './components/DashboardOverview';
import { BookingsSection } from './components/BookingsSection';
import { InvoicesSection } from './components/InvoicesSection';
import { DriversSection } from './components/DriversSection';
import { VehiclesSection } from './components/VehiclesSection';
import { LeadsSection } from './components/LeadsSection';
import { CustomersSection } from './components/CustomersSection';
import { PaymentsSection } from './components/PaymentsSection';
import { ExpensesSection } from './components/ExpensesSection';
import { SettingsSection } from './components/SettingsSection';

export function App() {
  const store = useCrmStore();
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [pendingCreate, setPendingCreate] = useState<{ section: NavSection; nonce: number }>({
    section: 'dashboard',
    nonce: 0,
  });
  const [bannerNotice, setBannerNotice] = useState<string>('');

  if (!store.session) {
    return (
      <LoginScreen
        agencyName={store.workspace.agencyName}
        onSignIn={store.signInOperator}
        onGoogleSignIn={store.signInWithGoogleAccount}
      />
    );
  }

  const triggerCreateIn = (section: NavSection) => {
    setActiveSection(section);
    setPendingCreate((prev) => ({ section, nonce: prev.nonce + 1 }));
  };

  const triggerFor = (section: NavSection) =>
    pendingCreate.section === section ? pendingCreate.nonce : 0;

  const primaryActionBySection: Partial<Record<NavSection, { label: string; action: () => void }>> = {
    dashboard: { label: 'New Booking', action: () => triggerCreateIn('bookings') },
    bookings: { label: 'New Booking', action: () => triggerCreateIn('bookings') },
    invoices: { label: 'Generate New Invoice', action: () => triggerCreateIn('invoices') },
    drivers: { label: 'Add Driver', action: () => triggerCreateIn('drivers') },
    vehicles: { label: 'Add Vehicle', action: () => triggerCreateIn('vehicles') },
    leads: { label: 'Add Lead', action: () => triggerCreateIn('leads') },
    customers: { label: 'Add Customer', action: () => triggerCreateIn('customers') },
    payments: { label: 'Record Payment', action: () => triggerCreateIn('payments') },
    expenses: { label: 'Add Expense', action: () => triggerCreateIn('expenses') },
  };

  const currentAction = primaryActionBySection[activeSection];

  return (
    <AppShell
      activeSection={activeSection}
      onSelectSection={(section) => {
        setActiveSection(section);
        setPendingCreate((prev) => ({ section: 'dashboard', nonce: prev.nonce }));
        setBannerNotice('');
      }}
      session={store.session}
      workspace={store.workspace}
      counts={{
        bookings: store.bookings.length,
        drivers: store.drivers.length,
        vehicles: store.vehicles.length,
        leads: store.leads.length,
        customers: store.customers.length,
        payments: store.payments.length,
      }}
      primaryActionLabel={currentAction?.label}
      onPrimaryAction={currentAction?.action}
      isCloudAuthenticated={store.isCloudAuthenticated}
      onGoogleSignIn={store.signInWithGoogleAccount}
      onSignOut={store.signOutOperator}
    >
      {bannerNotice && (
        <div className="mb-6 flex items-center justify-between gap-4 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium px-4 py-3 rounded-md no-print">
          <span>{bannerNotice}</span>
          <button
            type="button"
            onClick={() => setBannerNotice('')}
            className="text-emerald-700 hover:text-emerald-900 underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {activeSection === 'dashboard' && (
        <DashboardOverview
          bookings={store.bookings}
          drivers={store.drivers}
          vehicles={store.vehicles}
          leads={store.leads}
          customers={store.customers}
          payments={store.payments}
          workspace={store.workspace}
          onNavigate={setActiveSection}
          onQuickNewBooking={() => triggerCreateIn('bookings')}
          onQuickNewLead={() => triggerCreateIn('leads')}
          onQuickNewPayment={() => triggerCreateIn('payments')}
        />
      )}

      {activeSection === 'bookings' && (
        <BookingsSection
          bookings={store.bookings}
          drivers={store.drivers}
          vehicles={store.vehicles}
          customers={store.customers}
          workspace={store.workspace}
          externalCreateTrigger={triggerFor('bookings')}
          onSave={store.saveBooking}
          onDelete={store.deleteBooking}
        />
      )}

      {activeSection === 'invoices' && (
        <InvoicesSection
          bookings={store.bookings}
          drivers={store.drivers}
          vehicles={store.vehicles}
          customers={store.customers}
          workspace={store.workspace}
          externalCreateTrigger={triggerFor('invoices')}
          onSave={store.saveBooking}
          onDelete={store.deleteBooking}
        />
      )}

      {activeSection === 'drivers' && (
        <DriversSection
          drivers={store.drivers}
          vehicles={store.vehicles}
          externalCreateTrigger={triggerFor('drivers')}
          onSave={store.saveDriver}
          onDelete={store.deleteDriver}
        />
      )}

      {activeSection === 'vehicles' && (
        <VehiclesSection
          vehicles={store.vehicles}
          externalCreateTrigger={triggerFor('vehicles')}
          onSave={store.saveVehicle}
          onDelete={store.deleteVehicle}
        />
      )}

      {activeSection === 'leads' && (
        <LeadsSection
          leads={store.leads}
          externalCreateTrigger={triggerFor('leads')}
          onSave={store.saveLead}
          onDelete={store.deleteLead}
          onConvertToBooking={(lead) => {
            const created = store.convertLeadToBooking(lead);
            setActiveSection('bookings');
            setBannerNotice(
              `Converted lead "${lead.clientName}" into active booking (${created.vehicleNumber}).`,
            );
          }}
        />
      )}

      {activeSection === 'customers' && (
        <CustomersSection
          customers={store.customers}
          externalCreateTrigger={triggerFor('customers')}
          onSave={store.saveCustomer}
          onDelete={store.deleteCustomer}
        />
      )}

      {activeSection === 'payments' && (
        <PaymentsSection
          payments={store.payments}
          bookings={store.bookings}
          externalCreateTrigger={triggerFor('payments')}
          onSave={store.savePayment}
          onDelete={store.deletePayment}
        />
      )}

      {activeSection === 'expenses' && (
        <ExpensesSection
          bookings={store.bookings}
          payments={store.payments}
          externalCreateTrigger={triggerFor('expenses')}
          onSaveBooking={store.saveBooking}
          onSavePayment={store.savePayment}
          onDeletePayment={store.deletePayment}
        />
      )}

      {activeSection === 'settings' && (
        <SettingsSection
          workspace={store.workspace}
          onSaveWorkspace={store.saveWorkspace}
          onExportJson={store.exportWorkspaceJson}
          onImportJson={store.importWorkspaceJson}
          onResetSample={store.resetToSampleData}
          onClearAll={store.clearAllRecords}
        />
      )}
    </AppShell>
  );
}

export default App;
