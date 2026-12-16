import { VehicleCategory } from '../types/crm';

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  return new Intl.NumberFormat('en-IN').format(safe);
}

export function clampInt(value: unknown, min = 0, max = 100000000): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function truncateStr(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function normalizeVehicleCategory(value: unknown): VehicleCategory {
  const raw = String(value ?? '').trim().toLowerCase();
  if (raw === 'sedan' || raw === 'sedans') return 'Sedans';
  if (raw === 'compact suv' || raw === 'compact suvs') return 'Compact SUVs';
  if (raw === 'suv' || raw === 'suvs') return 'SUVs';
  if (raw === 'tourist traveller' || raw === 'tourist travellers') return 'Tourist Travellers';
  return 'Sedans';
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return '—';
  // Handle YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  return dateStr;
}

export type ExpiryState = 'expired' | 'soon' | 'ok' | 'unset';

export function getExpiryState(dateStr?: string, daysThreshold = 30): ExpiryState {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return 'unset';
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d).getTime();
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const diffDays = Math.ceil((target - todayStart) / 86400000);
  if (diffDays < 0) return 'expired';
  if (diffDays <= daysThreshold) return 'soon';
  return 'ok';
}

export function formatInvoiceNumber(
  bookingId: string,
  tripDate: string,
  prefix = 'INV',
): string {
  const cleanPrefix = (prefix || 'INV').trim().toUpperCase();
  const year = /^\d{4}-\d{2}-\d{2}$/.test(tripDate)
    ? tripDate.slice(0, 4)
    : String(new Date().getFullYear());
  const day = /^\d{4}-\d{2}-\d{2}$/.test(tripDate) ? tripDate.slice(8, 10) : '';
  const tail = bookingId.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase() || '0001';
  return day ? `${cleanPrefix}-${year}-${tail}-${day}` : `${cleanPrefix}-${year}-${tail}`;
}

