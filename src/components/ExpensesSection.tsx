import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  Calendar,
  Car,
  CarFront,
  ChevronDown,
  Coins,
  CreditCard,
  FileDown,
  FileSpreadsheet,
  MoreHorizontal,
  MoreVertical,
  Pencil,
  Settings,
  Trash2,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { Booking, PaymentRecord, PaymentStatus } from '../types/crm';
import { formatINR, todayISO } from '../utils/formatters';
import { EmptyState, FieldLabel, Modal, inputClass, selectClass } from './ui/Primitives';

type ExpenseCategoryKey =
  | 'trip'
  | 'emi'
  | 'other_payments'
  | 'operational'
  | 'vehicle'
  | 'maintenance'
  | 'office'
  | 'other';

interface ExpenseEntry {
  id: string;
  sourceType: 'booking' | 'payment';
  sourceId: string;
  dateISO: string;
  dateFormatted: string;
  categoryKey: ExpenseCategoryKey;
  categoryBadgeLabel: string;
  title: string;
  subtitle: string;
  description: string;
  amount: number;
  bookingRef?: Booking;
  paymentRef?: PaymentRecord;
}

type DatePreset = 'all' | 'dec_half' | 'this_month' | 'custom';

interface CategoryConfig {
  key: ExpenseCategoryKey;
  cardTitle: string;
  tabLabel: string;
  badgeLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  cardTint: string;
  iconBg: string;
  iconColor: string;
  badgeClass: string;
  footerColor: string;
}

const CATEGORY_CONFIGS: CategoryConfig[] = [
  {
    key: 'trip',
    cardTitle: 'Trip Expenses',
    tabLabel: 'Trip Expenses',
    badgeLabel: 'Trip Expense',
    icon: Car,
    cardTint: 'bg-blue-50/60 border-blue-200',
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    footerColor: 'text-blue-600',
  },
  {
    key: 'emi',
    cardTitle: 'EMI Expenses',
    tabLabel: 'EMI',
    badgeLabel: 'EMI Expense',
    icon: Calendar,
    cardTint: 'bg-slate-50/80 border-slate-200',
    iconBg: 'bg-slate-200/70',
    iconColor: 'text-slate-600',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    footerColor: 'text-violet-600',
  },
  {
    key: 'other_payments',
    cardTitle: 'Other Payments',
    tabLabel: 'Other Payments',
    badgeLabel: 'Other Payment',
    icon: Wallet,
    cardTint: 'bg-violet-50/60 border-violet-200/80',
    iconBg: 'bg-violet-100',
    iconColor: 'text-violet-600',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    footerColor: 'text-amber-600',
  },
  {
    key: 'operational',
    cardTitle: 'Operational',
    tabLabel: 'Operational',
    badgeLabel: 'Operational',
    icon: Settings,
    cardTint: 'bg-teal-50/60 border-teal-200/80',
    iconBg: 'bg-teal-100',
    iconColor: 'text-teal-600',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    footerColor: 'text-emerald-600',
  },
  {
    key: 'vehicle',
    cardTitle: 'Vehicle',
    tabLabel: 'Vehicle',
    badgeLabel: 'Vehicle',
    icon: CarFront,
    cardTint: 'bg-slate-50/80 border-slate-200',
    iconBg: 'bg-slate-200/70',
    iconColor: 'text-slate-600',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    footerColor: 'text-slate-700',
  },
  {
    key: 'maintenance',
    cardTitle: 'Maintenance',
    tabLabel: 'Maintenance',
    badgeLabel: 'Maintenance',
    icon: Wrench,
    cardTint: 'bg-slate-50/80 border-slate-200',
    iconBg: 'bg-slate-200/70',
    iconColor: 'text-slate-600',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
    footerColor: 'text-orange-700',
  },
  {
    key: 'office',
    cardTitle: 'Office / Business',
    tabLabel: 'Office / Business',
    badgeLabel: 'Office / Business',
    icon: Building2,
    cardTint: 'bg-slate-50/80 border-slate-200',
    iconBg: 'bg-slate-200/70',
    iconColor: 'text-slate-600',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    footerColor: 'text-indigo-700',
  },
  {
    key: 'other',
    cardTitle: 'Other',
    tabLabel: 'Other',
    badgeLabel: 'Other',
    icon: MoreHorizontal,
    cardTint: 'bg-slate-50/80 border-slate-200',
    iconBg: 'bg-slate-200/70',
    iconColor: 'text-slate-600',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    footerColor: 'text-slate-700',
  },
];

