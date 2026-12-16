import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CarFront,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  Download,
  Eye,
  IndianRupee,
  MapPin,
  ParkingSquare,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Route,
  Search,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  User,
  Wallet,
  XCircle,
} from 'lucide-react';
import type {
  Booking,
  Customer,
  Driver,
  PaymentStatus,
  TripStatus,
  Vehicle,
  VehicleCategory,
  WorkspaceProfile,
} from '../types/crm';
import { VEHICLE_CATEGORIES } from '../types/crm';
import { formatINR, formatNumber, todayISO } from '../utils/formatters';
import { GstInvoiceModal } from './GstInvoiceModal';
import {
  EmptyState,
  FieldLabel,
  Modal,
  inputClass,
  selectClass,
} from './ui/Primitives';

type BookingFormState = Omit<
  Booking,
  'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
> & { id?: string };

type BookingStatusTab = 'All' | 'Completed' | 'Ongoing' | 'Upcoming' | 'Cancelled';
type DatePreset = 'all' | 'dec_half' | 'this_month' | 'custom';

function makeBlankBooking(defaultGstPercent: number): BookingFormState {
  return {
    customerName: '',
    companyName: '',
    customerAddress: '',
    customerPhone: '',
    pickupLocation: '',
    dropLocation: '',
    tripPackage: 'Outstation Package',
    pickupTime: '08:00 AM',
    vehicleCategory: 'Sedans',
    vehicleModel: '',
    vehicleNumber: '',
    driverName: '',
    driverPhone: '',
    tripStatus: 'Active',
    paymentStatus: 'Pending',
    paymentChannel: 'UPI',
    baseAmount: 0,
    tollCharges: 0,
    parkingCharges: 0,
    gstPercent: defaultGstPercent,
    gstAmount: 0,
    totalAmount: 0,
    expenseAmount: 0,
    fuelExpense: 0,
    driverBata: 0,
    tollExpense: 0,
    parkingExpense: 0,
    otherExpense: 0,
    expenseNotes: '',
    distanceKm: 0,
    tripDate: todayISO(),
  };
}

function formatDateDDMMYYYY(dateStr: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split('-');
    return `${d}-${m}-${y}`;
  }
  return dateStr || '—';
}

function getBookingBucket(b: Booking, today: string): Exclude<BookingStatusTab, 'All'> {
  if (b.tripStatus === 'Completed') return 'Completed';
  if (b.tripStatus === 'Cancelled') return 'Cancelled';
  if (b.tripDate && /^\d{4}-\d{2}-\d{2}$/.test(b.tripDate) && b.tripDate > today) {
    return 'Upcoming';
  }
  return 'Ongoing';
}

function VehicleThumbnail({ category }: { category: VehicleCategory }) {
  return (
    <div className="w-28 h-20 rounded-xl bg-gradient-to-b from-slate-50 to-slate-100 border border-slate-200 flex flex-col items-center justify-center shrink-0 px-2">
      <svg
        viewBox="0 0 120 56"
        className="w-20 h-11 text-slate-700"
        fill="none"
        aria-hidden="true"
      >
        {category === 'Tourist Travellers' ? (
          <>
            <rect x="12" y="12" width="94" height="28" rx="6" fill="#E2E8F0" stroke="#334155" strokeWidth="2" />
            <rect x="20" y="17" width="16" height="11" rx="2" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
            <rect x="40" y="17" width="18" height="11" rx="2" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
            <rect x="62" y="17" width="18" height="11" rx="2" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
            <path d="M84 17H97C100 17 102 22 102 28H84V17Z" fill="#DBEAFE" stroke="#64748B" strokeWidth="1.5" />
            <circle cx="32" cy="41" r="7" fill="#1E293B" />
            <circle cx="32" cy="41" r="3" fill="#CBD5E1" />
            <circle cx="88" cy="41" r="7" fill="#1E293B" />
            <circle cx="88" cy="41" r="3" fill="#CBD5E1" />
          </>
        ) : category === 'SUVs' || category === 'Compact SUVs' ? (
          <>
            <path
              d="M14 36V25L26 14H74L90 24L104 27C107 28 108 31 108 35V38H14V36Z"
              fill="#E2E8F0"
              stroke="#334155"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M30 17H52V25H22L30 17Z" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
            <path d="M56 17H72L84 25H56V17Z" fill="#DBEAFE" stroke="#64748B" strokeWidth="1.5" />
            <circle cx="32" cy="40" r="7.5" fill="#1E293B" />
            <circle cx="32" cy="40" r="3.2" fill="#CBD5E1" />
            <circle cx="88" cy="40" r="7.5" fill="#1E293B" />
            <circle cx="88" cy="40" r="3.2" fill="#CBD5E1" />
          </>
        ) : (
          <>
            <path
              d="M12 36V28L28 16H68L86 25L105 28C107 29 108 32 108 36V38H12V36Z"
              fill="#F1F5F9"
              stroke="#334155"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M32 19H52V26H24L32 19Z" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
            <path d="M56 19H67L81 26H56V19Z" fill="#DBEAFE" stroke="#64748B" strokeWidth="1.5" />
            <circle cx="32" cy="40" r="7" fill="#1E293B" />
            <circle cx="32" cy="40" r="3" fill="#CBD5E1" />
            <circle cx="88" cy="40" r="7" fill="#1E293B" />
            <circle cx="88" cy="40" r="3" fill="#CBD5E1" />
          </>
        )}
      </svg>
      <span className="text-[10px] font-medium text-slate-500 truncate max-w-full">
        {category}
      </span>
    </div>
  );
}

