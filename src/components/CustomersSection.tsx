import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import type { Customer } from '../types/crm';
import { formatINR, formatNumber } from '../utils/formatters';
import { EmptyState, FieldLabel, Modal, SemanticStatus, inputClass } from './ui/Primitives';

type CustomerFormState = Omit<
  Customer,
  'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
> & { id?: string };

const BLANK_CUSTOMER: CustomerFormState = {
  name: '',
  address: '',
  phone: '',
  email: '',
  companyName: '',
  gstin: '',
  totalBookings: 0,
  totalBilled: 0,
  pendingBalance: 0,
};

export function CustomersSection({
  customers,
  externalCreateTrigger,
  onSave,
  onDelete,
}: {
  customers: Customer[];
  externalCreateTrigger: number;
  onSave: (draft: CustomerFormState) => void;
  onDelete: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [outstandingOnly, setOutstandingOnly] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CustomerFormState>(BLANK_CUSTOMER);

  useEffect(() => {
    if (externalCreateTrigger > 0) {
      setForm(BLANK_CUSTOMER);
      setModalOpen(true);
    }
  }, [externalCreateTrigger]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (outstandingOnly && c.pendingBalance <= 0) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.companyName.toLowerCase().includes(q) ||
        c.gstin.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      );
    });
  }, [customers, search, outstandingOnly]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
          <button
            type="button"
            onClick={() => setOutstandingOnly(false)}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              !outstandingOnly ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            All Accounts
          </button>
          <button
            type="button"
            onClick={() => setOutstandingOnly(true)}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              outstandingOnly ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Pending Balance
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder="Search client, company, GSTIN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No customer accounts found"
          description="Add corporate and repeat retail accounts with GSTIN details to track billed totals and receivables."
          actionLabel="Add Customer"
          onAction={() => {
            setForm(BLANK_CUSTOMER);
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Account &amp; Contact</th>
                  <th className="py-3 px-4">Company &amp; GSTIN</th>
                  <th className="py-3 px-4 text-right">Trips</th>
                  <th className="py-3 px-4 text-right">Total Billed</th>
                  <th className="py-3 px-4 text-right">Pending Balance</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{c.name}</div>
                      <div className="text-slate-500 mt-0.5">
                        <span className="font-mono">{c.phone}</span> · {c.email}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900">{c.companyName || 'Individual'}</div>
                      <div className="font-mono text-slate-500 mt-0.5">
                        {c.gstin || 'No GSTIN'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {formatNumber(c.totalBookings)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {formatINR(c.totalBilled)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {c.pendingBalance > 0 ? (
                        <SemanticStatus label={formatINR(c.pendingBalance)} tone="warning" />
                      ) : (
                        <SemanticStatus label="Settled" tone="success" />
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setForm({ ...c });
                            setModalOpen(true);
                          }}
                          title="Edit customer"
                          className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(c.id)}
                          title="Delete customer"
                          className="p-1.5 text-slate-500 hover:text-rose-700 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={form.id ? 'Edit Customer Account' : 'Add Customer Account'}
        subtitle="Corporate GSTIN billing profile and receivable balance"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel label="Contact Name" required />
              <input
                type="text"
                required
                maxLength={100}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Phone Number" required />
              <input
                type="text"
                required
                maxLength={30}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Email Address" required />
              <input
                type="email"
                required
                maxLength={100}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Company Name" required />
              <input
                type="text"
                required
                maxLength={100}
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Customer GSTIN" />
              <input
                type="text"
                maxLength={30}
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                placeholder="29AABCT1332L1ZV"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <FieldLabel label="Total Bookings" />
              <input
                type="number"
                min={0}
                value={form.totalBookings}
                onChange={(e) =>
                  setForm({ ...form, totalBookings: Math.max(0, Number(e.target.value) || 0) })
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <FieldLabel label="Total Billed (INR)" />
              <input
                type="number"
                min={0}
                value={form.totalBilled}
                onChange={(e) =>
                  setForm({ ...form, totalBilled: Math.max(0, Number(e.target.value) || 0) })
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <FieldLabel label="Pending Balance (INR)" />
              <input
                type="number"
                min={0}
                value={form.pendingBalance}
                onChange={(e) =>
                  setForm({ ...form, pendingBalance: Math.max(0, Number(e.target.value) || 0) })
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div>
            <FieldLabel label="Billing Address" />
            <input
              type="text"
              maxLength={250}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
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
              {form.id ? 'Save Account' : 'Add Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
