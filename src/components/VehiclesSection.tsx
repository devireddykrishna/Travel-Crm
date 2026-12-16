import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import type { Vehicle, VehicleCategory, VehicleStatus } from '../types/crm';
import { VEHICLE_CATEGORIES } from '../types/crm';
import {
  formatDateDisplay,
  formatINR,
  formatNumber,
  getExpiryState,
  todayISO,
} from '../utils/formatters';
import {
  EmptyState,
  FieldLabel,
  Modal,
  SemanticStatus,
  inputClass,
  selectClass,
} from './ui/Primitives';

type VehicleFormState = Omit<
  Vehicle,
  'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
> & { id?: string };

const BLANK_VEHICLE: VehicleFormState = {
  registrationNumber: '',
  modelName: '',
  manufacturingYear: '2024',
  category: 'Sedans',
  status: 'Available',
  maintenanceCost: 0,
  serviceDate: todayISO(),
  nextServiceDate: '',
  serviceKilometers: 0,
  presentRunningKilometers: 0,
  nextServiceKilometers: 10000,
  partsChanged: '',
  insuranceDetails: '',
  insuranceExpiryDate: '',
  fitnessDetails: '',
  fitnessExpiryDate: '',
  pollutionDetails: '',
  pollutionExpiryDate: '',
  serviceNotes: '',
};

