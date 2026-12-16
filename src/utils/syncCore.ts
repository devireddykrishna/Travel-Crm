import type {
  Booking,
  Customer,
  Driver,
  Lead,
  PaymentRecord,
  Vehicle,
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

export function timestampToIso(value: unknown, fallbackIso = new Date().toISOString()): string {
  if (typeof value === 'string' && value.trim()) return value;
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return fallbackIso;
    }
  }
  return fallbackIso;
}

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

export function toFirestoreDriver(
  input: Partial<Driver>,
  userId: string,
  version = 1,
  clientUpdatedAtMs = Date.now(),
): Record<string, unknown> {
  return {
    userId,
    name: truncateStr(input.name, 100),
    phone: truncateStr(input.phone, 30),
    address: truncateStr(input.address, 250),
    licenseNumber: truncateStr(input.licenseNumber, 40),
    aadharNumber: truncateStr(input.aadharNumber, 40),
    documentsUploaded: truncateStr(input.documentsUploaded, 500),
    assignedVehicle: truncateStr(input.assignedVehicle, 120),
    vehicleCategory: normalizeVehicleCategory(input.vehicleCategory),
    status:
      input.status === 'On Trip' || input.status === 'Off Duty'
        ? input.status
        : 'Available',
    tripsCompleted: clampInt(input.tripsCompleted, 0, 1000000),
    earningsTotal: clampInt(input.earningsTotal, 0, 100000000),
    version: clampInt(version, 0, 10000000),
    clientUpdatedAtMs: clampInt(clientUpdatedAtMs, 0, 9999999999999),
  };
}

export function toFirestoreVehicle(
  input: Partial<Vehicle>,
  userId: string,
  version = 1,
  clientUpdatedAtMs = Date.now(),
): Record<string, unknown> {
  return {
    userId,
    registrationNumber: truncateStr(input.registrationNumber, 30),
    modelName: truncateStr(input.modelName, 100),
    manufacturingYear: truncateStr(input.manufacturingYear, 20),
    category: normalizeVehicleCategory(input.category),
    status:
      input.status === 'On Trip' || input.status === 'Maintenance'
        ? input.status
        : 'Available',
    maintenanceCost: clampInt(input.maintenanceCost, 0, 100000000),
    serviceDate: truncateStr(input.serviceDate, 40),
    nextServiceDate: truncateStr(input.nextServiceDate, 40),
    serviceKilometers: clampInt(input.serviceKilometers, 0, 10000000),
    presentRunningKilometers: clampInt(input.presentRunningKilometers, 0, 10000000),
    nextServiceKilometers: clampInt(input.nextServiceKilometers, 0, 10000000),
    partsChanged: truncateStr(input.partsChanged, 500),
    insuranceDetails: truncateStr(input.insuranceDetails, 200),
    insuranceExpiryDate: truncateStr(input.insuranceExpiryDate, 40),
    fitnessDetails: truncateStr(input.fitnessDetails, 200),
    fitnessExpiryDate: truncateStr(input.fitnessExpiryDate, 40),
    pollutionDetails: truncateStr(input.pollutionDetails, 200),
    pollutionExpiryDate: truncateStr(input.pollutionExpiryDate, 40),
    serviceNotes: truncateStr(input.serviceNotes, 500),
    version: clampInt(version, 0, 10000000),
    clientUpdatedAtMs: clampInt(clientUpdatedAtMs, 0, 9999999999999),
  };
}

export function toFirestoreLead(
  input: Partial<Lead>,
  userId: string,
  version = 1,
  clientUpdatedAtMs = Date.now(),
): Record<string, unknown> {
  const safeStatus = truncateStr(input.status, 60) || 'New';
  return {
    userId,
    clientName: truncateStr(input.clientName, 100),
    clientPhone: truncateStr(input.clientPhone, 30),
    customerAddress: truncateStr(input.customerAddress, 250),
    clientEmail: truncateStr(input.clientEmail, 120),
    pickupLocation: truncateStr(input.pickupLocation, 150),
    dropLocation: truncateStr(input.dropLocation, 150),
    routeSummary: truncateStr(input.routeSummary, 200),
    travelDateTime: truncateStr(input.travelDateTime, 60),
    tripType: truncateStr(input.tripType, 60),
    preferredCategory: normalizeVehicleCategory(input.preferredCategory),
    quotedAmount: clampInt(input.quotedAmount, 0, 100000000),
    status: safeStatus,
    priority: truncateStr(input.priority || 'Medium', 30),
    passengersCount: clampInt(input.passengersCount ?? 1, 0, 500),
    tripNotes: truncateStr(input.tripNotes, 600),
    source: truncateStr(input.source || 'Phone', 80),
    referrerName: truncateStr(input.referrerName, 100),
    referrerPhone: truncateStr(input.referrerPhone, 30),
    referrerOrganization: truncateStr(input.referrerOrganization, 120),
    referralCommission: truncateStr(input.referralCommission, 60),
    commissionStatus: truncateStr(input.commissionStatus, 60),
    referenceNotes: truncateStr(input.referenceNotes, 600),
    version: clampInt(version, 0, 10000000),
    clientUpdatedAtMs: clampInt(clientUpdatedAtMs, 0, 9999999999999),
  };
}

