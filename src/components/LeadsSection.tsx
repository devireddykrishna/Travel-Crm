import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRightCircle, Pencil, Search, Trash2 } from 'lucide-react';
import type {
  Lead,
  LeadPriority,
  LeadSource,
  LeadStatus,
  VehicleCategory,
} from '../types/crm';
import { VEHICLE_CATEGORIES } from '../types/crm';
import { formatINR } from '../utils/formatters';
import {
  EmptyState,
  FieldLabel,
  Modal,
  SemanticStatus,
  inputClass,
  selectClass,
} from './ui/Primitives';

type LeadFormState = Omit<
  Lead,
  'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
> & { id?: string };

const BLANK_LEAD: LeadFormState = {
  clientName: '',
  clientPhone: '',
  customerAddress: '',
  clientEmail: '',
  pickupLocation: '',
  dropLocation: '',
  routeSummary: '',
  travelDateTime: '',
  tripType: 'Outstation Round Trip',
  preferredCategory: 'Sedans',
  quotedAmount: 0,
  status: 'New',
  priority: 'Medium',
  passengersCount: 4,
  tripNotes: '',
  source: 'Website',
  referrerName: '',
  referrerPhone: '',
  referrerOrganization: '',
  referralCommission: '',
  commissionStatus: '',
  referenceNotes: '',
};

