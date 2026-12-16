import React, { useEffect, useMemo, useState } from 'react';
import { FileText, Pencil, Search, Trash2 } from 'lucide-react';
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
import { formatDateDisplay, formatINR, formatNumber, todayISO } from '../utils/formatters';
import { GstInvoiceModal } from './GstInvoiceModal';
import {
  EmptyState,
  FieldLabel,
  Modal,
  SemanticStatus,
  inputClass,
  selectClass,
} from './ui/Primitives';

type BookingFormState = Omit<
  Booking,
  'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
> & { id?: string };

function makeBlankBooking(defaultGstPercent: number): BookingFormState {
  return {
    customerName: '',
    companyName: '',
    customerAddress: '',
    customerPhone: '',
    pickupLocation: '',
    dropLocation: '',
    tripPackage: 'Outstation Round Trip',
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
  const [statusFilter, setStatusFilter] = useState<'All' | TripStatus>('All');
  const [paymentFilter, setPaymentFilter] = useState<'All' | PaymentStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | VehicleCategory>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<BookingFormState>(() =>
    makeBlankBooking(workspace.defaultGstPercent ?? 5),
  );
  const [invoiceBooking, setInvoiceBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (externalCreateTrigger > 0) {
      setForm(makeBlankBooking(workspace.defaultGstPercent ?? 5));
      setModalOpen(true);
    }
  }, [externalCreateTrigger, workspace.defaultGstPercent]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'All' && b.tripStatus !== statusFilter) return false;
      if (paymentFilter !== 'All' && b.paymentStatus !== paymentFilter) return false;
      if (categoryFilter !== 'All' && b.vehicleCategory !== categoryFilter) return false;
      if (!q) return true;
      return (
        b.customerName.toLowerCase().includes(q) ||
        b.companyName.toLowerCase().includes(q) ||
        b.pickupLocation.toLowerCase().includes(q) ||
        b.dropLocation.toLowerCase().includes(q) ||
        b.vehicleNumber.toLowerCase().includes(q) ||
        b.driverName.toLowerCase().includes(q)
      );
    });
  }, [bookings, statusFilter, paymentFilter, categoryFilter, search]);

  const summary = useMemo(() => {
    const valid = filtered.filter((b) => b.tripStatus !== 'Cancelled');
    const billed = valid.reduce((s, b) => s + b.totalAmount, 0);
    const expenses = valid.reduce((s, b) => s + b.expenseAmount, 0);
    const gst = valid.reduce((s, b) => s + b.gstAmount, 0);
    return { count: filtered.length, billed, expenses, margin: billed - expenses, gst };
  }, [filtered]);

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
    <div className="space-y-6">
      {/* Filter & Summary Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              {(['All', 'Active', 'Completed', 'Cancelled'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by payment status"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as 'All' | PaymentStatus)}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              <option value="All">All Payments</option>
              <option value="Paid">Paid Only</option>
              <option value="Pending">Pending Only</option>
            </select>

            <select
              aria-label="Filter by vehicle category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | VehicleCategory)}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              <option value="All">All Categories</option>
              {VEHICLE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search customer, route, vehicle..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 tabular-nums">
          <span>
            Showing <strong className="font-semibold text-slate-900">{summary.count}</strong> bookings
          </span>
          <span>
            Gross Billed <strong className="font-mono font-semibold text-slate-900">{formatINR(summary.billed)}</strong>
          </span>
          <span>
            GST <strong className="font-mono font-semibold text-slate-900">{formatINR(summary.gst)}</strong>
          </span>
          <span>
            Trip Expenses <strong className="font-mono font-semibold text-slate-900">{formatINR(summary.expenses)}</strong>
          </span>
          <span>
            Net Trip Margin <strong className="font-mono font-semibold text-emerald-700">{formatINR(summary.margin)}</strong>
          </span>
        </div>
      </div>

      {/* Bookings Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No matching bookings"
          description="Adjust your filters or create a new travel booking with GST billing and trip expense tracking."
          actionLabel="Create Booking"
          onAction={() => {
            setForm(makeBlankBooking(workspace.defaultGstPercent ?? 5));
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Date &amp; Package</th>
                  <th className="py-3 px-4">Customer &amp; Route</th>
                  <th className="py-3 px-4">Fleet &amp; Driver</th>
                  <th className="py-3 px-4">Trip / Payment</th>
                  <th className="py-3 px-4 text-right">Billed (GST)</th>
                  <th className="py-3 px-4 text-right">Expenses</th>
                  <th className="py-3 px-4 text-right">Margin</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((b) => {
                  const margin = b.totalAmount - b.expenseAmount;
                  return (
                    <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-medium text-slate-900 tabular-nums">
                          {formatDateDisplay(b.tripDate)}
                        </div>
                        <div className="text-slate-500">
                          {b.pickupTime || '—'} · {formatNumber(b.distanceKm)} km
                        </div>
                      </td>
                      <td className="py-3.5 px-4 min-w-[210px]">
                        <div className="font-semibold text-slate-900">
                          {b.customerName}
                          {b.companyName ? ` · ${b.companyName}` : ''}
                        </div>
                        <div className="text-slate-600 mt-0.5">
                          {b.pickupLocation} → {b.dropLocation}
                        </div>
                        <div className="text-slate-400 font-mono mt-0.5">{b.customerPhone}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-medium text-slate-900">
                          {b.vehicleNumber || 'Unassigned'}
                        </div>
                        <div className="text-slate-500">
                          {b.driverName} · {b.vehicleCategory}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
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
                          <button
                            type="button"
                            onClick={() => togglePaymentStatus(b)}
                            className="text-left cursor-pointer hover:underline"
                            title="Click to toggle Paid / Pending"
                          >
                            <SemanticStatus
                              label={`${b.paymentStatus} · ${b.paymentChannel}`}
                              tone={b.paymentStatus === 'Paid' ? 'success' : 'warning'}
                            />
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="font-mono font-semibold tabular-nums text-slate-900">
                          {formatINR(b.totalAmount)}
                        </div>
                        <div className="text-slate-500 font-mono tabular-nums">
                          GST {formatINR(b.gstAmount)} ({b.gstPercent}%)
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono tabular-nums text-slate-700">
                        {formatINR(b.expenseAmount)}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right whitespace-nowrap font-mono font-semibold tabular-nums ${
                          margin >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {formatINR(margin)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setInvoiceBooking(b)}
                            title="View GST Invoice"
                            className="p-1.5 text-slate-500 hover:text-blue-700 rounded cursor-pointer"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(b)}
                            title="Edit booking"
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(b.id)}
                            title="Delete booking"
                            className="p-1.5 text-slate-500 hover:text-rose-700 rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Booking Form Modal */}
      <Modal
        open={modalOpen}
        title={form.id ? 'Edit Booking & Trip Expenses' : 'New Travel Booking'}
        subtitle="Customer billing, GST computation, fleet assignment, and exact trip expense ledger"
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Quick Autofill Customer */}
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

          {/* Section 1: Customer & Route */}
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
              <FieldLabel label="Billing Address" />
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
                <FieldLabel label="Distance (km)" />
                <input
                  type="number"
                  min={0}
                  value={form.distanceKm}
                  onChange={(e) => setForm({ ...form, distanceKm: Number(e.target.value) || 0 })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Section 2: Fleet & Status */}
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
                placeholder="e.g. KA-01-MG-4590"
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
              <FieldLabel label="Trip Status" />
              <select
                value={form.tripStatus}
                onChange={(e) => setForm({ ...form, tripStatus: e.target.value as TripStatus })}
                className={selectClass}
              >
                <option value="Active">Active</option>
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

          {/* Section 3: Customer Billing & GST */}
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

          {/* Section 4: Exact Trip Operating Expenses */}
          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Trip Operating Expenses (INR)
              </h3>
              <div className="text-xs font-mono tabular-nums text-slate-700">
                Total Expenses: <strong>{formatINR(form.expenseAmount)}</strong> · Net Margin:{' '}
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
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer"
            >
              {form.id ? 'Save Changes' : 'Create Booking'}
            </button>
          </div>
        </form>
      </Modal>

      <GstInvoiceModal
        booking={invoiceBooking}
        workspace={workspace}
        onClose={() => setInvoiceBooking(null)}
      />
    </div>
  );
}
