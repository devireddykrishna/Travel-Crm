import type {
  Booking,
  Customer,
  Driver,
  Lead,
  PaymentRecord,
  WorkspaceProfile,
} from '../types/crm';
import { clampInt, normalizeVehicleCategory, truncateStr } from './formatters';

export type CollectionKey =
  | 'bookings'
  | 'drivers'
  | 'vehicles'
  | 'leads'
  | 'customers'
  | 'payments';

/**
 * Strips local `id` field, preserves exact Trip Expenses (e.g. toll-only without overwriting zeroes),
 * and enforces firestore.rules schema bounds.
 */
export function toFirestoreBooking(
  input: Partial<Booking>,
  userId: string,
  version = 1,
  clientUpdatedAtMs = Date.now(),
): Record<string, unknown> {
  const fuelExpense = clampInt(input.fuelExpense, 0, 100000000);
  const driverBata = clampInt(input.driverBata, 0, 100000000);
  const tollExpense = clampInt(input.tollExpense, 0, 100000000);
  const parkingExpense = clampInt(input.parkingExpense, 0, 100000000);
  const otherExpense = clampInt(input.otherExpense, 0, 100000000);
  const computedExpense =
    fuelExpense + driverBata + tollExpense + parkingExpense + otherExpense;

  const baseAmount = clampInt(input.baseAmount, 0, 100000000);
  const tollCharges = clampInt(input.tollCharges, 0, 100000000);
  const parkingCharges = clampInt(input.parkingCharges, 0, 100000000);
  const gstPercent = clampInt(input.gstPercent ?? 5, 0, 28);
  const gstAmount =
    input.gstAmount !== undefined
      ? clampInt(input.gstAmount, 0, 100000000)
      : Math.round((baseAmount * gstPercent) / 100);
  const totalAmount =
    input.totalAmount !== undefined
      ? clampInt(input.totalAmount, 0, 200000000)
      : baseAmount + tollCharges + parkingCharges + gstAmount;

  return {
    userId,
    customerName: truncateStr(input.customerName, 100),
    companyName: truncateStr(input.companyName, 100),
    customerAddress: truncateStr(input.customerAddress, 250),
    customerPhone: truncateStr(input.customerPhone, 30),
    pickupLocation: truncateStr(input.pickupLocation, 150),
    dropLocation: truncateStr(input.dropLocation, 150),
    tripPackage: truncateStr(input.tripPackage, 80),
    pickupTime: truncateStr(input.pickupTime, 20),
    vehicleCategory: normalizeVehicleCategory(input.vehicleCategory),
    vehicleModel: truncateStr(input.vehicleModel, 100),
    vehicleNumber: truncateStr(input.vehicleNumber, 30),
    driverName: truncateStr(input.driverName, 100),
    driverPhone: truncateStr(input.driverPhone, 30),
    tripStatus:
      input.tripStatus === 'Completed' || input.tripStatus === 'Cancelled'
        ? input.tripStatus
        : 'Active',
    paymentStatus: input.paymentStatus === 'Paid' ? 'Paid' : 'Pending',
    paymentChannel: truncateStr(input.paymentChannel || 'UPI', 50),
    baseAmount,
    tollCharges,
    parkingCharges,
    gstPercent,
    gstAmount,
    totalAmount,
    expenseAmount: computedExpense || clampInt(input.expenseAmount, 0, 100000000),
    fuelExpense,
    driverBata,
    tollExpense,
    parkingExpense,
    otherExpense,
    expenseNotes: truncateStr(input.expenseNotes, 500),
    distanceKm: clampInt(input.distanceKm, 0, 1000000),
    tripDate: truncateStr(input.tripDate, 40),
    version: clampInt(version, 0, 10000000),
    clientUpdatedAtMs: clampInt(clientUpdatedAtMs, 0, 9999999999999),
  };
}

export function normalizePhone(phone: unknown): string {
  return String(phone ?? '').replace(/\D/g, '').slice(-10);
}

export function naturalKey(collection: CollectionKey, item: Record<string, unknown>): string {
  switch (collection) {
    case 'bookings':
      return [
        String(item.customerName ?? '').trim().toLowerCase(),
        normalizePhone(item.customerPhone),
        String(item.tripDate ?? '').trim().toLowerCase(),
        String(item.pickupLocation ?? '').trim().toLowerCase(),
        String(item.dropLocation ?? '').trim().toLowerCase(),
        String(item.totalAmount ?? 0),
      ].join('|');
    case 'drivers':
      return [
        String(item.name ?? '').trim().toLowerCase(),
        normalizePhone(item.phone),
        String(item.licenseNumber ?? '').trim().toLowerCase(),
      ].join('|');
    case 'vehicles':
      return String(item.registrationNumber ?? '').trim().toUpperCase();
    case 'leads':
      return [
        String(item.clientName ?? '').trim().toLowerCase(),
        normalizePhone(item.clientPhone),
        String(item.routeSummary ?? '').trim().toLowerCase(),
      ].join('|');
    case 'customers':
      return [
        String(item.name ?? '').trim().toLowerCase(),
        normalizePhone(item.phone),
        String(item.companyName ?? '').trim().toLowerCase(),
      ].join('|');
    case 'payments':
      return [
        String(item.paymentCategory ?? '').trim().toLowerCase(),
        String(item.paymentDate ?? '').trim().toLowerCase(),
        String(item.amount ?? 0),
        String(item.paidTo ?? '').trim().toLowerCase(),
      ].join('|');
  }
}

export function planSafeMigration<T extends Record<string, unknown>>(
  collection: CollectionKey,
  incomingItems: T[],
  existingItems: T[],
): { toCreate: T[]; skippedDuplicates: T[] } {
  const existingIds = new Set(existingItems.map((i) => String(i.id ?? '')));
  const existingKeys = new Set(existingItems.map((i) => naturalKey(collection, i)));

  const toCreate: T[] = [];
  const skippedDuplicates: T[] = [];

  for (const item of incomingItems) {
    const id = String(item.id ?? '');
    const key = naturalKey(collection, item);
    if ((id && existingIds.has(id)) || (key && existingKeys.has(key))) {
      skippedDuplicates.push(item);
    } else {
      toCreate.push(item);
      if (id) existingIds.add(id);
      if (key) existingKeys.add(key);
    }
  }

  return { toCreate, skippedDuplicates };
}

export function resolveSyncConflict(
  existing: { clientUpdatedAtMs?: number; version?: number },
  incoming: { clientUpdatedAtMs?: number; version?: number },
): 'existing' | 'incoming' {
  const eTs = existing.clientUpdatedAtMs ?? 0;
  const iTs = incoming.clientUpdatedAtMs ?? 0;
  if (iTs > eTs) return 'incoming';
  if (iTs < eTs) return 'existing';
  const eVer = existing.version ?? 0;
  const iVer = incoming.version ?? 0;
  return iVer >= eVer ? 'incoming' : 'existing';
}

export interface ExportBundle {
  exportedAt: string;
  schemaVersion: number;
  workspaceProfile: WorkspaceProfile;
  bookings: Booking[];
  drivers: Driver[];
  vehicles: import('../types/crm').Vehicle[];
  leads: Lead[];
  customers: Customer[];
  payments: PaymentRecord[];
}