export function toFirestoreCustomer(
  input: Partial<Customer>,
  userId: string,
  version = 1,
  clientUpdatedAtMs = Date.now(),
): Record<string, unknown> {
  return {
    userId,
    name: truncateStr(input.name, 100),
    address: truncateStr(input.address, 250),
    phone: truncateStr(input.phone, 30),
    email: truncateStr(input.email, 100),
    companyName: truncateStr(input.companyName, 100),
    gstin: truncateStr(input.gstin, 30),
    totalBookings: clampInt(input.totalBookings, 0, 1000000),
    totalBilled: clampInt(input.totalBilled, 0, 200000000),
    pendingBalance: clampInt(input.pendingBalance, 0, 200000000),
    version: clampInt(version, 0, 10000000),
    clientUpdatedAtMs: clampInt(clientUpdatedAtMs, 0, 9999999999999),
  };
}

export function toFirestorePayment(
  input: Partial<PaymentRecord>,
  userId: string,
  version = 1,
  clientUpdatedAtMs = Date.now(),
): Record<string, unknown> {
  return {
    userId,
    paymentCategory: truncateStr(input.paymentCategory || 'Other', 60),
    paymentNotes: truncateStr(input.paymentNotes, 500),
    amount: clampInt(input.amount, 0, 200000000),
    paidTo: truncateStr(input.paidTo, 120),
    recipientPhone: truncateStr(input.recipientPhone, 30),
    paymentChannel: truncateStr(input.paymentChannel || 'UPI', 50),
    paymentStatus: input.paymentStatus === 'Paid' ? 'Paid' : 'Pending',
    paymentDate: truncateStr(input.paymentDate, 40),
    referenceNumber: truncateStr(input.referenceNumber, 100),
    bookingId: truncateStr(input.bookingId, 120),
    version: clampInt(version, 0, 10000000),
    clientUpdatedAtMs: clampInt(clientUpdatedAtMs, 0, 9999999999999),
  };
}

export function toFirestoreWorkspaceProfile(
  input: Partial<WorkspaceProfile>,
  userId: string,
  version = 1,
  clientUpdatedAtMs = Date.now(),
): Record<string, unknown> {
  return {
    userId,
    agencyName: truncateStr(input.agencyName || 'FleetCRM Workspace', 150),
    agencyGstin: truncateStr(input.agencyGstin, 30),
    defaultGstPercent: clampInt(input.defaultGstPercent ?? 5, 0, 28),
    companyName: truncateStr(input.companyName, 150),
    businessType: truncateStr(input.businessType, 80),
    fleetSize: truncateStr(input.fleetSize, 20),
    website: truncateStr(input.website, 200),
    ownerName: truncateStr(input.ownerName, 120),
    ownerDesignation: truncateStr(input.ownerDesignation, 80),
    ownerPhone: truncateStr(input.ownerPhone, 30),
    companyAddress: truncateStr(input.companyAddress, 300),
    city: truncateStr(input.city, 80),
    state: truncateStr(input.state, 80),
    pincode: truncateStr(input.pincode, 20),
    mobileNumber: truncateStr(input.mobileNumber, 30),
    alternatePhone: truncateStr(input.alternatePhone, 30),
    businessEmail: truncateStr(input.businessEmail, 150),
    whatsappNumber: truncateStr(input.whatsappNumber, 30),
    panNumber: truncateStr(input.panNumber, 20),
    invoicePrefix: truncateStr(input.invoicePrefix || 'INV', 20),
    subPlanId: truncateStr(input.subPlanId || 'STANDARD', 60),
    subPlanName: truncateStr(input.subPlanName || 'Standard Plan', 120),
    subPriceInr: clampInt(input.subPriceInr, 0, 1000000),
    subIsTrial: Boolean(input.subIsTrial ?? true),
    subCouponCode: truncateStr(input.subCouponCode, 40),
    subActivatedAtMillis: clampInt(input.subActivatedAtMillis, 0, 9999999999999),
    subExpiresAtMillis: clampInt(input.subExpiresAtMillis, 0, 9999999999999),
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
  vehicles: Vehicle[];
  leads: Lead[];
  customers: Customer[];
  payments: PaymentRecord[];
}
