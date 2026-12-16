import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import type { Driver, DriverStatus, Vehicle, VehicleCategory } from '../types/crm';
import { VEHICLE_CATEGORIES } from '../types/crm';
import { formatINR, formatNumber } from '../utils/formatters';
import {
  EmptyState,
  FieldLabel,
  Modal,
  SemanticStatus,
  inputClass,
  selectClass,
} from './ui/Primitives';

type DriverFormState = Omit<
  Driver,
  'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
> & { id?: string };

const BLANK_DRIVER: DriverFormState = {
  name: '',
  phone: '',
  address: '',
  licenseNumber: '',
  aadharNumber: '',
  documentsUploaded: '',
  assignedVehicle: '',
  vehicleCategory: 'Sedans',
  status: 'Available',
  tripsCompleted: 0,
  earningsTotal: 0,
};

export function DriversSection({
  drivers,
  vehicles,
  externalCreateTrigger,
  onSave,
  onDelete,
}: {
  drivers: Driver[];
  vehicles: Vehicle[];
  externalCreateTrigger: number;
  onSave: (draft: DriverFormState) => void;
  onDelete: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | DriverStatus>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<DriverFormState>(BLANK_DRIVER);

  useEffect(() => {
    if (externalCreateTrigger > 0) {
      setForm(BLANK_DRIVER);
      setModalOpen(true);
    }
  }, [externalCreateTrigger]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drivers.filter((d) => {
      if (statusFilter !== 'All' && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.phone.toLowerCase().includes(q) ||
        d.licenseNumber.toLowerCase().includes(q) ||
        d.assignedVehicle.toLowerCase().includes(q)
      );
    });
  }, [drivers, search, statusFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    setModalOpen(false);
  };

  const cycleStatus = (driver: Driver) => {
    const next: DriverStatus =
      driver.status === 'Available'
        ? 'On Trip'
        : driver.status === 'On Trip'
          ? 'Off Duty'
          : 'Available';
    onSave({ ...driver, status: next });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
          {(['All', 'Available', 'On Trip', 'Off Duty'] as const).map((status) => (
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
            placeholder="Search driver, DL, vehicle..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No drivers found"
          description="Add chauffeurs to your roster with commercial driving license, KYC, and vehicle assignments."
          actionLabel="Add Driver"
          onAction={() => {
            setForm(BLANK_DRIVER);
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Driver &amp; Contact</th>
                  <th className="py-3 px-4">License &amp; KYC</th>
                  <th className="py-3 px-4">Assigned Vehicle</th>
                  <th className="py-3 px-4">Duty Status</th>
                  <th className="py-3 px-4 text-right">Trips</th>
                  <th className="py-3 px-4 text-right">Earnings</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{d.name}</div>
                      <div className="font-mono text-slate-500 mt-0.5">{d.phone}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-mono text-slate-800">{d.licenseNumber}</div>
                      <div className="text-slate-500 mt-0.5 truncate max-w-[220px]">
                        {d.documentsUploaded || 'KYC Pending'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-900 font-medium">{d.assignedVehicle}</div>
                      <div className="text-slate-500">{d.vehicleCategory}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => cycleStatus(d)}
                        title="Click to cycle duty status"
                        className="cursor-pointer hover:underline"
                      >
                        <SemanticStatus
                          label={d.status}
                          tone={
                            d.status === 'Available'
                              ? 'success'
                              : d.status === 'On Trip'
                                ? 'info'
                                : 'neutral'
                          }
                        />
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {formatNumber(d.tripsCompleted)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {formatINR(d.earningsTotal)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setForm({ ...d });
                            setModalOpen(true);
                          }}
                          title="Edit driver"
                          className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(d.id)}
                          title="Remove driver"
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
        title={form.id ? 'Edit Driver Profile' : 'Add Driver to Roster'}
        subtitle="Commercial driving license, KYC records, and assigned fleet vehicle"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel label="Full Name" required />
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
              <FieldLabel label="Commercial License Number" required />
              <input
                type="text"
                required
                maxLength={40}
                value={form.licenseNumber}
                onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <FieldLabel label="Aadhaar / ID Number" />
              <input
                type="text"
                maxLength={40}
                value={form.aadharNumber}
                onChange={(e) => setForm({ ...form, aadharNumber: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <FieldLabel label="Assigned Vehicle" required />
              <input
                type="text"
                list="driver-vehicle-options"
                required
                maxLength={120}
                value={form.assignedVehicle}
                onChange={(e) => setForm({ ...form, assignedVehicle: e.target.value })}
                placeholder="e.g. Toyota Innova Crysta (KA-01-MG-4590)"
                className={inputClass}
              />
              <datalist id="driver-vehicle-options">
                {vehicles.map((v) => (
                  <option key={v.id} value={`${v.modelName} (${v.registrationNumber})`} />
                ))}
              </datalist>
            </div>
            <div>
              <FieldLabel label="Vehicle Category" />
              <select
                value={form.vehicleCategory}
                onChange={(e) =>
                  setForm({ ...form, vehicleCategory: e.target.value as VehicleCategory })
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
              <FieldLabel label="Duty Status" />
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as DriverStatus })}
                className={selectClass}
              >
                <option value="Available">Available</option>
                <option value="On Trip">On Trip</option>
                <option value="Off Duty">Off Duty</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Trips Completed" />
                <input
                  type="number"
                  min={0}
                  value={form.tripsCompleted}
                  onChange={(e) =>
                    setForm({ ...form, tripsCompleted: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <FieldLabel label="Total Earnings (INR)" />
                <input
                  type="number"
                  min={0}
                  value={form.earningsTotal}
                  onChange={(e) =>
                    setForm({ ...form, earningsTotal: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            </div>
          </div>

          <div>
            <FieldLabel label="Address" />
            <input
              type="text"
              maxLength={250}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <FieldLabel label="Uploaded KYC &amp; Permit Notes" />
            <input
              type="text"
              maxLength={500}
              value={form.documentsUploaded}
              onChange={(e) => setForm({ ...form, documentsUploaded: e.target.value })}
              placeholder="e.g. DL Verified, Police Clearance, Commercial Badge"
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
              {form.id ? 'Save Driver' : 'Add Driver'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
