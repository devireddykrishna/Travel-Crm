import { ArrowRight } from 'lucide-react';
import type {
  Booking,
  Customer,
  Driver,
  Lead,
  NavSection,
  PaymentRecord,
  Vehicle,
  WorkspaceProfile,
} from '../types/crm';
import { VEHICLE_CATEGORIES } from '../types/crm';
import { formatDateDisplay, formatINR, formatNumber, getExpiryState } from '../utils/formatters';
import { SemanticStatus } from './ui/Primitives';

export function DashboardOverview({
  bookings,
  drivers,
  vehicles,
  leads,
  customers,
  payments,
  workspace,
  onNavigate,
  onQuickNewBooking,
  onQuickNewLead,
  onQuickNewPayment,
}: {
  bookings: Booking[];
  drivers: Driver[];
  vehicles: Vehicle[];
  leads: Lead[];
  customers: Customer[];
  payments: PaymentRecord[];
  workspace: WorkspaceProfile;
  onNavigate: (section: NavSection) => void;
  onQuickNewBooking: () => void;
  onQuickNewLead: () => void;
  onQuickNewPayment: () => void;
}) {
  const nonCancelled = bookings.filter((b) => b.tripStatus !== 'Cancelled');
  const totalRevenue = nonCancelled.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalGst = nonCancelled.reduce((sum, b) => sum + b.gstAmount, 0);
  const totalTripExpenses = nonCancelled.reduce((sum, b) => sum + b.expenseAmount, 0);
  const totalOpsPayments = payments
    .filter((p) => p.paymentStatus === 'Paid')
    .reduce((sum, p) => sum + p.amount, 0);
  const pendingReceivables = nonCancelled
    .filter((b) => b.paymentStatus === 'Pending')
    .reduce((sum, b) => sum + b.totalAmount, 0);
  const netTripMargin = totalRevenue - totalTripExpenses;

  const activeTrips = bookings.filter((b) => b.tripStatus === 'Active');
  const availableDrivers = drivers.filter((d) => d.status === 'Available').length;
  const availableVehicles = vehicles.filter((v) => v.status === 'Available').length;
  const maintenanceVehicles = vehicles.filter((v) => v.status === 'Maintenance').length;
  const openLeads = leads.filter((l) => l.status === 'New' || l.status === 'Quoted');

  // Vehicle compliance / service alerts
  const complianceAlerts = vehicles
    .flatMap((v) => {
      const checks: { vehicle: Vehicle; label: string; date: string; state: 'expired' | 'soon' }[] = [];
      const items = [
        { label: 'Next Service', date: v.nextServiceDate },
        { label: 'Insurance Expiry', date: v.insuranceExpiryDate },
        { label: 'Fitness Expiry', date: v.fitnessExpiryDate },
        { label: 'Pollution / PUC', date: v.pollutionExpiryDate },
      ];
      for (const item of items) {
        const state = getExpiryState(item.date, 30);
        if (state === 'expired' || state === 'soon') {
          checks.push({ vehicle: v, label: item.label, date: item.date, state });
        }
      }
      return checks;
    })
    .slice(0, 6);

  // Category revenue breakdown
  const categoryBreakdown = VEHICLE_CATEGORIES.map((category) => {
    const catBookings = nonCancelled.filter((b) => b.vehicleCategory === category);
    const revenue = catBookings.reduce((sum, b) => sum + b.totalAmount, 0);
    const expenses = catBookings.reduce((sum, b) => sum + b.expenseAmount, 0);
    const count = catBookings.length;
    const sharePct = totalRevenue > 0 ? Math.round((revenue / totalRevenue) * 100) : 0;
    return { category, count, revenue, expenses, sharePct };
  });

  return (
    <div className="space-y-8">
      {/* Header summary strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
            {workspace.agencyName}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            GSTIN <span className="font-mono text-slate-700">{workspace.agencyGstin || 'Not Configured'}</span>
            <span aria-hidden="true" className="mx-2">·</span>
            Default GST {workspace.defaultGstPercent}%
            <span aria-hidden="true" className="mx-2">·</span>
            {customers.length} Corporate &amp; Retail Accounts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onQuickNewLead}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            Add Lead
          </button>
          <button
            type="button"
            onClick={onQuickNewPayment}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            Record Payment
          </button>
          <button
            type="button"
            onClick={onQuickNewBooking}
            className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            Create Booking
          </button>
        </div>
      </div>

      {/* Primary KPI Grid — 4 columns */}
      <section aria-label="Key Financial and Fleet Metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500">Gross Billed Revenue</div>
            <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {formatINR(totalRevenue)}
            </div>
            <div className="mt-2 text-xs text-slate-500 tabular-nums">
              GST Collected {formatINR(totalGst)} · {nonCancelled.length} valid trips
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500">Net Trip Margin</div>
            <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700">
              {formatINR(netTripMargin)}
            </div>
            <div className="mt-2 text-xs text-slate-500 tabular-nums">
              Trip Expenses {formatINR(totalTripExpenses)} · Ops Paid {formatINR(totalOpsPayments)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500">Pending Receivables</div>
            <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-700">
              {formatINR(pendingReceivables)}
            </div>
            <div className="mt-2 text-xs text-slate-500 tabular-nums">
              {nonCancelled.filter((b) => b.paymentStatus === 'Pending').length} unpaid invoices
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500">Live Fleet Readiness</div>
            <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {activeTrips.length} Active Trips
            </div>
            <div className="mt-2 text-xs text-slate-500 tabular-nums">
              {availableDrivers}/{drivers.length} drivers free · {availableVehicles} vehicles ready
              {maintenanceVehicles > 0 ? ` · ${maintenanceVehicles} in service` : ''}
            </div>
          </div>
        </div>
      </section>

      {/* Two-Column Operational Split */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Active & Recent Bookings Table (2 cols) */}
        <section className="xl:col-span-2 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent Dispatch &amp; Trips</h3>
              <p className="text-xs text-slate-500">
                Real-time booking status, trip margin, and invoice settlement
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Customer &amp; Route</th>
                  <th className="py-2.5 px-4">Vehicle &amp; Driver</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Billed</th>
                  <th className="py-2.5 px-4 text-right">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {bookings.slice(0, 6).map((b) => {
                  const margin = b.totalAmount - b.expenseAmount;
                  return (
                    <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{b.customerName}</div>
                        <div className="text-xs text-slate-500">
                          {b.pickupLocation} → {b.dropLocation}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-mono text-xs text-slate-800">{b.vehicleNumber}</div>
                        <div className="text-xs text-slate-500">
                          {b.driverName} · {b.vehicleCategory}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-0.5">
                          <SemanticStatus
                            label={b.tripStatus}
                            tone={
                              b.tripStatus === 'Completed'
                                ? 'success'
                                : b.tripStatus === 'Active'
                                  ? 'info'
                                  : 'danger'
                            }
                          />
                          <span className="text-xs text-slate-500">
                            {b.paymentStatus} · {formatDateDisplay(b.tripDate)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(b.totalAmount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                        {formatINR(margin)}
                      </td>
                    </tr>
                  );
                })}
                {bookings.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                      No bookings recorded yet. Create a booking to populate live dispatch metrics.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column: Fleet Category Performance & Compliance Alerts */}
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">Revenue by Fleet Category</h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {formatNumber(nonCancelled.reduce((s, b) => s + b.distanceKm, 0))} km
              </span>
            </div>

            <div className="mt-4 space-y-4">
              {categoryBreakdown.map((row) => (
                <div key={row.category}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{row.category}</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {formatINR(row.revenue)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-700 rounded-full"
                      style={{ width: `${row.sharePct}%` }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                    <span>{row.count} bookings · {row.sharePct}% share</span>
                    <span>Exp {formatINR(row.expenses)}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">
                Compliance &amp; Open Pipeline
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('vehicles')}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap"
              >
                Fleet Log
              </button>
            </div>

            <div className="mt-3 divide-y divide-slate-100">
              {complianceAlerts.length > 0 ? (
                complianceAlerts.map((alert, idx) => (
                  <div key={`${alert.vehicle.id}-${idx}`} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 truncate">
                        {alert.vehicle.registrationNumber} · {alert.label}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {alert.vehicle.modelName}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <SemanticStatus
                        label={alert.state === 'expired' ? 'Overdue' : 'Due Soon'}
                        tone={alert.state === 'expired' ? 'danger' : 'warning'}
                      />
                      <div className="text-[11px] font-mono tabular-nums text-slate-500">
                        {formatDateDisplay(alert.date)}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="py-3 text-xs text-slate-500">
                  All vehicle service, insurance, fitness, and PUC dates are current.
                </p>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-600">
                <strong className="font-semibold text-slate-900 tabular-nums">{openLeads.length}</strong> open leads awaiting conversion
              </span>
              <button
                type="button"
                onClick={() => onNavigate('leads')}
                className="font-medium text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap"
              >
                Open Leads
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