const CONFIG_MAP = new Map<ExpenseCategoryKey, CategoryConfig>(
  CATEGORY_CONFIGS.map((c) => [c.key, c]),
);

function mapPaymentToCategoryKey(category: string): ExpenseCategoryKey {
  const c = category.trim().toLowerCase();
  if (c.includes('emi')) return 'emi';
  if (c.includes('maintenance') || c.includes('repair') || c.includes('service')) return 'maintenance';
  if (c.includes('office') || c.includes('rent') || c.includes('business')) return 'office';
  if (c.includes('vehicle') || c.includes('insurance') || c.includes('permit')) return 'vehicle';
  if (c.includes('operational') || c.includes('salary') || c.includes('salaries') || c.includes('fuel')) {
    return 'operational';
  }
  if (c.includes('advance') || c.includes('food') || c.includes('other payment')) {
    return 'other_payments';
  }
  return 'other';
}

function formatDateDDMMYYYY(dateStr: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split('-');
    return `${d}-${m}-${y}`;
  }
  return dateStr || '—';
}

function formatTripExpenseParts(b: Booking): string {
  const parts: string[] = [];
  if (b.tollExpense > 0) parts.push(`Toll Gate: ${formatINR(b.tollExpense)}`);
  if (b.fuelExpense > 0) parts.push(`Fuel: ${formatINR(b.fuelExpense)}`);
  if (b.driverBata > 0) parts.push(`Driver Bata: ${formatINR(b.driverBata)}`);
  if (b.parkingExpense > 0) parts.push(`Parking: ${formatINR(b.parkingExpense)}`);
  if (b.otherExpense > 0) parts.push(`Other: ${formatINR(b.otherExpense)}`);
  if (parts.length === 0 && b.expenseNotes) return b.expenseNotes;
  if (parts.length === 0) return `Trip expense (${formatINR(b.expenseAmount)})`;
  return parts.join(', ');
}

function csvEscape(val: unknown): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

type PaymentFormState = Omit<
  PaymentRecord,
  'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
> & { id?: string };

