import { useCallback, useEffect, useState } from 'react';
import type {
  Booking,
  Customer,
  Driver,
  Lead,
  OperatorSession,
  PaymentRecord,
  Vehicle,
  WorkspaceProfile,
} from '../types/crm';
import {
  DEFAULT_UID,
  EMPTY_WORKSPACE,
  SEED_BOOKINGS,
  SEED_CUSTOMERS,
  SEED_DRIVERS,
  SEED_LEADS,
  SEED_PAYMENTS,
  SEED_WORKSPACE,
  SEED_VEHICLES,
} from '../data/seedData';
import { generateId, todayISO } from '../utils/formatters';
import { type ExportBundle, planSafeMigration } from '../utils/syncCore';

const STORAGE_KEYS = {
  bookings: 'fleetcrm_v2_bookings',
  drivers: 'fleetcrm_v2_drivers',
  vehicles: 'fleetcrm_v2_vehicles',
  leads: 'fleetcrm_v2_leads',
  customers: 'fleetcrm_v2_customers',
  payments: 'fleetcrm_v2_payments',
  workspace: 'fleetcrm_v2_workspace',
  session: 'fleetcrm_v2_session',
};

const LEGACY_KEYS = [
  'fleetcrm_v1_bookings',
  'fleetcrm_v1_drivers',
  'fleetcrm_v1_vehicles',
  'fleetcrm_v1_leads',
  'fleetcrm_v1_customers',
  'fleetcrm_v1_payments',
  'fleetcrm_v1_workspace',
  'fleetcrm_v1_session',
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues in restricted environments
  }
}

const DEFAULT_SESSION: OperatorSession = {
  uid: DEFAULT_UID,
  email: 'operator@fleetcrm.local',
  displayName: 'Fleet Operator',
  role: 'Tenant Operator',
};

