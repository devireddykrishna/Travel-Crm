import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CarFront,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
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
import {
  formatINR,
  formatInvoiceNumber,
  formatNumber,
  todayISO,
} from '../utils/formatters';
import { GstInvoiceModal } from './GstInvoiceModal';
import {
  EmptyState,
  FieldLabel,
  Modal,
  inputClass,
  selectClass,
} from './ui/Primitives';

type InvoiceFormState = Omit<
  Booking,
  'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
> & { id?: string };

type DatePreset = 'all' | 'dec_half' | 'this_month' | 'custom';

const PAGE_SIZE = 10;

function makeBlankInvoice(defaultGstPercent: number): InvoiceFormState {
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
    tripStatus: 'Completed',
    paymentStatus: 'Paid',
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

function formatSingularCategory(cat: VehicleCategory): string {
  if (cat === 'Sedans') return 'Sedan';
  if (cat === 'Compact SUVs') return 'Compact SUV';
  if (cat === 'SUVs') return 'SUV';
  if (cat === 'Tourist Travellers') return 'Tourist Traveller';
  return cat;
}

export function InvoicesSection({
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
  onSave: (draft: InvoiceFormState) => void;
  onDelete: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customStart, setCustomStart] = useState('2026-12-01');
  const [customEnd, setCustomEnd] = useState('2026-12-15');
  const [dateMenuOpen, setDateMenuOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState<'All' | PaymentStatus>('All');
  const [vehicleFilter, setVehicleFilter] = useState<string>('All');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<InvoiceFormState>(() =>
    makeBlankInvoice(workspace.defaultGstPercent ?? 5),
  );
  const [previewInvoice, setPreviewInvoice] = useState<Booking | null>(null);

  useEffect(() => {
    if (externalCreateTrigger > 0) {
      setForm(makeBlankInvoice(workspace.defaultGstPercent ?? 5));
      setModalOpen(true);
    }
  }, [externalCreateTrigger, workspace.defaultGstPercent]);

  const dateRange = useMemo(() => {
    if (datePreset === 'dec_half') {
      return { start: '2026-12-01', end: '2026-12-15', label: '01 Dec 2026 – 15 Dec 2026' };
    }
    if (datePreset === 'this_month') {
      return { start: '2026-12-01', end: '2026-12-31', label: 'Dec 2026' };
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

  const vehicleOptions = useMemo(() => {
    const plates = new Set<string>();
    for (const v of vehicles) {
      if (v.registrationNumber) plates.add(v.registrationNumber);
    }
    for (const b of bookings) {
      if (b.vehicleNumber && b.vehicleNumber !== 'TBD') plates.add(b.vehicleNumber);
    }
    return Array.from(plates).sort();
  }, [bookings, vehicles]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (dateRange.start || dateRange.end) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(b.tripDate)) {
          if (dateRange.start && b.tripDate < dateRange.start) return false;
          if (dateRange.end && b.tripDate > dateRange.end) return false;
        }
      }
      if (statusFilter !== 'All' && b.paymentStatus !== statusFilter) return false;
      if (vehicleFilter !== 'All') {
        const matchesPlate = b.vehicleNumber === vehicleFilter;
        const matchesCat = b.vehicleCategory === vehicleFilter;
        if (!matchesPlate && !matchesCat) return false;
      }
      if (!q) return true;

      const invNo = formatInvoiceNumber(b.id, b.tripDate, workspace.invoicePrefix).toLowerCase();
      return (
        invNo.includes(q) ||
        b.id.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.customerPhone.toLowerCase().includes(q) ||
        b.companyName.toLowerCase().includes(q) ||
        b.pickupLocation.toLowerCase().includes(q) ||
        b.dropLocation.toLowerCase().includes(q) ||
        b.vehicleNumber.toLowerCase().includes(q) ||
        b.vehicleModel.toLowerCase().includes(q) ||
        b.driverName.toLowerCase().includes(q)
      );
    });
  }, [bookings, dateRange, search, statusFilter, vehicleFilter, workspace.invoicePrefix]);

  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [search, datePreset, customStart, customEnd, statusFilter, vehicleFilter]);

  const paginatedInvoices = useMemo(() => {
    const startIdx = (safePage - 1) * PAGE_SIZE;
    return filteredInvoices.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredInvoices, safePage]);

  const startCount = filteredInvoices.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endCount = Math.min(safePage * PAGE_SIZE, filteredInvoices.length);

  const recalcBilling = (next: InvoiceFormState): InvoiceFormState => {
    const gstAmount = Math.round((next.baseAmount * next.gstPercent) / 100);
    const totalAmount = next.baseAmount + next.tollCharges + next.parkingCharges + gstAmount;
    return { ...next, gstAmount, totalAmount };
  };

  const updateBillingField = (patch: Partial<InvoiceFormState>) => {
    setForm((prev) => recalcBilling({ ...prev, ...patch }));
  };

  const openNew = () => {
    setForm(makeBlankInvoice(workspace.defaultGstPercent ?? 5));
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

  return (
    <div className="space-y-5">
      {/* Page Title & Breadcrumb */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Invoices History</h2>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
          <span>Home</span>
          <span aria-hidden="true">›</span>
          <span>Invoices</span>
          <span aria-hidden="true">›</span>
          <span className="text-slate-700 font-medium">Invoices History</span>
        </div>
      </div>

      {/* Search, Filter Dropdowns & Generate New Invoice Bar */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search Box */}
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder="Search by Invoice No., Customer, Vehicle, Route..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-xs text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 shadow-xs placeholder:text-slate-400"
          />
        </div>

        {/* Date Filter Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setDateMenuOpen((o) => !o)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 shadow-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>{dateRange.label}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {dateMenuOpen && (
            <div className="absolute right-0 mt-1.5 w-72 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-30 space-y-2">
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

        {/* Status Filter Dropdown */}
        <div className="relative inline-flex items-center">
          <CheckSquare className="w-3.5 h-3.5 text-slate-500 absolute left-3.5 pointer-events-none" />
          <select
            aria-label="Filter by invoice payment status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | PaymentStatus)}
            className="appearance-none pl-9 pr-8 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-600/20 cursor-pointer"
          >
            <option value="All">All Status</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 pointer-events-none" />
        </div>

        {/* Vehicle Filter Dropdown */}
        <div className="relative inline-flex items-center">
          <CarFront className="w-3.5 h-3.5 text-slate-500 absolute left-3.5 pointer-events-none" />
          <select
            aria-label="Filter by vehicle"
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
            className="appearance-none pl-9 pr-8 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-600/20 cursor-pointer max-w-[190px]"
          >
            <option value="All">All Vehicles</option>
            {VEHICLE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
            {vehicleOptions.map((plate) => (
              <option key={plate} value={plate}>
                {plate}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 pointer-events-none" />
        </div>

        {/* Generate New Invoice CTA */}
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Generate New Invoice
        </button>
      </div>

      {/* Main Invoices Table Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        {filteredInvoices.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No invoices found"
              description="Generate a new GST invoice or adjust your search, date, status, or vehicle filters."
              actionLabel="+ Generate New Invoice"
              onAction={openNew}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-xs font-semibold text-slate-700">
                  <th className="py-3.5 px-4 w-12 text-center">#</th>
                  <th className="py-3.5 px-4">Invoice Details</th>
                  <th className="py-3.5 px-4">Customer &amp; Trip Details</th>
                  <th className="py-3.5 px-4">Vehicle &amp; Driver</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-center w-44">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {paginatedInvoices.map((b, idx) => {
                  const rowIndex = (safePage - 1) * PAGE_SIZE + idx + 1;
                  const invoiceNo = formatInvoiceNumber(
                    b.id,
                    b.tripDate,
                    workspace.invoicePrefix,
                  );
                  const isPaid = b.paymentStatus === 'Paid';
                  const singularCategory = formatSingularCategory(b.vehicleCategory);

                  return (
                    <tr
                      key={b.id}
                      className="divide-x divide-slate-100 hover:bg-slate-50/50 transition-colors align-middle"
                    >
                      {/* # */}
                      <td className="py-4 px-4 text-center font-semibold text-slate-700 tabular-nums">
                        {rowIndex}
                      </td>

                      {/* Invoice Details */}
                      <td className="py-4 px-4">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div className="space-y-1 min-w-0">
                            <div className="text-sm font-bold font-mono text-slate-900 whitespace-nowrap">
                              {invoiceNo}
                            </div>
                            <div className="text-xs text-slate-600 font-mono tabular-nums whitespace-nowrap">
                              Date: {formatDateDDMMYYYY(b.tripDate)}
                            </div>
                            <span className="inline-flex items-center px-2.5 py-0.5 text-[11px] font-medium text-slate-700 bg-blue-50/90 border border-blue-100 rounded-full whitespace-nowrap">
                              Trip: {b.tripStatus}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Customer & Trip Details */}
                      <td className="py-4 px-4">
                        <div className="space-y-1.5 min-w-[200px]">
                          <div className="flex items-center gap-1.5 font-semibold text-sm text-slate-900">
                            <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <span>{b.customerName}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs font-mono text-slate-700">
                            <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <span>{b.customerPhone || '—'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-800">
                            <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            <span>
                              {b.pickupLocation} → {b.dropLocation}
                            </span>
                          </div>
                          <div>
                            <span className="inline-flex items-center px-2.5 py-0.5 text-[11px] font-medium text-slate-700 bg-blue-50/90 border border-blue-100 rounded-full">
                              {b.tripPackage || 'Outstation Package'}
                              {b.distanceKm > 0 ? ` (${formatNumber(b.distanceKm)} km)` : ''}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Vehicle & Driver */}
                      <td className="py-4 px-4">
                        <div className="space-y-2 min-w-[175px]">
                          <div className="flex items-start gap-2">
                            <CarFront className="w-3.5 h-3.5 text-slate-600 shrink-0 mt-0.5" />
                            <div className="leading-snug">
                              <div className="text-slate-600">
                                Vehicle:{' '}
                                <strong className="font-semibold text-slate-900">
                                  {singularCategory}
                                  {b.vehicleModel ? ` - ${b.vehicleModel}` : ''}
                                </strong>
                              </div>
                              <div className="font-mono text-slate-800">
                                ({b.vehicleNumber || 'TBD'})
                              </div>
                            </div>
                          </div>

                          <div className="flex items-start gap-2">
                            <User className="w-3.5 h-3.5 text-slate-600 shrink-0 mt-0.5" />
                            <div className="leading-snug">
                              <div className="text-slate-600">
                                Driver:{' '}
                                <strong className="font-semibold text-slate-900">
                                  {b.driverName || 'Unassigned'}
                                </strong>
                              </div>
                              {b.driverPhone && (
                                <div className="font-mono text-slate-800">({b.driverPhone})</div>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Amount */}
                      <td className="py-4 px-4 min-w-[155px]">
                        <div
                          className={`text-xl font-bold font-mono tabular-nums ${
                            isPaid ? 'text-emerald-600' : 'text-amber-600'
                          }`}
                        >
                          {formatINR(b.totalAmount)}
                        </div>
                        <div className="mt-1.5 space-y-0.5 text-[11px] text-slate-600">
                          <div className="flex items-center justify-between gap-4">
                            <span>Base Fare:</span>
                            <span className="font-mono tabular-nums text-slate-800">
                              {formatINR(b.baseAmount)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span>Toll:</span>
                            <span className="font-mono tabular-nums text-slate-800">
                              {formatINR(b.tollCharges)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span>Parking:</span>
                            <span className="font-mono tabular-nums text-slate-800">
                              {formatINR(b.parkingCharges)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span>GST ({b.gstPercent ?? 0}%):</span>
                            <span className="font-mono tabular-nums text-slate-800">
                              {formatINR(b.gstAmount)}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => togglePaymentStatus(b)}
                          title="Click to toggle Paid / Pending"
                          className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                            isPaid
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                          }`}
                        >
                          {isPaid ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          {b.paymentStatus}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4">
                        <div className="flex flex-col items-center gap-1.5 w-36 mx-auto">
                          <button
                            type="button"
                            onClick={() => setPreviewInvoice(b)}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download PDF
                          </button>

                          <button
                            type="button"
                            onClick={() => openEdit(b)}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Pencil className="w-3.5 h-3.5 text-slate-600" />
                            Edit Details
                          </button>

                          <button
                            type="button"
                            onClick={() => onDelete(b.id)}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50/40 border border-rose-200 hover:bg-rose-100/70 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer & Pagination */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            {filteredInvoices.length === 0
              ? 'Showing 0 of 0 invoices'
              : `Showing ${startCount} to ${endCount} of ${filteredInvoices.length} invoice${filteredInvoices.length === 1 ? '' : 's'}`}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setPage(pageNum)}
                className={`w-8 h-8 inline-flex items-center justify-center text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  safePage === pageNum
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Generate / Edit Invoice Modal */}
      <Modal
        open={modalOpen}
        title={form.id ? 'Edit Invoice & Trip Details' : 'Generate New Invoice'}
        subtitle="Customer billing, route assignment, vehicle & driver details, and GST breakdown"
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
              <FieldLabel label="Invoice / Trip Date" required />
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
                <FieldLabel label="Trip Package" />
                <input
                  type="text"
                  maxLength={80}
                  value={form.tripPackage}
                  onChange={(e) => setForm({ ...form, tripPackage: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel label="Distance (km)" />
                <input
                  type="number"
                  min={0}
                  value={form.distanceKm}
                  onChange={(e) =>
                    setForm({ ...form, distanceKm: Math.max(0, Number(e.target.value) || 0) })
                  }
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
                list="invoice-vehicle-list"
                required
                maxLength={30}
                value={form.vehicleNumber}
                onChange={(e) => handleSelectVehicle(e.target.value)}
                placeholder="e.g. AP39Y8820"
                className={inputClass}
              />
              <datalist id="invoice-vehicle-list">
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
                placeholder="e.g. Swiftdezire"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Driver Name" required />
              <input
                type="text"
                list="invoice-driver-list"
                required
                maxLength={100}
                value={form.driverName}
                onChange={(e) => handleSelectDriver(e.target.value)}
                className={inputClass}
              />
              <datalist id="invoice-driver-list">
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
              <FieldLabel label="Trip Status" />
              <select
                value={form.tripStatus}
                onChange={(e) => setForm({ ...form, tripStatus: e.target.value as TripStatus })}
                className={selectClass}
              >
                <option value="Completed">Completed</option>
                <option value="Active">Active</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Invoice Status" />
              <select
                value={form.paymentStatus}
                onChange={(e) =>
                  setForm({ ...form, paymentStatus: e.target.value as PaymentStatus })
                }
                className={selectClass}
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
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
              Invoice Amount &amp; GST Breakdown (INR)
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
                <FieldLabel label="Toll" />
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
                <FieldLabel label="Parking" />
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
                <FieldLabel label="GST (%)" />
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
                <FieldLabel label="Invoice Total" />
                <div className="px-3 py-2 text-sm font-mono font-bold tabular-nums text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md">
                  {formatINR(form.totalAmount)}
                </div>
              </div>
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
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer"
            >
              {form.id ? 'Save Invoice Changes' : 'Generate Invoice'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Printable GST Invoice PDF Modal */}
      <GstInvoiceModal
        booking={previewInvoice}
        workspace={workspace}
        onClose={() => setPreviewInvoice(null)}
      />
    </div>
  );
}