export function LeadsSection({
  leads,
  externalCreateTrigger,
  onSave,
  onDelete,
  onConvertToBooking,
}: {
  leads: Lead[];
  externalCreateTrigger: number;
  onSave: (draft: LeadFormState) => void;
  onDelete: (id: string) => void;
  onConvertToBooking: (lead: Lead) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | LeadStatus>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<LeadFormState>(BLANK_LEAD);

  useEffect(() => {
    if (externalCreateTrigger > 0) {
      setForm(BLANK_LEAD);
      setModalOpen(true);
    }
  }, [externalCreateTrigger]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter !== 'All' && l.status !== statusFilter) return false;
      if (!q) return true;
      return (
        l.clientName.toLowerCase().includes(q) ||
        l.clientPhone.toLowerCase().includes(q) ||
        l.routeSummary.toLowerCase().includes(q) ||
        l.source.toLowerCase().includes(q)
      );
    });
  }, [leads, search, statusFilter]);

  const pipelineValue = useMemo(
    () =>
      filtered
        .filter((l) => l.status !== 'Lost')
        .reduce((sum, l) => sum + l.quotedAmount, 0),
    [filtered],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const summary =
      form.routeSummary.trim() ||
      [form.pickupLocation, form.dropLocation].filter(Boolean).join(' to ');
    onSave({ ...form, routeSummary: summary || 'Custom Travel Inquiry' });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(['All', 'New', 'Quoted', 'Converted', 'Lost'] as const).map((status) => (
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
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            Pipeline Value: <strong className="text-slate-900">{formatINR(pipelineValue)}</strong>
          </span>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder="Search client, route, source..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No inquiries in this stage"
          description="Log prospective client inquiries with route quotes, vehicle preferences, and referral tracking."
          actionLabel="Add Lead"
          onAction={() => {
            setForm(BLANK_LEAD);
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Prospect</th>
                  <th className="py-3 px-4">Route &amp; Schedule</th>
                  <th className="py-3 px-4">Category &amp; Source</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4 text-right">Quoted</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{lead.clientName}</div>
                      <div className="font-mono text-slate-500 mt-0.5">{lead.clientPhone}</div>
                      {lead.referrerName && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Ref: {lead.referrerName} ({lead.referralCommission || '—'})
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-medium text-slate-900">{lead.routeSummary}</div>
                      <div className="text-slate-500 mt-0.5">
                        {lead.travelDateTime || 'Flexible dates'} · {lead.passengersCount} pax
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="text-slate-900">{lead.preferredCategory}</div>
                      <div className="text-slate-500">
                        {lead.source} · {lead.priority} Priority
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <SemanticStatus
                        label={lead.status}
                        tone={
                          lead.status === 'Converted'
                            ? 'success'
                            : lead.status === 'Quoted'
                              ? 'info'
                              : lead.status === 'New'
                                ? 'warning'
                                : 'danger'
                        }
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatINR(lead.quotedAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {lead.status !== 'Converted' && (
                          <button
                            type="button"
                            onClick={() => onConvertToBooking(lead)}
                            title="Convert lead into active booking"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded cursor-pointer whitespace-nowrap"
                          >
                            <ArrowRightCircle className="w-3.5 h-3.5" />
                            Convert
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setForm({ ...lead });
                            setModalOpen(true);
                          }}
                          title="Edit lead"
                          className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(lead.id)}
                          title="Delete lead"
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
        title={form.id ? 'Edit Lead Inquiry' : 'Log New Travel Lead'}
        subtitle="Route quote, vehicle category preference, and referral partner details"
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel label="Client Name" required />
              <input
                type="text"
                required
                maxLength={100}
                value={form.clientName}
                onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Client Phone" required />
              <input
                type="text"
                required
                maxLength={30}
                value={form.clientPhone}
                onChange={(e) => setForm({ ...form, clientPhone: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Pickup Location" />
              <input
                type="text"
                maxLength={150}
                value={form.pickupLocation}
                onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Drop Location" />
              <input
                type="text"
                maxLength={150}
                value={form.dropLocation}
                onChange={(e) => setForm({ ...form, dropLocation: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel label="Route &amp; Package Summary" required />
              <input
                type="text"
                required
                maxLength={200}
                value={form.routeSummary}
                onChange={(e) => setForm({ ...form, routeSummary: e.target.value })}
                placeholder="e.g. Bengaluru to Coorg 3 Days Round Trip"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Travel Date &amp; Time" />
              <input
                type="text"
                maxLength={60}
                value={form.travelDateTime}
                onChange={(e) => setForm({ ...form, travelDateTime: e.target.value })}
                placeholder="2026-12-22 06:00 AM"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Preferred Vehicle Category" />
              <select
                value={form.preferredCategory}
                onChange={(e) =>
                  setForm({ ...form, preferredCategory: e.target.value as VehicleCategory })
                }
                className={selectClass}
              >
                {VEHICLE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel label="Quoted Amount (INR)" required />
              <input
                type="number"
                min={0}
                required
                value={form.quotedAmount}
                onChange={(e) =>
                  setForm({ ...form, quotedAmount: Math.max(0, Number(e.target.value) || 0) })
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <FieldLabel label="Status" />
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as LeadStatus })}
                  className={selectClass}
                >
                  <option value="New">New</option>
                  <option value="Quoted">Quoted</option>
                  <option value="Converted">Converted</option>
                  <option value="Lost">Lost</option>
                </select>
              </div>
              <div>
                <FieldLabel label="Source" />
                <select
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value as LeadSource })}
                  className={selectClass}
                >
                  <option value="Website">Website</option>
                  <option value="Phone">Phone</option>
                  <option value="Corporate">Corporate</option>
                  <option value="Referral">Referral</option>
                </select>
              </div>
              <div>
                <FieldLabel label="Priority" />
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value as LeadPriority })}
                  className={selectClass}
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>
          </div>

          {/* Referral Tracking */}
          <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FieldLabel label="Referrer Name" />
              <input
                type="text"
                maxLength={100}
                value={form.referrerName}
                onChange={(e) => setForm({ ...form, referrerName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Referrer Organization" />
              <input
                type="text"
                maxLength={120}
                value={form.referrerOrganization}
                onChange={(e) => setForm({ ...form, referrerOrganization: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Referral Commission" />
              <input
                type="text"
                maxLength={60}
                value={form.referralCommission}
                onChange={(e) => setForm({ ...form, referralCommission: e.target.value })}
                placeholder="e.g. 5% or ₹1,000"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <FieldLabel label="Trip Notes" />
            <input
              type="text"
              maxLength={600}
              value={form.tripNotes}
              onChange={(e) => setForm({ ...form, tripNotes: e.target.value })}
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
              {form.id ? 'Save Lead' : 'Create Lead'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
