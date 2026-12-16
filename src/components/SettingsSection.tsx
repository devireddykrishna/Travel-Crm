import React, { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import type { WorkspaceProfile } from '../types/crm';
import { formatINR } from '../utils/formatters';
import { FieldLabel, inputClass, selectClass } from './ui/Primitives';

export function SettingsSection({
  workspace,
  onSaveWorkspace,
  onExportJson,
  onImportJson,
  onResetSample,
  onClearAll,
}: {
  workspace: WorkspaceProfile;
  onSaveWorkspace: (updates: Partial<WorkspaceProfile>) => void;
  onExportJson: () => string;
  onImportJson: (raw: string) => { added: number; skipped: number };
  onResetSample: () => void;
  onClearAll: () => void;
}) {
  const [form, setForm] = useState<WorkspaceProfile>(workspace);
  const [feedback, setFeedback] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(workspace);
  }, [workspace]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveWorkspace(form);
    setFeedback('Workspace profile and GST invoicing settings saved.');
  };

  const handleDownloadBackup = () => {
    const json = onExportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fleetcrm-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Workspace JSON backup downloaded.');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = onImportJson(text);
      setFeedback(
        `Import complete: ${result.added} new records added, ${result.skipped} duplicate records skipped.`,
      );
    } catch {
      setFeedback('Could not import JSON file. Please verify the backup format.');
    }
    e.target.value = '';
  };

  const expiryDate = new Date(workspace.subExpiresAtMillis).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="max-w-4xl space-y-8">
      {feedback && (
        <div className="bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium px-4 py-3 rounded-md">
          {feedback}
        </div>
      )}

      {/* Agency & Tax Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-lg p-6 space-y-6"
      >
        <div className="pb-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Agency Profile &amp; GST Invoicing Defaults
            </h2>
            <p className="text-xs text-slate-500">
              Used across tax invoices, booking defaults, and corporate account statements
            </p>
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer whitespace-nowrap"
          >
            Save Settings
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel label="Display Agency Name" required />
            <input
              type="text"
              required
              maxLength={150}
              value={form.agencyName}
              onChange={(e) => setForm({ ...form, agencyName: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel label="Registered Legal Company Name" />
            <input
              type="text"
              maxLength={150}
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel label="Agency GSTIN" required />
            <input
              type="text"
              required
              maxLength={30}
              value={form.agencyGstin}
              onChange={(e) => setForm({ ...form, agencyGstin: e.target.value.toUpperCase() })}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <FieldLabel label="PAN Number" />
            <input
              type="text"
              maxLength={20}
              value={form.panNumber}
              onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <FieldLabel label="Default GST Slab (%)" />
            <select
              value={form.defaultGstPercent}
              onChange={(e) =>
                setForm({ ...form, defaultGstPercent: Number(e.target.value) || 0 })
              }
              className={selectClass}
            >
              <option value={0}>0%</option>
              <option value={5}>5%</option>
              <option value={12}>12%</option>
              <option value={18}>18%</option>
              <option value={28}>28%</option>
            </select>
          </div>
          <div>
            <FieldLabel label="Invoice Number Prefix" />
            <input
              type="text"
              maxLength={20}
              value={form.invoicePrefix}
              onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value.toUpperCase() })}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <FieldLabel label="Owner Name" />
            <input
              type="text"
              maxLength={120}
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel label="Business Email" />
            <input
              type="email"
              maxLength={150}
              value={form.businessEmail}
              onChange={(e) => setForm({ ...form, businessEmail: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel label="Primary Mobile / Dispatch Phone" />
            <input
              type="text"
              maxLength={30}
              value={form.mobileNumber}
              onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel label="City &amp; State" />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                maxLength={80}
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="City"
                className={inputClass}
              />
              <input
                type="text"
                maxLength={80}
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                placeholder="State"
                className={inputClass}
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <FieldLabel label="Registered Office Address" />
            <input
              type="text"
              maxLength={300}
              value={form.companyAddress}
              onChange={(e) => setForm({ ...form, companyAddress: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>
      </form>

      {/* Subscription Plan Status */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Subscription Plan · {workspace.subPlanName}
            </h3>
            <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {formatINR(workspace.subPriceInr)} / billing cycle · Coupon{' '}
              {workspace.subCouponCode || 'None'} · Active until {expiryDate}
            </p>
          </div>
          <div className="text-xs text-slate-500">
            {/* TODO: Connect live Razorpay / Stripe billing checkout when deployed */}
            Plan status synced to workspace profile
          </div>
        </div>
      </section>

      {/* Sync Backup & Sample Data Management */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Data Backup, Deduplicated Import &amp; Workspace Reset
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Export all collections to JSON or safely import records with automatic duplicate key detection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON Backup
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Backup (Safe Dedupe)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              onResetSample();
              setFeedback('Sample fleet dataset restored.');
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restore Sample Data
          </button>

          <button
            type="button"
            onClick={() => {
              onClearAll();
              setFeedback('All workspace records cleared.');
            }}
            className="px-3.5 py-2 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-md hover:bg-rose-50 cursor-pointer"
          >
            Clear All Records
          </button>
        </div>
      </section>
    </div>
  );
}