export function useCrmStore() {
  useEffect(() => {
    try {
      for (const k of LEGACY_KEYS) localStorage.removeItem(k);
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const [session, setSession] = useState<OperatorSession | null>(() =>
    readStorage<OperatorSession | null>(STORAGE_KEYS.session, DEFAULT_SESSION),
  );
  const [workspace, setWorkspace] = useState<WorkspaceProfile>(() =>
    readStorage<WorkspaceProfile>(STORAGE_KEYS.workspace, EMPTY_WORKSPACE),
  );
  const [bookings, setBookings] = useState<Booking[]>(() =>
    readStorage<Booking[]>(STORAGE_KEYS.bookings, []),
  );
  const [drivers, setDrivers] = useState<Driver[]>(() =>
    readStorage<Driver[]>(STORAGE_KEYS.drivers, []),
  );
  const [vehicles, setVehicles] = useState<Vehicle[]>(() =>
    readStorage<Vehicle[]>(STORAGE_KEYS.vehicles, []),
  );
  const [leads, setLeads] = useState<Lead[]>(() =>
    readStorage<Lead[]>(STORAGE_KEYS.leads, []),
  );
  const [customers, setCustomers] = useState<Customer[]>(() =>
    readStorage<Customer[]>(STORAGE_KEYS.customers, []),
  );
  const [payments, setPayments] = useState<PaymentRecord[]>(() =>
    readStorage<PaymentRecord[]>(STORAGE_KEYS.payments, []),
  );

  useEffect(() => {
    writeStorage(STORAGE_KEYS.session, session);
  }, [session]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.workspace, workspace);
  }, [workspace]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.bookings, bookings);
  }, [bookings]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.drivers, drivers);
  }, [drivers]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.vehicles, vehicles);
  }, [vehicles]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.leads, leads);
  }, [leads]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.customers, customers);
  }, [customers]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.payments, payments);
  }, [payments]);

  const userId = session?.uid ?? DEFAULT_UID;

  // Bookings CRUD
  const saveBooking = useCallback(
    (draft: Omit<Booking, 'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      const now = new Date().toISOString();
      const nowMs = Date.now();
      const expenseAmount =
        draft.fuelExpense +
        draft.driverBata +
        draft.tollExpense +
        draft.parkingExpense +
        draft.otherExpense;

      if (draft.id) {
        setBookings((prev) =>
          prev.map((b) =>
            b.id === draft.id
              ? {
                  ...b,
                  ...draft,
                  expenseAmount,
                  version: b.version + 1,
                  clientUpdatedAtMs: nowMs,
                  updatedAt: now,
                }
              : b,
          ),
        );
      } else {
        const created: Booking = {
          ...draft,
          id: generateId('bk'),
          userId,
          expenseAmount,
          version: 1,
          clientUpdatedAtMs: nowMs,
          createdAt: now,
          updatedAt: now,
        };
        setBookings((prev) => [created, ...prev]);
      }
    },
    [userId],
  );

  const deleteBooking = useCallback((id: string) => {
    setBookings((prev) => prev.filter((b) => b.id !== id));
  }, []);

  // Drivers CRUD
  const saveDriver = useCallback(
    (draft: Omit<Driver, 'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      const now = new Date().toISOString();
      const nowMs = Date.now();
      if (draft.id) {
        setDrivers((prev) =>
          prev.map((d) =>
            d.id === draft.id
              ? {
                  ...d,
                  ...draft,
                  version: d.version + 1,
                  clientUpdatedAtMs: nowMs,
                  updatedAt: now,
                }
              : d,
          ),
        );
      } else {
        const created: Driver = {
          ...draft,
          id: generateId('drv'),
          userId,
          version: 1,
          clientUpdatedAtMs: nowMs,
          createdAt: now,
          updatedAt: now,
        };
        setDrivers((prev) => [created, ...prev]);
      }
    },
    [userId],
  );

  const deleteDriver = useCallback((id: string) => {
    setDrivers((prev) => prev.filter((d) => d.id !== id));
  }, []);

  // Vehicles CRUD
  const saveVehicle = useCallback(
    (draft: Omit<Vehicle, 'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      const now = new Date().toISOString();
      const nowMs = Date.now();
      if (draft.id) {
        setVehicles((prev) =>
          prev.map((v) =>
            v.id === draft.id
              ? {
                  ...v,
                  ...draft,
                  version: v.version + 1,
                  clientUpdatedAtMs: nowMs,
                  updatedAt: now,
                }
              : v,
          ),
        );
      } else {
        const created: Vehicle = {
          ...draft,
          id: generateId('veh'),
          userId,
          version: 1,
          clientUpdatedAtMs: nowMs,
          createdAt: now,
          updatedAt: now,
        };
        setVehicles((prev) => [created, ...prev]);
      }
    },
    [userId],
  );

  const deleteVehicle = useCallback((id: string) => {
    setVehicles((prev) => prev.filter((v) => v.id !== id));
  }, []);

  // Leads CRUD & Conversion
  const saveLead = useCallback(
    (draft: Omit<Lead, 'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      const now = new Date().toISOString();
      const nowMs = Date.now();
      if (draft.id) {
        setLeads((prev) =>
          prev.map((l) =>
            l.id === draft.id
              ? {
                  ...l,
                  ...draft,
                  version: l.version + 1,
                  clientUpdatedAtMs: nowMs,
                  updatedAt: now,
                }
              : l,
          ),
        );
      } else {
        const created: Lead = {
          ...draft,
          id: generateId('lead'),
          userId,
          version: 1,
          clientUpdatedAtMs: nowMs,
          createdAt: now,
          updatedAt: now,
        };
        setLeads((prev) => [created, ...prev]);
      }
    },
    [userId],
  );

  const deleteLead = useCallback((id: string) => {
    setLeads((prev) => prev.filter((l) => l.id !== id));
  }, []);

  const convertLeadToBooking = useCallback(
    (lead: Lead): Booking => {
      const now = new Date().toISOString();
      const nowMs = Date.now();
      const gstPercent = workspace.defaultGstPercent ?? 5;
      const baseAmount = Math.max(0, lead.quotedAmount);
      const gstAmount = Math.round((baseAmount * gstPercent) / 100);
      const matchingVehicle = vehicles.find(
        (v) => v.category === lead.preferredCategory && v.status === 'Available',
      );
      const matchingDriver = drivers.find(
        (d) => d.vehicleCategory === lead.preferredCategory && d.status === 'Available',
      );

      const newBooking: Booking = {
        id: generateId('bk'),
        userId,
        customerName: lead.clientName,
        companyName: lead.referrerOrganization || '',
        customerAddress: lead.customerAddress,
        customerPhone: lead.clientPhone,
        pickupLocation: lead.pickupLocation || lead.routeSummary,
        dropLocation: lead.dropLocation || 'Destination TBD',
        tripPackage: lead.tripType || 'Outstation Package',
        pickupTime: '08:00 AM',
        vehicleCategory: lead.preferredCategory,
        vehicleModel: matchingVehicle?.modelName ?? '',
        vehicleNumber: matchingVehicle?.registrationNumber ?? 'TBD',
        driverName: matchingDriver?.name ?? 'Unassigned',
        driverPhone: matchingDriver?.phone ?? '',
        tripStatus: 'Active',
        paymentStatus: 'Pending',
        paymentChannel: 'UPI',
        baseAmount,
        tollCharges: 0,
        parkingCharges: 0,
        gstPercent,
        gstAmount,
        totalAmount: baseAmount + gstAmount,
        expenseAmount: 0,
        fuelExpense: 0,
        driverBata: 0,
        tollExpense: 0,
        parkingExpense: 0,
        otherExpense: 0,
        expenseNotes: lead.tripNotes,
        distanceKm: 0,
        tripDate: todayISO(),
        version: 1,
        clientUpdatedAtMs: nowMs,
        createdAt: now,
        updatedAt: now,
      };

      setBookings((prev) => [newBooking, ...prev]);
      setLeads((prev) =>
        prev.map((l) =>
          l.id === lead.id
            ? { ...l, status: 'Converted', version: l.version + 1, clientUpdatedAtMs: nowMs, updatedAt: now }
            : l,
        ),
      );
      return newBooking;
    },
    [drivers, userId, vehicles, workspace.defaultGstPercent],
  );

  // Customers CRUD
  const saveCustomer = useCallback(
    (draft: Omit<Customer, 'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      const now = new Date().toISOString();
      const nowMs = Date.now();
      if (draft.id) {
        setCustomers((prev) =>
          prev.map((c) =>
            c.id === draft.id
              ? {
                  ...c,
                  ...draft,
                  version: c.version + 1,
                  clientUpdatedAtMs: nowMs,
                  updatedAt: now,
                }
              : c,
          ),
        );
      } else {
        const created: Customer = {
          ...draft,
          id: generateId('cust'),
          userId,
          version: 1,
          clientUpdatedAtMs: nowMs,
          createdAt: now,
          updatedAt: now,
        };
        setCustomers((prev) => [created, ...prev]);
      }
    },
    [userId],
  );

  const deleteCustomer = useCallback((id: string) => {
    setCustomers((prev) => prev.filter((c) => c.id !== id));
  }, []);

  // Payments CRUD
  const savePayment = useCallback(
    (draft: Omit<PaymentRecord, 'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      const now = new Date().toISOString();
      const nowMs = Date.now();
      if (draft.id) {
        setPayments((prev) =>
          prev.map((p) =>
            p.id === draft.id
              ? {
                  ...p,
                  ...draft,
                  version: p.version + 1,
                  clientUpdatedAtMs: nowMs,
                  updatedAt: now,
                }
              : p,
          ),
        );
      } else {
        const created: PaymentRecord = {
          ...draft,
          id: generateId('pay'),
          userId,
          version: 1,
          clientUpdatedAtMs: nowMs,
          createdAt: now,
          updatedAt: now,
        };
        setPayments((prev) => [created, ...prev]);
      }
    },
    [userId],
  );

  const deletePayment = useCallback((id: string) => {
    setPayments((prev) => prev.filter((p) => p.id !== id));
  }, []);

  // Workspace Profile
  const saveWorkspace = useCallback((updates: Partial<WorkspaceProfile>) => {
    const now = new Date().toISOString();
    const nowMs = Date.now();
    setWorkspace((prev) => ({
      ...prev,
      ...updates,
      version: prev.version + 1,
      clientUpdatedAtMs: nowMs,
      updatedAt: now,
    }));
  }, []);

  // Export / Safe Deduplicated Import
  const exportWorkspaceJson = useCallback((): string => {
    const bundle: ExportBundle = {
      exportedAt: new Date().toISOString(),
      schemaVersion: 1,
      workspaceProfile: workspace,
      bookings,
      drivers,
      vehicles,
      leads,
      customers,
      payments,
    };
    return JSON.stringify(bundle, null, 2);
  }, [bookings, customers, drivers, leads, payments, vehicles, workspace]);

  const importWorkspaceJson = useCallback(
    (rawJson: string): { added: number; skipped: number } => {
      const parsed = JSON.parse(rawJson) as Partial<ExportBundle>;
      let added = 0;
      let skipped = 0;

      if (Array.isArray(parsed.bookings)) {
        const res = planSafeMigration('bookings', parsed.bookings as unknown as Record<string, unknown>[], bookings as unknown as Record<string, unknown>[]);
        added += res.toCreate.length;
        skipped += res.skippedDuplicates.length;
        if (res.toCreate.length) setBookings((prev) => [...(res.toCreate as unknown as Booking[]), ...prev]);
      }
      if (Array.isArray(parsed.drivers)) {
        const res = planSafeMigration('drivers', parsed.drivers as unknown as Record<string, unknown>[], drivers as unknown as Record<string, unknown>[]);
        added += res.toCreate.length;
        skipped += res.skippedDuplicates.length;
        if (res.toCreate.length) setDrivers((prev) => [...(res.toCreate as unknown as Driver[]), ...prev]);
      }
      if (Array.isArray(parsed.vehicles)) {
        const res = planSafeMigration('vehicles', parsed.vehicles as unknown as Record<string, unknown>[], vehicles as unknown as Record<string, unknown>[]);
        added += res.toCreate.length;
        skipped += res.skippedDuplicates.length;
        if (res.toCreate.length) setVehicles((prev) => [...(res.toCreate as unknown as Vehicle[]), ...prev]);
      }
      if (Array.isArray(parsed.leads)) {
        const res = planSafeMigration('leads', parsed.leads as unknown as Record<string, unknown>[], leads as unknown as Record<string, unknown>[]);
        added += res.toCreate.length;
        skipped += res.skippedDuplicates.length;
        if (res.toCreate.length) setLeads((prev) => [...(res.toCreate as unknown as Lead[]), ...prev]);
      }
      if (Array.isArray(parsed.customers)) {
        const res = planSafeMigration('customers', parsed.customers as unknown as Record<string, unknown>[], customers as unknown as Record<string, unknown>[]);
        added += res.toCreate.length;
        skipped += res.skippedDuplicates.length;
        if (res.toCreate.length) setCustomers((prev) => [...(res.toCreate as unknown as Customer[]), ...prev]);
      }
      if (Array.isArray(parsed.payments)) {
        const res = planSafeMigration('payments', parsed.payments as unknown as Record<string, unknown>[], payments as unknown as Record<string, unknown>[]);
        added += res.toCreate.length;
        skipped += res.skippedDuplicates.length;
        if (res.toCreate.length) setPayments((prev) => [...(res.toCreate as unknown as PaymentRecord[]), ...prev]);
      }
      if (parsed.workspaceProfile && typeof parsed.workspaceProfile === 'object') {
        saveWorkspace(parsed.workspaceProfile);
      }

      return { added, skipped };
    },
    [bookings, customers, drivers, leads, payments, saveWorkspace, vehicles],
  );

  const resetToSampleData = useCallback(() => {
    setWorkspace(SEED_WORKSPACE);
    setBookings(SEED_BOOKINGS);
    setDrivers(SEED_DRIVERS);
    setVehicles(SEED_VEHICLES);
    setLeads(SEED_LEADS);
    setCustomers(SEED_CUSTOMERS);
    setPayments(SEED_PAYMENTS);
  }, []);

  const clearAllRecords = useCallback(() => {
    setBookings([]);
    setDrivers([]);
    setVehicles([]);
    setLeads([]);
    setCustomers([]);
    setPayments([]);
  }, []);

  const signInOperator = useCallback((email: string, displayName: string, role: OperatorSession['role']) => {
    setSession({
      uid: role === 'Master Admin' ? 'master_admin_ops' : DEFAULT_UID,
      email: email.trim() || 'ops@kaveritravels.example.in',
      displayName: displayName.trim() || 'Fleet Operator',
      role,
    });
  }, []);

  const signOutOperator = useCallback(() => {
    setSession(null);
  }, []);

  return {
    session,
    workspace,
    bookings,
    drivers,
    vehicles,
    leads,
    customers,
    payments,
    saveBooking,
    deleteBooking,
    saveDriver,
    deleteDriver,
    saveVehicle,
    deleteVehicle,
    saveLead,
    deleteLead,
    convertLeadToBooking,
    saveCustomer,
    deleteCustomer,
    savePayment,
    deletePayment,
    saveWorkspace,
    exportWorkspaceJson,
    importWorkspaceJson,
    resetToSampleData,
    clearAllRecords,
    signInOperator,
    signOutOperator,
  };
}
