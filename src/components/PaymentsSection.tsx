import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import type { Booking, PaymentRecord, PaymentStatus } from '../types/crm';
import { formatDateDisplay, formatINR, todayISO } from '../utils/formatters';
import {
  EmptyState,
  FieldLabel,
  Modal,
  SemanticStatus,
  inputClass,
  selectClass,
} from './ui/Primitives';

const PAYMENT_CATEGORIES = [
  'EMI Payment',
  'Driver Advance',
  'Salaries',
  'Office Rent',
  'Maintenance',
  'Fuel Settlement',
  'Food & Beverages',
  'Insurance & Permits',
];

type PaymentFormState = Omit<
  PaymentRecord,
  'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
> & { id?: string };

function makeBlankPayment(): PaymentFormState {
  return {
    paymentCategory: 'Driver Advance',
    paymentNotes: '',
    amount: 0,
    paidTo: '',
    recipientPhone: '',
    paymentChannel: 'UPI',
    paymentStatus: 'Paid',
    paymentDate: todayISO(),
    referenceNumber: '',
    bookingId: '',
  };
}

export function PaymentsSection({
  payments,
  bookings,
  externalCreateTrigger,
  onSave,
  onDelete,
}: {
  payments: PaymentRecord[];
  bookings: Booking[];
  externalCreateTrigger: number;
  onSave: (draft: PaymentFormState) => void;
  onDelete: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | PaymentStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PaymentFormState>(makeBlankPayment);

  useEffect(() => {
    if (externalCreateTrigger > 0) {
      setForm(makeBlankPayment());
      setModalOpen(true);
    }
  }, [externalCreateTrigger]);

  const bookingMap = useMemo(() => {
    const map = new Map<string, Booking>();
    for (const b of bookings) map.set(b.id, b);
    return map;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter !== 'All' && p.paymentStatus !== statusFilter) return false;
      if (categoryFilter !== 'All' && p.paymentCategory !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.paidTo.toLowerCase().includes(q) ||
        p.paymentCategory.toLowerCase().includes(q) ||
        p.paymentNotes.toLowerCase().includes(q) ||
        p.referenceNumber.toLowerCase().includes(q)
      );
    });
  }, [payments, search, statusFilter, categoryFilter]);

  const totals = useMemo(() => {
    const paid = filtered
      .filter((p) => p.paymentStatus === 'Paid')
      .reduce((s, p) => s + p.amount, 0);
    const pending = filtered
      .filter((p) => p.paymentStatus === 'Pending')
      .reduce((s, p) => s + p.amount, 0);
    return { paid, pending };
  }, [filtered]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              {(['All', 'Paid', 'Pending'] as const).map((status) => (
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
              aria-label="Filter by payment category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              <option value="All">All Categories</option>
              {PAYMENT_CATEGORIES.map((cat) => (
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
              placeholder="Search payee, UTR, notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-6 text-xs text-slate-600 tabular-nums">
          <span>
            Paid Outflow <strong className="font-mono font-semibold text-slate-900">{formatINR(totals.paid)}</strong>
          </span>
          <span>
            Pending Payables <strong className="font-mono font-semibold text-amber-700">{formatINR(totals.pending)}</strong>
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No operational payment entries"
          description="Record vehicle EMIs, driver advances, staff salaries, workshop bills, and office rent."
          actionLabel="Record Payment"
          onAction={() => {
            setForm(makeBlankPayment());
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Category &amp; Notes</th>
                  <th className="py-3 px-4">Paid To &amp; Ref</th>
                  <th className="py-3 px-4">Linked Trip</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((p) => {
                  const linkedBooking = p.bookingId ? bookingMap.get(p.bookingId) : undefined;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap font-mono tabular-nums text-slate-700">
                        {formatDateDisplay(p.paymentDate)}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-semibold text-slate-900">{p.paymentCategory}</div>
                        <div className="text-slate-500 mt-0.5 truncate">{p.paymentNotes}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">{p.paidTo || '—'}</div>
                        <div className="font-mono text-slate-500 mt-0.5">
                          {p.paymentChannel}
                          {p.referenceNumber ? ` · ${p.referenceNumber}` : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {linkedBooking ? (
                          <div>
                            <div className="font-medium text-slate-800">
                              {linkedBooking.customerName}
                            </div>
                            <div className="font-mono text-[11px] text-slate-500">
                              {linkedBooking.vehicleNumber}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">General Ops</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            onSave({
                              ...p,
                              paymentStatus: p.paymentStatus === 'Paid' ? 'Pending' : 'Paid',
                            })
                          }
                          title="Click to toggle Paid / Pending"
                          className="cursor-pointer hover:underline"
                        >
                          <SemanticStatus
                            label={p.paymentStatus}
                            tone={p.paymentStatus === 'Paid' ? 'success' : 'warning'}
                          />
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {formatINR(p.amount)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setForm({ ...p });
                              setModalOpen(true);
                            }}
                            title="Edit payment"
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(p.id)}
                            title="Delete payment"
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

      <Modal
        open={modalOpen}
        title={form.id ? 'Edit Payment Record' : 'Record Operational Payment'}
        subtitle="EMI, driver advances, rent, workshop repairs, and optional trip linkage"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel label="Category" required />
              <select
                value={form.paymentCategory}
                onChange={(e) => setForm({ ...form, paymentCategory: e.target.value })}
                className={selectClass}
              >
                {PAYMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel label="Amount (INR)" required />
              <input
                type="number"
                min={0}
                required
                value={form.amount}
                onChange={(e) =>
                  setForm({ ...form, amount: Math.max(0, Number(e.target.value) || 0) })
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <FieldLabel label="Paid To (Recipient)" />
              <input
                type="text"
                maxLength={120}
                value={form.paidTo}
                onChange={(e) => setForm({ ...form, paidTo: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Recipient Phone" />
              <input
                type="text"
                maxLength={30}
                value={form.recipientPhone}
                onChange={(e) => setForm({ ...form, recipientPhone: e.target.value })}
                className={inputClass}
              />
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
              </select>
            </div>
            <div>
              <FieldLabel label="Settlement Status" />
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
              <FieldLabel label="Payment Date" required />
              <input
                type="date"
                required
                value={form.paymentDate}
                onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="UTR / Reference Number" />
              <input
                type="text"
                maxLength={100}
                value={form.referenceNumber}
                onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div>
            <FieldLabel label="Link to Booking / Trip (Optional)" />
            <select
              value={form.bookingId}
              onChange={(e) => setForm({ ...form, bookingId: e.target.value })}
              className={selectClass}
            >
              <option value="">No linked booking (General Operations)</option>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.customerName} · {b.pickupLocation} → {b.dropLocation} ({b.vehicleNumber})
                </option>
              ))}
            </select>
          </div>

          <div>
            <FieldLabel label="Payment Notes" required />
            <input
              type="text"
              required
              maxLength={500}
              value={form.paymentNotes}
              onChange={(e) => setForm({ ...form, paymentNotes: e.target.value })}
              placeholder="Monthly Innova EMI, driver advance, or workshop invoice details"
              className={inputClass}
            />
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
              {form.id ? 'Save Entry' : 'Record Payment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