export function BookingsSection({
  bookings,
  drivers,
  vehicles,
  customers,
  workspace,
  externalCreateTrigger,
  onSave,
  onDelete,
}: {
  bookings: Booking[];
  drivers: Driver[];
  vehicles: Vehicle[];
  customers: Customer[];
  workspace: WorkspaceProfile;
  externalCreateTrigger: number;
  onSave: (draft: BookingFormState) => void;
  onDelete: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState<BookingStatusTab>('All');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [paymentFilter, setPaymentFilter] = useState<'All' | PaymentStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | VehicleCategory>('All');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customStart, setCustomStart] = useState('2026-12-01');
  const [customEnd, setCustomEnd] = useState('2026-12-15');
  const [dateMenuOpen, setDateMenuOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<BookingFormState>(() =>
    makeBlankBooking(workspace.defaultGstPercent ?? 5),
  );
  const [invoiceBooking, setInvoiceBooking] = useState<Booking | null>(null);
  const [detailBooking, setDetailBooking] = useState<Booking | null>(null);
  const [expenseEditBooking, setExpenseEditBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (externalCreateTrigger > 0) {
      setForm(makeBlankBooking(workspace.defaultGstPercent ?? 5));
      setModalOpen(true);
    }
  }, [externalCreateTrigger, workspace.defaultGstPercent]);

  const today = todayISO();

  const dateRange = useMemo(() => {
    if (datePreset === 'dec_half') {
      return { start: '2026-12-01', end: '2026-12-15', label: '01 Dec 2026 – 15 Dec 2026' };
    }
    if (datePreset === 'this_month') {
      return { start: '2026-12-01', end: '2026-12-31', label: '01 Dec 2026 – 31 Dec 2026' };
    }
    if (datePreset === 'custom') {
      return {
        start: customStart,
        end: customEnd,
        label: `${formatDateDDMMYYYY(customStart)} – ${formatDateDDMMYYYY(customEnd)}`,
      };
    }
    return { start: '', end: '', label: 'All Dates' };
  }, [datePreset, customStart, customEnd]);

  const inRange = (dateStr: string) => {
    if (!dateRange.start && !dateRange.end) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return true;
    if (dateRange.start && dateStr < dateRange.start) return false;
    if (dateRange.end && dateStr > dateRange.end) return false;
    return true;
  };

  // Base filtered (search + date + advanced filters, before status tab so pill counts stay accurate)
  const baseFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (!inRange(b.tripDate)) return false;
      if (paymentFilter !== 'All' && b.paymentStatus !== paymentFilter) return false;
      if (categoryFilter !== 'All' && b.vehicleCategory !== categoryFilter) return false;
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.companyName.toLowerCase().includes(q) ||
        b.pickupLocation.toLowerCase().includes(q) ||
        b.dropLocation.toLowerCase().includes(q) ||
        b.vehicleNumber.toLowerCase().includes(q) ||
        b.vehicleModel.toLowerCase().includes(q) ||
        b.driverName.toLowerCase().includes(q)
      );
    });
  }, [bookings, search, paymentFilter, categoryFilter, dateRange]);

  const tabCounts = useMemo(() => {
    const counts = { All: baseFiltered.length, Completed: 0, Ongoing: 0, Upcoming: 0, Cancelled: 0 };
    for (const b of baseFiltered) {
      counts[getBookingBucket(b, today)] += 1;
    }
    return counts;
  }, [baseFiltered, today]);

  const visibleBookings = useMemo(() => {
    if (statusTab === 'All') return baseFiltered;
    return baseFiltered.filter((b) => getBookingBucket(b, today) === statusTab);
  }, [baseFiltered, statusTab, today]);

  const summary = useMemo(() => {
    const valid = visibleBookings.filter((b) => b.tripStatus !== 'Cancelled');
    const revenue = valid.reduce((s, b) => s + b.totalAmount, 0);
    const expenses = valid.reduce((s, b) => s + b.expenseAmount, 0);
    return {
      count: visibleBookings.length,
      revenue,
      expenses,
      netProfit: revenue - expenses,
    };
  }, [visibleBookings]);

  const recalcBilling = (next: BookingFormState): BookingFormState => {
    const gstAmount = Math.round((next.baseAmount * next.gstPercent) / 100);
    const totalAmount = next.baseAmount + next.tollCharges + next.parkingCharges + gstAmount;
    const expenseAmount =
      next.fuelExpense +
      next.driverBata +
      next.tollExpense +
      next.parkingExpense +
      next.otherExpense;
    return { ...next, gstAmount, totalAmount, expenseAmount };
  };

  const updateBillingField = (patch: Partial<BookingFormState>) => {
    setForm((prev) => recalcBilling({ ...prev, ...patch }));
  };

  const openNew = () => {
    setForm(makeBlankBooking(workspace.defaultGstPercent ?? 5));
    setModalOpen(true);
  };

  const openEdit = (booking: Booking) => {
    setForm({ ...booking });
    setModalOpen(true);
  };

  const handleSelectVehicle = (reg: string) => {
    const v = vehicles.find((item) => item.registrationNumber === reg);
    if (!v) {
      setForm((prev) => ({ ...prev, vehicleNumber: reg }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      vehicleNumber: v.registrationNumber,
      vehicleModel: v.modelName,
      vehicleCategory: v.category,
    }));
  };

  const handleSelectDriver = (name: string) => {
    const d = drivers.find((item) => item.name === name);
    setForm((prev) => ({
      ...prev,
      driverName: name,
      driverPhone: d ? d.phone : prev.driverPhone,
    }));
  };

  const handleSelectCustomer = (customerId: string) => {
    const c = customers.find((item) => item.id === customerId);
    if (!c) return;
    setForm((prev) => ({
      ...prev,
      customerName: c.name,
      companyName: c.companyName,
      customerAddress: c.address,
      customerPhone: c.phone,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(recalcBilling(form));
    setModalOpen(false);
  };

  const togglePaymentStatus = (booking: Booking) => {
    onSave({
      ...booking,
      paymentStatus: booking.paymentStatus === 'Paid' ? 'Pending' : 'Paid',
    });
  };

  const handleSaveExpensesOnly = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseEditBooking) return;
    onSave(expenseEditBooking);
    setExpenseEditBooking(null);
  };

  return (
    <div className="space-y-5">
      {/* Page Title & Breadcrumb */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Booking History</h2>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
          <span>Home</span>
          <span aria-hidden="true">›</span>
          <span>Bookings</span>
          <span aria-hidden="true">›</span>
          <span className="text-slate-700 font-medium">Booking History</span>
        </div>
      </div>

      {/* Blue Gradient Hero Banner with Floating Summary Cards */}
      <section className="rounded-2xl bg-gradient-to-r from-blue-600 via-blue-600 to-blue-700 p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-white shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white tracking-tight">Booking History</h3>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-80 sm:flex-none">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                placeholder="Search by Customer, Booking ID, Vehicle, Route..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 text-xs text-slate-900 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-white/40 placeholder:text-slate-400"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowAdvancedFilters((v) => !v)}
              title="Toggle payment & category filters"
              aria-expanded={showAdvancedFilters}
              className={`p-2.5 rounded-lg border transition-colors cursor-pointer ${
                showAdvancedFilters || paymentFilter !== 'All' || categoryFilter !== 'All'
                  ? 'bg-blue-800 text-white border-white/40'
                  : 'bg-white text-slate-700 border-white hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-500/70 hover:bg-blue-500 border border-white/30 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              New Booking
            </button>
          </div>
        </div>

        {/* Collapsible Secondary Filters */}
        {showAdvancedFilters && (
          <div className="bg-white/10 border border-white/20 rounded-xl p-3 flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-white/90 font-medium">Payment:</span>
              <select
                aria-label="Filter by payment status"
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value as 'All' | PaymentStatus)}
                className="px-2.5 py-1.5 bg-white text-slate-800 rounded-md text-xs font-medium"
              >
                <option value="All">All Payments</option>
                <option value="Paid">Paid Only</option>
                <option value="Pending">Pending Only</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white/90 font-medium">Category:</span>
              <select
                aria-label="Filter by vehicle category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'All' | VehicleCategory)}
                className="px-2.5 py-1.5 bg-white text-slate-800 rounded-md text-xs font-medium"
              >
                <option value="All">All Categories</option>
                {VEHICLE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            {(paymentFilter !== 'All' || categoryFilter !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setPaymentFilter('All');
                  setCategoryFilter('All');
                }}
                className="text-white underline cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}

        {/* White Container with 4 Tinted KPI Summary Cards */}
        <div className="bg-white rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-3.5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-medium text-slate-600">Total Bookings</div>
              <div className="mt-0.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {summary.count}
              </div>
            </div>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-3.5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-medium text-slate-600">Total Revenue</div>
              <div className="mt-0.5 text-2xl font-bold font-mono tabular-nums text-emerald-700">
                {formatINR(summary.revenue)}
              </div>
            </div>
          </div>

          <div className="bg-rose-50/70 border border-rose-100 rounded-xl p-3.5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-medium text-slate-600">Total Expenses</div>
              <div className="mt-0.5 text-2xl font-bold font-mono tabular-nums text-rose-700">
                {formatINR(summary.expenses)}
              </div>
            </div>
          </div>

          <div className="bg-violet-50/70 border border-violet-100 rounded-xl p-3.5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-medium text-slate-600">Net Profit</div>
              <div
                className={`mt-0.5 text-2xl font-bold font-mono tabular-nums ${
                  summary.netProfit >= 0 ? 'text-violet-700' : 'text-rose-700'
                }`}
              >
                {formatINR(summary.netProfit)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Pills + Date Range Picker Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'All', label: 'All Bookings', icon: Calendar },
              { id: 'Completed', label: 'Completed', icon: CheckCircle2 },
              { id: 'Ongoing', label: 'Ongoing', icon: RefreshCw },
              { id: 'Upcoming', label: 'Upcoming', icon: Calendar },
              { id: 'Cancelled', label: 'Cancelled', icon: XCircle },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = statusTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>
                  {tab.label} ({tabCounts[tab.id]})
                </span>
              </button>
            );
          })}
        </div>

        {/* Date Range Dropdown */}
        <div className="relative self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setDateMenuOpen((o) => !o)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>{dateRange.label}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {dateMenuOpen && (
            <div className="absolute right-0 mt-1.5 w-72 bg-white border border-slate-200 rounded-lg shadow-lg p-3 z-30 space-y-2">
              {(
                [
                  { id: 'all', label: 'All Dates' },
                  { id: 'dec_half', label: '01 Dec 2026 – 15 Dec 2026' },
                  { id: 'this_month', label: 'Full Month (Dec 2026)' },
                  { id: 'custom', label: 'Custom Range' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setDatePreset(opt.id);
                    if (opt.id !== 'custom') setDateMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer ${
                    datePreset === opt.id
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}

              {datePreset === 'custom' && (
                <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
                  <div>
                    <span className="block text-[11px] text-slate-500 mb-1">From</span>
                    <input
                      type="date"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500 mb-1">To</span>
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setDateMenuOpen(false)}
                    className="col-span-2 mt-1 py-1.5 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 cursor-pointer"
                  >
                    Apply Range
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Booking Cards List */}
      {visibleBookings.length === 0 ? (
        <EmptyState
          title="No bookings found"
          description="Create your first travel booking to track GST invoices, driver assignments, trip expenses, and net profit."
          actionLabel="+ New Booking"
          onAction={openNew}
        />
      ) : (
        <div className="space-y-4">
          {visibleBookings.map((b) => {
            const bucket = getBookingBucket(b, today);
            const netProfit = b.totalAmount - b.expenseAmount;
            const statusBadgeClass =
              bucket === 'Completed'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : bucket === 'Ongoing'
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : bucket === 'Upcoming'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200';

            return (
              <article
                key={b.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4"
              >
                {/* Top Row */}
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4 min-w-0 flex-1">
                    <VehicleThumbnail category={b.vehicleCategory} />

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h4 className="text-base font-bold text-slate-900">
                          {b.customerName} ({b.vehicleCategory}
                          {b.vehicleModel ? ` · ${b.vehicleModel}` : ''})
                        </h4>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${statusBadgeClass}`}
                        >
                          {bucket}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-800">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span>
                            {b.pickupLocation} → {b.dropLocation}
                          </span>
                        </span>
                        {b.tripPackage && (
                          <span className="px-2.5 py-0.5 text-[11px] font-medium text-slate-600 bg-slate-100 border border-slate-200 rounded-md">
                            {b.tripPackage}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            Customer Address:{' '}
                            <strong className="font-medium text-slate-800">
                              {b.customerAddress || '—'}
                            </strong>
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            Driver:{' '}
                            <strong className="font-medium text-slate-800">
                              {b.driverName || 'Unassigned'}
                              {b.driverPhone ? ` (${b.driverPhone})` : ''}
                            </strong>
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CarFront className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            Vehicle:{' '}
                            <strong className="font-medium font-mono text-slate-800">
                              {b.vehicleModel ? `${b.vehicleModel} - ` : ''}
                              {b.vehicleNumber || 'TBD'}
                            </strong>
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Date / Pickup + Highlighted Total Amount Box */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center justify-between xl:justify-end gap-4 shrink-0">
                    <div className="text-xs text-slate-600 space-y-1.5 font-mono tabular-nums">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Date: {formatDateDDMMYYYY(b.tripDate)}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Pickup: {b.pickupTime || '—'}</span>
                      </div>
                    </div>

                    <div
                      className={`rounded-xl border px-5 py-3 text-center min-w-[152px] ${
                        b.paymentStatus === 'Paid'
                          ? 'bg-emerald-50/80 border-emerald-200 text-emerald-700'
                          : 'bg-amber-50/80 border-amber-200 text-amber-700'
                      }`}
                    >
                      <div className="text-[11px] font-semibold">Total Amount</div>
                      <div className="mt-0.5 text-2xl font-bold font-mono tabular-nums">
                        {formatINR(b.totalAmount)}
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePaymentStatus(b)}
                        title="Click to toggle Paid / Pending"
                        className="mt-1.5 pt-1.5 border-t border-current/20 w-full text-[11px] font-semibold hover:underline cursor-pointer"
                      >
                        {b.paymentStatus} ({b.paymentChannel})
                      </button>
                    </div>
                  </div>
                </div>

                {/* Middle Row: 6 Financial Breakdown Mini-Tiles */}
                <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="flex items-center gap-2.5 bg-slate-50/70 border border-slate-100 rounded-lg px-3 py-2.5">
                    <div className="w-7 h-7 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Wallet className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Base Fare</div>
                      <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                        {formatINR(b.baseAmount)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 bg-slate-50/70 border border-slate-100 rounded-lg px-3 py-2.5">
                    <div className="w-7 h-7 rounded-md bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                      <Route className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Toll</div>
                      <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                        {formatINR(b.tollCharges)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 bg-slate-50/70 border border-slate-100 rounded-lg px-3 py-2.5">
                    <div className="w-7 h-7 rounded-md bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                      <ParkingSquare className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Parking</div>
                      <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                        {formatINR(b.parkingCharges)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 bg-slate-50/70 border border-slate-100 rounded-lg px-3 py-2.5">
                    <div className="w-7 h-7 rounded-md bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                      <Receipt className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">GST</div>
                      <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                        {formatINR(b.gstAmount)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 bg-rose-50/70 border border-rose-200/80 rounded-lg px-3 py-2.5">
                    <div className="w-7 h-7 rounded-md bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                      <Receipt className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-[11px] font-medium text-rose-700">Trip Expenses</div>
                      <div className="text-sm font-bold font-mono tabular-nums text-rose-700">
                        {formatINR(b.expenseAmount)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 bg-emerald-50/70 border border-emerald-200/80 rounded-lg px-3 py-2.5">
                    <div className="w-7 h-7 rounded-md bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                      <TrendingUp className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-[11px] font-medium text-emerald-700">Net Profit</div>
                      <div
                        className={`text-sm font-bold font-mono tabular-nums ${
                          netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {formatINR(netProfit)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Buttons Row */}
                <div className="pt-1 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setInvoiceBooking(b)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Invoice PDF
                  </button>

                  <button
                    type="button"
                    onClick={() => openEdit(b)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Pencil className="w-3.5 h-3.5 text-slate-500" />
                    Edit Details
                  </button>

                  <button
                    type="button"
                    onClick={() => setDetailBooking(b)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-500" />
                    View Trip Details
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpenseEditBooking({ ...b })}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <IndianRupee className="w-3.5 h-3.5 text-slate-500" />
                    Edit Expenses
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(b.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-rose-600 bg-rose-50/60 border border-rose-200 hover:bg-rose-100/70 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full New / Edit Booking Modal */}
      <Modal
        open={modalOpen}
        title={form.id ? 'Edit Booking & Trip Expenses' : 'New Travel Booking'}
        subtitle="Customer billing, GST computation, fleet assignment, and exact trip expense ledger"
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {customers.length > 0 && !form.id && (
            <div className="pb-4 border-b border-slate-200">
              <FieldLabel label="Quick Fill from Saved Customer (Optional)" />
              <select
                defaultValue=""
                onChange={(e) => handleSelectCustomer(e.target.value)}
                className={selectClass}
              >
                <option value="">Select existing customer account...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.companyName ? `(${c.companyName})` : ''} — {c.phone}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel label="Customer Name" required />
              <input
                type="text"
                required
                maxLength={100}
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Customer Phone" required />
              <input
                type="text"
                required
                maxLength={30}
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Company Name" />
              <input
                type="text"
                maxLength={100}
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Customer Address" />
              <input
                type="text"
                maxLength={250}
                value={form.customerAddress}
                onChange={(e) => setForm({ ...form, customerAddress: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Pickup Location" required />
              <input
                type="text"
                required
                maxLength={150}
                value={form.pickupLocation}
                onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Drop Location" required />
              <input
                type="text"
                required
                maxLength={150}
                value={form.dropLocation}
                onChange={(e) => setForm({ ...form, dropLocation: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Trip Date" required />
              <input
                type="date"
                required
                value={form.tripDate}
                onChange={(e) => setForm({ ...form, tripDate: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Pickup Time" />
                <input
                  type="text"
                  maxLength={20}
                  value={form.pickupTime}
                  onChange={(e) => setForm({ ...form, pickupTime: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel label="Trip Package" />
                <input
                  type="text"
                  maxLength={80}
                  value={form.tripPackage}
                  onChange={(e) => setForm({ ...form, tripPackage: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FieldLabel label="Vehicle Category" required />
              <select
                value={form.vehicleCategory}
                onChange={(e) =>
                  setForm({ ...form, vehicleCategory: e.target.value as VehicleCategory })
                }
                className={selectClass}
              >
                {VEHICLE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel label="Vehicle Registration" required />
              <input
                type="text"
                list="fleet-vehicle-list"
                required
                maxLength={30}
                value={form.vehicleNumber}
                onChange={(e) => handleSelectVehicle(e.target.value)}
                placeholder="e.g. AP39Y8820"
                className={inputClass}
              />
              <datalist id="fleet-vehicle-list">
                {vehicles.map((v) => (
                  <option key={v.id} value={v.registrationNumber}>
                    {v.modelName} ({v.category})
                  </option>
                ))}
              </datalist>
            </div>
            <div>
              <FieldLabel label="Vehicle Model" />
              <input
                type="text"
                maxLength={100}
                value={form.vehicleModel}
                onChange={(e) => setForm({ ...form, vehicleModel: e.target.value })}
                placeholder="e.g. Swift Dzire"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Assigned Driver" required />
              <input
                type="text"
                list="fleet-driver-list"
                required
                maxLength={100}
                value={form.driverName}
                onChange={(e) => handleSelectDriver(e.target.value)}
                className={inputClass}
              />
              <datalist id="fleet-driver-list">
                {drivers.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.status} · {d.assignedVehicle}
                  </option>
                ))}
              </datalist>
            </div>
            <div>
              <FieldLabel label="Driver Phone" />
              <input
                type="text"
                maxLength={30}
                value={form.driverPhone}
                onChange={(e) => setForm({ ...form, driverPhone: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Distance (km)" />
              <input
                type="number"
                min={0}
                value={form.distanceKm}
                onChange={(e) => setForm({ ...form, distanceKm: Number(e.target.value) || 0 })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Trip Status" />
              <select
                value={form.tripStatus}
                onChange={(e) => setForm({ ...form, tripStatus: e.target.value as TripStatus })}
                className={selectClass}
              >
                <option value="Active">Active (Ongoing / Upcoming)</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Payment Status" />
              <select
                value={form.paymentStatus}
                onChange={(e) =>
                  setForm({ ...form, paymentStatus: e.target.value as PaymentStatus })
                }
                className={selectClass}
              >
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Payment Channel" />
              <select
                value={form.paymentChannel}
                onChange={(e) => setForm({ ...form, paymentChannel: e.target.value })}
                className={selectClass}
              >
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Corporate Credit">Corporate Credit</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Customer Billing &amp; GST (INR)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <FieldLabel label="Base Fare" required />
                <input
                  type="number"
                  min={0}
                  required
                  value={form.baseAmount}
                  onChange={(e) =>
                    updateBillingField({ baseAmount: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <FieldLabel label="Toll Billed" />
                <input
                  type="number"
                  min={0}
                  value={form.tollCharges}
                  onChange={(e) =>
                    updateBillingField({ tollCharges: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <FieldLabel label="Parking Billed" />
                <input
                  type="number"
                  min={0}
                  value={form.parkingCharges}
                  onChange={(e) =>
                    updateBillingField({ parkingCharges: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <FieldLabel label="GST Slab" />
                <select
                  value={form.gstPercent}
                  onChange={(e) => updateBillingField({ gstPercent: Number(e.target.value) || 0 })}
                  className={selectClass}
                >
                  <option value={0}>0% (Exempt)</option>
                  <option value={5}>5% (Standard Cab)</option>
                  <option value={12}>12% (AC Charter)</option>
                  <option value={18}>18% (Corporate)</option>
                  <option value={28}>28%</option>
                </select>
              </div>
              <div>
                <FieldLabel label="Gross Total" />
                <div className="px-3 py-2 text-sm font-mono font-semibold tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-md">
                  {formatINR(form.totalAmount)}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Trip Operating Expenses (INR)
              </h3>
              <div className="text-xs font-mono tabular-nums text-slate-700">
                Total Expenses: <strong>{formatINR(form.expenseAmount)}</strong> · Net Profit:{' '}
                <strong className="text-emerald-700">
                  {formatINR(form.totalAmount - form.expenseAmount)}
                </strong>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <FieldLabel label="Fuel / Diesel" />
                <input
                  type="number"
                  min={0}
                  value={form.fuelExpense}
                  onChange={(e) =>
                    updateBillingField({ fuelExpense: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <FieldLabel label="Driver Bata" />
                <input
                  type="number"
                  min={0}
                  value={form.driverBata}
                  onChange={(e) =>
                    updateBillingField({ driverBata: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <FieldLabel label="Toll / FASTag" />
                <input
                  type="number"
                  min={0}
                  value={form.tollExpense}
                  onChange={(e) =>
                    updateBillingField({ tollExpense: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <FieldLabel label="Parking / Permit" />
                <input
                  type="number"
                  min={0}
                  value={form.parkingExpense}
                  onChange={(e) =>
                    updateBillingField({ parkingExpense: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <FieldLabel label="Other Expense" />
                <input
                  type="number"
                  min={0}
                  value={form.otherExpense}
                  onChange={(e) =>
                    updateBillingField({ otherExpense: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            </div>
            <div className="mt-3">
              <FieldLabel label="Expense Notes" />
              <input
                type="text"
                maxLength={500}
                value={form.expenseNotes}
                onChange={(e) => setForm({ ...form, expenseNotes: e.target.value })}
                placeholder="FASTag receipt, state permit, or driver bata remarks"
                className={inputClass}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer"
            >
              {form.id ? 'Save Changes' : 'Create Booking'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Focused Trip Details Modal */}
      <Modal
        open={Boolean(detailBooking)}
        title={detailBooking ? `Trip Details · ${detailBooking.customerName}` : 'Trip Details'}
        subtitle={
          detailBooking
            ? `${detailBooking.pickupLocation} → ${detailBooking.dropLocation} (${formatDateDDMMYYYY(detailBooking.tripDate)})`
            : ''
        }
        onClose={() => setDetailBooking(null)}
      >
        {detailBooking && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5">
                <div className="font-semibold text-slate-900">Customer &amp; Route</div>
                <div className="text-slate-700">
                  Name: <strong>{detailBooking.customerName}</strong>
                </div>
                <div className="text-slate-700 font-mono">Phone: {detailBooking.customerPhone}</div>
                <div className="text-slate-700">
                  Address: {detailBooking.customerAddress || '—'}
                </div>
                <div className="text-slate-700">
                  Package: {detailBooking.tripPackage || '—'} ·{' '}
                  {formatNumber(detailBooking.distanceKm)} km
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5">
                <div className="font-semibold text-slate-900">Fleet &amp; Driver</div>
                <div className="text-slate-700">
                  Category: <strong>{detailBooking.vehicleCategory}</strong>
                </div>
                <div className="text-slate-700 font-mono">
                  Vehicle: {detailBooking.vehicleModel} ({detailBooking.vehicleNumber})
                </div>
                <div className="text-slate-700">
                  Driver: {detailBooking.driverName}
                  {detailBooking.driverPhone ? ` (${detailBooking.driverPhone})` : ''}
                </div>
                <div className="text-slate-700">
                  Pickup: {formatDateDDMMYYYY(detailBooking.tripDate)} at{' '}
                  {detailBooking.pickupTime || '—'}
                </div>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="font-semibold text-slate-900">Itemized Trip Expenses</div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono tabular-nums">
                <div>Fuel: {formatINR(detailBooking.fuelExpense)}</div>
                <div>Bata: {formatINR(detailBooking.driverBata)}</div>
                <div>Toll: {formatINR(detailBooking.tollExpense)}</div>
                <div>Parking: {formatINR(detailBooking.parkingExpense)}</div>
                <div>Other: {formatINR(detailBooking.otherExpense)}</div>
              </div>
              {detailBooking.expenseNotes && (
                <div className="text-slate-600 pt-1">Notes: {detailBooking.expenseNotes}</div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = detailBooking;
                  setDetailBooking(null);
                  setInvoiceBooking(target);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
              >
                Download Invoice PDF
              </button>
              <button
                type="button"
                onClick={() => setDetailBooking(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Focused Edit Trip Expenses Modal */}
      <Modal
        open={Boolean(expenseEditBooking)}
        title="Edit Trip Expenses"
        subtitle={
          expenseEditBooking
            ? `${expenseEditBooking.customerName} · ${expenseEditBooking.pickupLocation} → ${expenseEditBooking.dropLocation}`
            : ''
        }
        onClose={() => setExpenseEditBooking(null)}
      >
        {expenseEditBooking && (
          <form onSubmit={handleSaveExpensesOnly} className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <FieldLabel label="Fuel / Diesel (INR)" />
                <input
                  type="number"
                  min={0}
                  value={expenseEditBooking.fuelExpense}
                  onChange={(e) =>
                    setExpenseEditBooking({
                      ...expenseEditBooking,
                      fuelExpense: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <FieldLabel label="Driver Bata (INR)" />
                <input
                  type="number"
                  min={0}
                  value={expenseEditBooking.driverBata}
                  onChange={(e) =>
                    setExpenseEditBooking({
                      ...expenseEditBooking,
                      driverBata: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <FieldLabel label="Toll Gate (INR)" />
                <input
                  type="number"
                  min={0}
                  value={expenseEditBooking.tollExpense}
                  onChange={(e) =>
                    setExpenseEditBooking({
                      ...expenseEditBooking,
                      tollExpense: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <FieldLabel label="Parking (INR)" />
                <input
                  type="number"
                  min={0}
                  value={expenseEditBooking.parkingExpense}
                  onChange={(e) =>
                    setExpenseEditBooking({
                      ...expenseEditBooking,
                      parkingExpense: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <FieldLabel label="Other Expense (INR)" />
                <input
                  type="number"
                  min={0}
                  value={expenseEditBooking.otherExpense}
                  onChange={(e) =>
                    setExpenseEditBooking({
                      ...expenseEditBooking,
                      otherExpense: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <FieldLabel label="Total Expenses" />
                <div className="px-3 py-2 text-sm font-mono font-bold tabular-nums text-rose-700 bg-rose-50 border border-rose-200 rounded-md">
                  {formatINR(
                    expenseEditBooking.fuelExpense +
                      expenseEditBooking.driverBata +
                      expenseEditBooking.tollExpense +
                      expenseEditBooking.parkingExpense +
                      expenseEditBooking.otherExpense,
                  )}
                </div>
              </div>
            </div>

            <div>
              <FieldLabel label="Expense Notes" />
              <input
                type="text"
                maxLength={500}
                value={expenseEditBooking.expenseNotes}
                onChange={(e) =>
                  setExpenseEditBooking({ ...expenseEditBooking, expenseNotes: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setExpenseEditBooking(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer"
              >
                Save Expenses
              </button>
            </div>
          </form>
        )}
      </Modal>

      <GstInvoiceModal
        booking={invoiceBooking}
        workspace={workspace}
        onClose={() => setInvoiceBooking(null)}
      />
    </div>
  );
}