export function VehiclesSection({
  vehicles,
  externalCreateTrigger,
  onSave,
  onDelete,
}: {
  vehicles: Vehicle[];
  externalCreateTrigger: number;
  onSave: (draft: VehicleFormState) => void;
  onDelete: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | VehicleStatus>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<VehicleFormState>(BLANK_VEHICLE);

  useEffect(() => {
    if (externalCreateTrigger > 0) {
      setForm(BLANK_VEHICLE);
      setModalOpen(true);
    }
  }, [externalCreateTrigger]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (statusFilter !== 'All' && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.registrationNumber.toLowerCase().includes(q) ||
        v.modelName.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q)
      );
    });
  }, [vehicles, search, statusFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    setModalOpen(false);
  };

  const renderComplianceTag = (label: string, date: string) => {
    const state = getExpiryState(date, 30);
    if (state === 'unset') return `${label}: —`;
    const color =
      state === 'expired'
        ? 'text-rose-700 font-semibold'
        : state === 'soon'
          ? 'text-amber-700 font-semibold'
          : 'text-slate-600';
    return (
      <span className={color}>
        {label}: {formatDateDisplay(date)}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
          {(['All', 'Available', 'On Trip', 'Maintenance'] as const).map((status) => (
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

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder="Search registration, model..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No fleet vehicles match"
          description="Register fleet vehicles to track odometer schedules, maintenance costs, insurance, fitness, and PUC compliance."
          actionLabel="Add Vehicle"
          onAction={() => {
            setForm(BLANK_VEHICLE);
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Vehicle &amp; Category</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Odometer &amp; Next Service</th>
                  <th className="py-3 px-4">Compliance Deadlines</th>
                  <th className="py-3 px-4 text-right">Maint. Spend</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-semibold text-slate-900">
                        {v.registrationNumber}
                      </div>
                      <div className="text-slate-700 font-medium mt-0.5">{v.modelName}</div>
                      <div className="text-slate-500">
                        {v.category} · {v.manufacturingYear || '—'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <SemanticStatus
                        label={v.status}
                        tone={
                          v.status === 'Available'
                            ? 'success'
                            : v.status === 'On Trip'
                              ? 'info'
                              : 'warning'
                        }
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-mono tabular-nums text-slate-900">
                        {formatNumber(v.presentRunningKilometers)} km
                      </div>
                      <div className="text-slate-500 font-mono tabular-nums mt-0.5">
                        Next: {formatNumber(v.nextServiceKilometers)} km ·{' '}
                        {formatDateDisplay(v.nextServiceDate)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 space-y-0.5 font-mono tabular-nums">
                      <div>{renderComplianceTag('Ins', v.insuranceExpiryDate)}</div>
                      <div>{renderComplianceTag('FC', v.fitnessExpiryDate)}</div>
                      <div>{renderComplianceTag('PUC', v.pollutionExpiryDate)}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {formatINR(v.maintenanceCost)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setForm({ ...v });
                            setModalOpen(true);
                          }}
                          title="Edit vehicle & maintenance"
                          className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(v.id)}
                          title="Delete vehicle"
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
        title={form.id ? `Edit Vehicle · ${form.registrationNumber}` : 'Register Fleet Vehicle'}
        subtitle="Service schedule, odometer intervals, and statutory permit compliance"
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FieldLabel label="Registration Number" required />
              <input
                type="text"
                required
                maxLength={30}
                value={form.registrationNumber}
                onChange={(e) =>
                  setForm({ ...form, registrationNumber: e.target.value.toUpperCase() })
                }
                placeholder="KA-01-MG-4590"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <FieldLabel label="Make &amp; Model" required />
              <input
                type="text"
                required
                maxLength={100}
                value={form.modelName}
                onChange={(e) => setForm({ ...form, modelName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Manufacturing Year" />
              <input
                type="text"
                maxLength={20}
                value={form.manufacturingYear}
                onChange={(e) => setForm({ ...form, manufacturingYear: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <FieldLabel label="Category" required />
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as VehicleCategory })}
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
              <FieldLabel label="Operational Status" />
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as VehicleStatus })}
                className={selectClass}
              >
                <option value="Available">Available</option>
                <option value="On Trip">On Trip</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Cumulative Maintenance (INR)" />
              <input
                type="number"
                min={0}
                value={form.maintenanceCost}
                onChange={(e) =>
                  setForm({ ...form, maintenanceCost: Math.max(0, Number(e.target.value) || 0) })
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <FieldLabel label="Last Service Date" />
              <input
                type="date"
                value={form.serviceDate}
                onChange={(e) => setForm({ ...form, serviceDate: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Next Service Date" required />
              <input
                type="date"
                required
                value={form.nextServiceDate}
                onChange={(e) => setForm({ ...form, nextServiceDate: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Running Odometer (km)" />
              <input
                type="number"
                min={0}
                value={form.presentRunningKilometers}
                onChange={(e) =>
                  setForm({
                    ...form,
                    presentRunningKilometers: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <FieldLabel label="Next Service Km" />
              <input
                type="number"
                min={0}
                value={form.nextServiceKilometers}
                onChange={(e) =>
                  setForm({
                    ...form,
                    nextServiceKilometers: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FieldLabel label="Insurance Policy" />
              <input
                type="text"
                maxLength={200}
                value={form.insuranceDetails}
                onChange={(e) => setForm({ ...form, insuranceDetails: e.target.value })}
                className={inputClass}
              />
              <div className="mt-2">
                <FieldLabel label="Insurance Expiry" />
                <input
                  type="date"
                  value={form.insuranceExpiryDate}
                  onChange={(e) => setForm({ ...form, insuranceExpiryDate: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <FieldLabel label="Fitness Certificate (FC)" />
              <input
                type="text"
                maxLength={200}
                value={form.fitnessDetails}
                onChange={(e) => setForm({ ...form, fitnessDetails: e.target.value })}
                className={inputClass}
              />
              <div className="mt-2">
                <FieldLabel label="Fitness Expiry" />
                <input
                  type="date"
                  value={form.fitnessExpiryDate}
                  onChange={(e) => setForm({ ...form, fitnessExpiryDate: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <FieldLabel label="Pollution / PUC Details" />
              <input
                type="text"
                maxLength={200}
                value={form.pollutionDetails}
                onChange={(e) => setForm({ ...form, pollutionDetails: e.target.value })}
                className={inputClass}
              />
              <div className="mt-2">
                <FieldLabel label="PUC Expiry" />
                <input
                  type="date"
                  value={form.pollutionExpiryDate}
                  onChange={(e) => setForm({ ...form, pollutionExpiryDate: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel label="Parts Replaced" />
              <input
                type="text"
                maxLength={500}
                value={form.partsChanged}
                onChange={(e) => setForm({ ...form, partsChanged: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Service &amp; Inspection Notes" required />
              <input
                type="text"
                required
                maxLength={500}
                value={form.serviceNotes}
                onChange={(e) => setForm({ ...form, serviceNotes: e.target.value })}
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
              {form.id ? 'Save Vehicle' : 'Add Vehicle'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