export function ExpensesSection({
  bookings,
  payments,
  externalCreateTrigger,
  onSaveBooking,
  onSavePayment,
  onDeletePayment,
}: {
  bookings: Booking[];
  payments: PaymentRecord[];
  externalCreateTrigger: number;
  onSaveBooking: (
    draft: Omit<
      Booking,
      'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
    > & { id?: string },
  ) => void;
  onSavePayment: (draft: PaymentFormState) => void;
  onDeletePayment: (id: string) => void;
}) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | ExpenseCategoryKey>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customStart, setCustomStart] = useState('2026-12-01');
  const [customEnd, setCustomEnd] = useState('2026-12-15');
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);

  // Modal states for editing trip expenses or adding/editing standalone expense payment
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState<PaymentFormState>({
    paymentCategory: 'Operational',
    paymentNotes: '',
    amount: 0,
    paidTo: '',
    recipientPhone: '',
    paymentChannel: 'UPI',
    paymentStatus: 'Paid',
    paymentDate: todayISO(),
    referenceNumber: '',
    bookingId: '',
  });

  useEffect(() => {
    if (externalCreateTrigger > 0) {
      setPaymentForm({
        paymentCategory: 'Operational',
        paymentNotes: '',
        amount: 0,
        paidTo: '',
        recipientPhone: '',
        paymentChannel: 'UPI',
        paymentStatus: 'Paid',
        paymentDate: todayISO(),
        referenceNumber: '',
        bookingId: '',
      });
      setPaymentModalOpen(true);
    }
  }, [externalCreateTrigger]);

  const dateRange = useMemo(() => {
    if (datePreset === 'dec_half') return { start: '2026-12-01', end: '2026-12-15', label: '01 Dec 2026 – 15 Dec 2026' };
    if (datePreset === 'this_month') return { start: '2026-12-01', end: '2026-12-31', label: '01 Dec 2026 – 31 Dec 2026' };
    if (datePreset === 'custom') return { start: customStart, end: customEnd, label: `${formatDateDDMMYYYY(customStart)} – ${formatDateDDMMYYYY(customEnd)}` };
    return { start: '', end: '', label: 'All Dates (Dec 2026)' };
  }, [datePreset, customStart, customEnd]);

  const inRange = (dateStr: string) => {
    if (!dateRange.start && !dateRange.end) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return true;
    if (dateRange.start && dateStr < dateRange.start) return false;
    if (dateRange.end && dateStr > dateRange.end) return false;
    return true;
  };

  // Filtered bookings for revenue & trip expenses
  const rangedBookings = useMemo(
    () => bookings.filter((b) => b.tripStatus !== 'Cancelled' && inRange(b.tripDate)),
    [bookings, dateRange],
  );

  const rangedPayments = useMemo(
    () => payments.filter((p) => inRange(p.paymentDate)),
    [payments, dateRange],
  );

  // Unified Expense Entries
  const allEntries = useMemo<ExpenseEntry[]>(() => {
    const tripEntries: ExpenseEntry[] = rangedBookings
      .filter((b) => b.expenseAmount > 0)
      .map((b) => ({
        id: `exp_bk_${b.id}`,
        sourceType: 'booking',
        sourceId: b.id,
        dateISO: b.tripDate,
        dateFormatted: formatDateDDMMYYYY(b.tripDate),
        categoryKey: 'trip',
        categoryBadgeLabel: 'Trip Expense',
        title: `Trip: ${b.customerName} - ${b.pickupLocation} → ${b.dropLocation}`,
        subtitle: `${b.vehicleNumber} · ${b.paymentChannel}`,
        description: formatTripExpenseParts(b),
        amount: b.expenseAmount,
        bookingRef: b,
      }));

    const paymentEntries: ExpenseEntry[] = rangedPayments.map((p) => {
      const catKey = mapPaymentToCategoryKey(p.paymentCategory);
      const cfg = CONFIG_MAP.get(catKey)!;
      return {
        id: `exp_pay_${p.id}`,
        sourceType: 'payment',
        sourceId: p.id,
        dateISO: p.paymentDate,
        dateFormatted: formatDateDDMMYYYY(p.paymentDate),
        categoryKey: catKey,
        categoryBadgeLabel: cfg.badgeLabel,
        title: p.paidTo ? `${p.paymentCategory}: ${p.paidTo}` : p.paymentCategory,
        subtitle: p.referenceNumber ? `${p.paymentChannel} · ${p.referenceNumber}` : p.paymentChannel,
        description: p.paymentNotes || p.paymentCategory,
        amount: p.amount,
        paymentRef: p,
      };
    });

    return [...tripEntries, ...paymentEntries].sort((a, b) =>
      b.dateISO.localeCompare(a.dateISO),
    );
  }, [rangedBookings, rangedPayments]);

  // Totals per category
  const categoryStats = useMemo(() => {
    const map = new Map<ExpenseCategoryKey, { total: number; count: number }>();
    for (const cfg of CATEGORY_CONFIGS) map.set(cfg.key, { total: 0, count: 0 });

    for (const entry of allEntries) {
      const cur = map.get(entry.categoryKey)!;
      cur.total += entry.amount;
      cur.count += 1;
    }
    return map;
  }, [allEntries]);

  const metrics = useMemo(() => {
    const tripRevenue = rangedBookings.reduce((s, b) => s + b.totalAmount, 0);
    const paidRevenue = rangedBookings
      .filter((b) => b.paymentStatus === 'Paid')
      .reduce((s, b) => s + b.totalAmount, 0);
    const pendingRevenue = rangedBookings
      .filter((b) => b.paymentStatus === 'Pending')
      .reduce((s, b) => s + b.totalAmount, 0);

    const tripExpenses = categoryStats.get('trip')?.total ?? 0;
    const tripExpensesCount = categoryStats.get('trip')?.count ?? 0;
    const grandTotalExpenses = allEntries.reduce((s, e) => s + e.amount, 0);
    const otherExpenses = grandTotalExpenses - tripExpenses;
    const netProfit = tripRevenue - grandTotalExpenses;

    return {
      tripRevenue,
      paidRevenue,
      pendingRevenue,
      tripExpenses,
      tripExpensesCount,
      otherExpenses,
      grandTotalExpenses,
      netProfit,
    };
  }, [allEntries, categoryStats, rangedBookings]);

  const visibleEntries = useMemo(() => {
    if (selectedCategory === 'all') return allEntries;
    return allEntries.filter((e) => e.categoryKey === selectedCategory);
  }, [allEntries, selectedCategory]);

  const handleExportCsv = () => {
    const headers = ['#', 'Date', 'Category', 'Trip / Booking', 'Channel / Ref', 'Description', 'Amount (INR)'];
    const rows = visibleEntries.map((e, i) => [
      i + 1,
      e.dateFormatted,
      e.categoryBadgeLabel,
      e.title,
      e.subtitle,
      e.description,
      e.amount,
    ]);
    const csv = [headers.map(csvEscape).join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fleetcrm-expenses-report-${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveTripExpenses = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    onSaveBooking(editingBooking);
    setEditingBooking(null);
  };

  const handleSavePaymentEntry = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePayment(paymentForm);
    setPaymentModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Row matching screenshot */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Expenses Report</h2>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
            <span>Home</span>
            <span aria-hidden="true">›</span>
            <span>Reports</span>
            <span aria-hidden="true">›</span>
            <span className="text-slate-700 font-medium">Expenses Report</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          {/* Date Range Picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setDateMenuOpen((o) => !o)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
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

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Export Excel
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Top 4 Tinted KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-4 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <Coins className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-700">Trip Revenue</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {formatINR(metrics.tripRevenue)}
            </div>
            <div className="mt-1 text-xs text-slate-600 tabular-nums">
              Paid: {formatINR(metrics.paidRevenue)} &nbsp;|&nbsp; Pending: {formatINR(metrics.pendingRevenue)}
            </div>
          </div>
        </div>

        <div className="bg-rose-50/70 border border-rose-200/80 rounded-xl p-4 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <CarFront className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-700">Trip Expenses</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-rose-700">
              {formatINR(metrics.tripExpenses)}
            </div>
            <div className="mt-1 text-xs text-slate-600 tabular-nums">
              {metrics.tripExpensesCount} {metrics.tripExpensesCount === 1 ? 'Trip' : 'Trips'}
            </div>
          </div>
        </div>

        <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-4 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-700">Other Expenses</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {formatINR(metrics.otherExpenses)}
            </div>
            <div className="mt-1 text-xs text-slate-600">
              EMI + Payments + Operational
            </div>
          </div>
        </div>

        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-4 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-700">Net Profit</div>
            <div
              className={`mt-1 text-2xl font-bold font-mono tabular-nums ${
                metrics.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {formatINR(metrics.netProfit)}
            </div>
            <div className="mt-1 text-xs text-slate-600">
              (Revenue – Total Expenses)
            </div>
          </div>
        </div>
      </div>

      {/* Expense Breakdown + Filter Tabs + Expense History Container */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900">Expense Breakdown</h3>
          <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-rose-50 border border-rose-200/80 text-xs font-bold text-rose-700 font-mono tabular-nums w-fit">
            Grand Total Expenses: {formatINR(metrics.grandTotalExpenses)}
          </div>
        </div>

        {/* 8 Interactive Category Breakdown Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
          {CATEGORY_CONFIGS.map((cat) => {
            const Icon = cat.icon;
            const stat = categoryStats.get(cat.key) ?? { total: 0, count: 0 };
            const isSelected = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() =>
                  setSelectedCategory((cur) => (cur === cat.key ? 'all' : cat.key))
                }
                className={`rounded-xl p-3.5 text-center transition-all cursor-pointer border ${
                  isSelected
                    ? 'border-blue-600 ring-2 ring-blue-600/20 bg-blue-50/50'
                    : `${cat.cardTint} hover:border-slate-300`
                }`}
              >
                <div
                  className={`w-9 h-9 mx-auto rounded-lg flex items-center justify-center ${cat.iconBg} ${cat.iconColor}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div
                  className={`mt-2.5 text-xs font-semibold truncate ${
                    isSelected ? 'text-blue-900' : 'text-slate-800'
                  }`}
                >
                  {cat.cardTitle}
                </div>
                <div className="mt-1 text-sm font-bold font-mono tabular-nums text-slate-900">
                  {formatINR(stat.total)}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                  ({stat.count} {stat.count === 1 ? 'Entry' : 'Entries'})
                </div>
              </button>
            );
          })}
        </div>

        {/* Interactive Pill Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-1 no-print">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            All ({allEntries.length})
          </button>
          {CATEGORY_CONFIGS.map((cat) => {
            const count = categoryStats.get(cat.key)?.count ?? 0;
            const active = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedCategory(cat.key)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat.tabLabel} ({count})
              </button>
            );
          })}
        </div>

        {/* Expense History Table */}
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-slate-900">
            Expense History{' '}
            <span className="font-normal text-slate-600 tabular-nums">
              ({visibleEntries.length}{' '}
              {visibleEntries.length === 1 ? 'Transaction' : 'Transactions'})
            </span>
          </h4>

          {visibleEntries.length === 0 ? (
            <EmptyState
              title="No expenses in this filter"
              description="Switch the date range or category filter, or add an expense entry."
              actionLabel="Add Expense"
              onAction={() => setPaymentModalOpen(true)}
            />
          ) : (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                      <th className="py-3 px-4 w-10">#</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Trip / Booking</th>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-3 w-10 no-print" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {visibleEntries.map((entry, idx) => {
                      const cfg = CONFIG_MAP.get(entry.categoryKey)!;
                      const CatIcon = cfg.icon;
                      return (
                        <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-mono tabular-nums text-slate-600">
                            {idx + 1}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-mono tabular-nums text-slate-800">
                            {entry.dateFormatted}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium ${cfg.badgeClass}`}
                            >
                              <CatIcon className="w-3 h-3" />
                              {entry.categoryBadgeLabel}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 min-w-[200px]">
                            <div className="font-medium text-slate-900">{entry.title}</div>
                            <div className="text-slate-500 mt-0.5">({entry.subtitle})</div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 min-w-[210px]">
                            {entry.description}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono font-bold tabular-nums text-rose-700">
                            {formatINR(entry.amount)}
                          </td>
                          <td className="py-3.5 px-3 text-right relative no-print">
                            <button
                              type="button"
                              aria-label="Expense actions"
                              onClick={() =>
                                setOpenRowMenuId((cur) => (cur === entry.id ? null : entry.id))
                              }
                              className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {openRowMenuId === entry.id && (
                              <div className="absolute right-4 mt-1 w-40 bg-white border border-slate-200 rounded-md shadow-lg py-1 z-20 text-left">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenRowMenuId(null);
                                    if (entry.bookingRef) {
                                      setEditingBooking({ ...entry.bookingRef });
                                    } else if (entry.paymentRef) {
                                      setPaymentForm({ ...entry.paymentRef });
                                      setPaymentModalOpen(true);
                                    }
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  Edit Expense
                                </button>
                                {entry.paymentRef && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenRowMenuId(null);
                                      onDeletePayment(entry.paymentRef!.id);
                                    }}
                                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-rose-700 hover:bg-rose-50 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    Delete Entry
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Summary Footer Bar matching screenshot */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-3 pr-2">
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-slate-500">Total Entries</div>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                {visibleEntries.length}
              </div>
            </div>
          </div>

          <div className="border-l border-slate-200 pl-5">
            <div className="text-[11px] font-medium text-slate-500">Trip Expenses</div>
            <div className="text-base font-bold font-mono tabular-nums text-blue-600">
              {formatINR(categoryStats.get('trip')?.total ?? 0)}
            </div>
          </div>

          <div className="border-l border-slate-200 pl-5">
            <div className="text-[11px] font-medium text-slate-500">EMI Expenses</div>
            <div className="text-base font-bold font-mono tabular-nums text-violet-600">
              {formatINR(categoryStats.get('emi')?.total ?? 0)}
            </div>
          </div>

          <div className="border-l border-slate-200 pl-5">
            <div className="text-[11px] font-medium text-slate-500">Other Payments</div>
            <div className="text-base font-bold font-mono tabular-nums text-amber-600">
              {formatINR(categoryStats.get('other_payments')?.total ?? 0)}
            </div>
          </div>

          <div className="border-l border-slate-200 pl-5">
            <div className="text-[11px] font-medium text-slate-500">Operational</div>
            <div className="text-base font-bold font-mono tabular-nums text-emerald-600">
              {formatINR(categoryStats.get('operational')?.total ?? 0)}
            </div>
          </div>
        </div>

        <div className="bg-rose-50 border border-rose-200/80 rounded-lg px-5 py-2.5 text-center min-w-[180px]">
          <div className="text-[11px] font-semibold text-rose-700">Grand Total Expenses</div>
          <div className="text-xl font-bold font-mono tabular-nums text-rose-700">
            {formatINR(metrics.grandTotalExpenses)}
          </div>
        </div>
      </div>

      {/* Edit Booking Trip Expenses Modal */}
      <Modal
        open={Boolean(editingBooking)}
        title="Edit Trip Expenses"
        subtitle={
          editingBooking
            ? `${editingBooking.customerName} · ${editingBooking.pickupLocation} → ${editingBooking.dropLocation}`
            : ''
        }
        onClose={() => setEditingBooking(null)}
      >
        {editingBooking && (
          <form onSubmit={handleSaveTripExpenses} className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <FieldLabel label="Fuel / Diesel (INR)" />
                <input
                  type="number"
                  min={0}
                  value={editingBooking.fuelExpense}
                  onChange={(e) =>
                    setEditingBooking({
                      ...editingBooking,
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
                  value={editingBooking.driverBata}
                  onChange={(e) =>
                    setEditingBooking({
                      ...editingBooking,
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
                  value={editingBooking.tollExpense}
                  onChange={(e) =>
                    setEditingBooking({
                      ...editingBooking,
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
                  value={editingBooking.parkingExpense}
                  onChange={(e) =>
                    setEditingBooking({
                      ...editingBooking,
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
                  value={editingBooking.otherExpense}
                  onChange={(e) =>
                    setEditingBooking({
                      ...editingBooking,
                      otherExpense: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <FieldLabel label="Trip Total Expense" />
                <div className="px-3 py-2 text-sm font-mono font-bold tabular-nums text-rose-700 bg-rose-50 border border-rose-200 rounded-md">
                  {formatINR(
                    editingBooking.fuelExpense +
                      editingBooking.driverBata +
                      editingBooking.tollExpense +
                      editingBooking.parkingExpense +
                      editingBooking.otherExpense,
                  )}
                </div>
              </div>
            </div>

            <div>
              <FieldLabel label="Expense Notes" />
              <input
                type="text"
                maxLength={500}
                value={editingBooking.expenseNotes}
                onChange={(e) =>
                  setEditingBooking({ ...editingBooking, expenseNotes: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer"
              >
                Save Trip Expenses
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add / Edit Standalone Expense Payment Modal */}
      <Modal
        open={paymentModalOpen}
        title={paymentForm.id ? 'Edit Expense Entry' : 'Add Expense Entry'}
        subtitle="Record EMI, operational, vehicle, maintenance, office, or other payment expenses"
        onClose={() => setPaymentModalOpen(false)}
      >
        <form onSubmit={handleSavePaymentEntry} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel label="Expense Category" required />
              <select
                value={paymentForm.paymentCategory}
                onChange={(e) =>
                  setPaymentForm({ ...paymentForm, paymentCategory: e.target.value })
                }
                className={selectClass}
              >
                <option value="EMI Payment">EMI Expenses</option>
                <option value="Other Payments">Other Payments</option>
                <option value="Operational">Operational</option>
                <option value="Vehicle">Vehicle</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Office / Business">Office / Business</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Amount (INR)" required />
              <input
                type="number"
                min={0}
                required
                value={paymentForm.amount}
                onChange={(e) =>
                  setPaymentForm({
                    ...paymentForm,
                    amount: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <FieldLabel label="Paid To" />
              <input
                type="text"
                maxLength={120}
                value={paymentForm.paidTo}
                onChange={(e) => setPaymentForm({ ...paymentForm, paidTo: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Date" required />
              <input
                type="date"
                required
                value={paymentForm.paymentDate}
                onChange={(e) =>
                  setPaymentForm({ ...paymentForm, paymentDate: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Channel" />
              <select
                value={paymentForm.paymentChannel}
                onChange={(e) =>
                  setPaymentForm({ ...paymentForm, paymentChannel: e.target.value })
                }
                className={selectClass}
              >
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Status" />
              <select
                value={paymentForm.paymentStatus}
                onChange={(e) =>
                  setPaymentForm({
                    ...paymentForm,
                    paymentStatus: e.target.value as PaymentStatus,
                  })
                }
                className={selectClass}
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>

          <div>
            <FieldLabel label="Description / Notes" required />
            <input
              type="text"
              required
              maxLength={500}
              value={paymentForm.paymentNotes}
              onChange={(e) =>
                setPaymentForm({ ...paymentForm, paymentNotes: e.target.value })
              }
              className={inputClass}
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setPaymentModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer"
            >
              {paymentForm.id ? 'Save Expense' : 'Add Expense'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
