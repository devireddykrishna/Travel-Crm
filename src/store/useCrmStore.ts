import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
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
  SEED_VEHICLES,
  SEED_WORKSPACE,
} from '../data/seedData';
import { generateId, todayISO } from '../utils/formatters';
import {
  type ExportBundle,
  planSafeMigration,
  timestampToIso,
  toFirestoreBooking,
  toFirestoreCustomer,
  toFirestoreDriver,
  toFirestoreLead,
  toFirestorePayment,
  toFirestoreVehicle,
  toFirestoreWorkspaceProfile,
} from '../utils/syncCore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  signInWithGoogle,
  signOutFirebase,
} from '../lib/firebase';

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

function omitImmutableKeys(payload: Record<string, unknown>): Record<string, unknown> {
  const next = { ...payload };
  delete next.userId;
  delete next.createdAt;
  return next;
}

export function useCrmStore() {
  useEffect(() => {
    try {
      for (const k of LEGACY_KEYS) localStorage.removeItem(k);
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const hasRemoteWorkspaceRef = useRef(false);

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

  const reportFatalFirestoreError = useCallback(
    (error: unknown, operationType: OperationType, path: string | null) => {
      try {
        handleFirestoreError(error, operationType, path);
      } catch (wrapped) {
        setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
    [],
  );

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setSession({
          uid: user.uid,
          email: user.email || 'operator@fleetcrm.local',
          displayName: user.displayName || 'Fleet Operator',
          role: 'Tenant Operator',
        });
      }
    });
    return unsubscribe;
  }, []);

  // Live Firestore subscriptions when authenticated with Firebase
  const firebaseUid = firebaseUser?.uid ?? null;
  useEffect(() => {
    if (!authReady || !firebaseUid) {
      hasRemoteWorkspaceRef.current = false;
      return;
    }

    const unsubscribers: Array<() => void> = [];

    const workspacePath = `users/${firebaseUid}/workspace/profile`;
    unsubscribers.push(
      onSnapshot(
        doc(db, 'users', firebaseUid, 'workspace', 'profile'),
        (snap) => {
          hasRemoteWorkspaceRef.current = snap.exists();
          if (snap.exists()) {
            const data = snap.data();
            setWorkspace({
              ...EMPTY_WORKSPACE,
              ...data,
              userId: String(data.userId ?? firebaseUid),
              createdAt: timestampToIso(data.createdAt, EMPTY_WORKSPACE.createdAt),
              updatedAt: timestampToIso(data.updatedAt, EMPTY_WORKSPACE.updatedAt),
            } as WorkspaceProfile);
          } else {
            setWorkspace({ ...EMPTY_WORKSPACE, userId: firebaseUid });
          }
        },
        (error) => reportFatalFirestoreError(error, OperationType.GET, workspacePath),
      ),
    );

    const subscribeCol = <T extends { id: string; updatedAt: string; createdAt: string }>(
      colName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
    ) => {
      const colPath = `users/${firebaseUid}/${colName}`;
      const q = query(collection(db, 'users', firebaseUid, colName), limit(250));
      unsubscribers.push(
        onSnapshot(
          q,
          (snapshot) => {
            const items = snapshot.docs.map((d) => {
              const data = d.data();
              return {
                ...data,
                id: d.id,
                createdAt: timestampToIso(data.createdAt),
                updatedAt: timestampToIso(data.updatedAt),
              } as T;
            });
            items.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
            setter(items);
          },
          (error) => reportFatalFirestoreError(error, OperationType.LIST, colPath),
        ),
      );
    };

    subscribeCol<Booking>('bookings', setBookings);
    subscribeCol<Driver>('drivers', setDrivers);
    subscribeCol<Vehicle>('vehicles', setVehicles);
    subscribeCol<Lead>('leads', setLeads);
    subscribeCol<Customer>('customers', setCustomers);
    subscribeCol<PaymentRecord>('payments', setPayments);

    return () => {
      for (const unsub of unsubscribers) unsub();
    };
  }, [authReady, firebaseUid, reportFatalFirestoreError]);

  // Persist to localStorage only in local (non-Firebase) mode
  useEffect(() => {
    if (firebaseUid) return;
    writeStorage(STORAGE_KEYS.session, session);
  }, [firebaseUid, session]);
  useEffect(() => {
    if (firebaseUid) return;
    writeStorage(STORAGE_KEYS.workspace, workspace);
  }, [firebaseUid, workspace]);
  useEffect(() => {
    if (firebaseUid) return;
    writeStorage(STORAGE_KEYS.bookings, bookings);
  }, [firebaseUid, bookings]);
  useEffect(() => {
    if (firebaseUid) return;
    writeStorage(STORAGE_KEYS.drivers, drivers);
  }, [firebaseUid, drivers]);
  useEffect(() => {
    if (firebaseUid) return;
    writeStorage(STORAGE_KEYS.vehicles, vehicles);
  }, [firebaseUid, vehicles]);
  useEffect(() => {
    if (firebaseUid) return;
    writeStorage(STORAGE_KEYS.leads, leads);
  }, [firebaseUid, leads]);
  useEffect(() => {
    if (firebaseUid) return;
    writeStorage(STORAGE_KEYS.customers, customers);
  }, [firebaseUid, customers]);
  useEffect(() => {
    if (firebaseUid) return;
    writeStorage(STORAGE_KEYS.payments, payments);
  }, [firebaseUid, payments]);

  if (fatalError) {
    throw fatalError;
  }

  const userId = firebaseUid ?? session?.uid ?? DEFAULT_UID;

  const persistCollectionDoc = useCallback(
    async (
      colName: string,
      docId: string,
      payload: Record<string, unknown>,
      isExisting: boolean,
    ) => {
      if (!firebaseUid) return;
      const docPath = `users/${firebaseUid}/${colName}/${docId}`;
      const ref = doc(db, 'users', firebaseUid, colName, docId);
      try {
        if (isExisting) {
          await updateDoc(ref, {
            ...omitImmutableKeys(payload),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        reportFatalFirestoreError(
          error,
          isExisting ? OperationType.UPDATE : OperationType.CREATE,
          docPath,
        );
      }
    },
    [firebaseUid, reportFatalFirestoreError],
  );

  const deleteCollectionDoc = useCallback(
    async (colName: string, docId: string) => {
      if (!firebaseUid) return;
      const docPath = `users/${firebaseUid}/${colName}/${docId}`;
      try {
        await deleteDoc(doc(db, 'users', firebaseUid, colName, docId));
      } catch (error) {
        reportFatalFirestoreError(error, OperationType.DELETE, docPath);
      }
    },
    [firebaseUid, reportFatalFirestoreError],
  );

  // Bookings CRUD
  const saveBooking = useCallback(
    (
      draft: Omit<
        Booking,
        'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
      > & { id?: string },
    ) => {
      const now = new Date().toISOString();
      const nowMs = Date.now();
      const expenseAmount =
        draft.fuelExpense +
        draft.driverBata +
        draft.tollExpense +
        draft.parkingExpense +
        draft.otherExpense;

      const existing = draft.id ? bookings.find((b) => b.id === draft.id) : undefined;
      const docId = draft.id || generateId('bk');
      const nextVersion = existing ? existing.version + 1 : 1;

      if (firebaseUid) {
        const payload = toFirestoreBooking(
          { ...draft, expenseAmount },
          firebaseUid,
          nextVersion,
          nowMs,
        );
        void persistCollectionDoc('bookings', docId, payload, Boolean(existing));
        return;
      }

      if (existing) {
        setBookings((prev) =>
          prev.map((b) =>
            b.id === docId
              ? {
                  ...b,
                  ...draft,
                  expenseAmount,
                  version: nextVersion,
                  clientUpdatedAtMs: nowMs,
                  updatedAt: now,
                }
              : b,
          ),
        );
      } else {
        const created: Booking = {
          ...draft,
          id: docId,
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
    [bookings, firebaseUid, persistCollectionDoc, userId],
  );

  const deleteBooking = useCallback(
    (id: string) => {
      if (firebaseUid) {
        void deleteCollectionDoc('bookings', id);
        return;
      }
      setBookings((prev) => prev.filter((b) => b.id !== id));
    },
    [deleteCollectionDoc, firebaseUid],
  );

  // Drivers CRUD
  const saveDriver = useCallback(
    (
      draft: Omit<
        Driver,
        'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
      > & { id?: string },
    ) => {
      const now = new Date().toISOString();
      const nowMs = Date.now();
      const existing = draft.id ? drivers.find((d) => d.id === draft.id) : undefined;
      const docId = draft.id || generateId('drv');
      const nextVersion = existing ? existing.version + 1 : 1;

      if (firebaseUid) {
        const payload = toFirestoreDriver(draft, firebaseUid, nextVersion, nowMs);
        void persistCollectionDoc('drivers', docId, payload, Boolean(existing));
        return;
      }

      if (existing) {
        setDrivers((prev) =>
          prev.map((d) =>
            d.id === docId
              ? {
                  ...d,
                  ...draft,
                  version: nextVersion,
                  clientUpdatedAtMs: nowMs,
                  updatedAt: now,
                }
              : d,
          ),
        );
      } else {
        const created: Driver = {
          ...draft,
          id: docId,
          userId,
          version: 1,
          clientUpdatedAtMs: nowMs,
          createdAt: now,
          updatedAt: now,
        };
        setDrivers((prev) => [created, ...prev]);
      }
    },
    [drivers, firebaseUid, persistCollectionDoc, userId],
  );

  const deleteDriver = useCallback(
    (id: string) => {
      if (firebaseUid) {
        void deleteCollectionDoc('drivers', id);
        return;
      }
      setDrivers((prev) => prev.filter((d) => d.id !== id));
    },
    [deleteCollectionDoc, firebaseUid],
  );

  // Vehicles CRUD
  const saveVehicle = useCallback(
    (
      draft: Omit<
        Vehicle,
        'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
      > & { id?: string },
    ) => {
      const now = new Date().toISOString();
      const nowMs = Date.now();
      const existing = draft.id ? vehicles.find((v) => v.id === draft.id) : undefined;
      const docId = draft.id || generateId('veh');
      const nextVersion = existing ? existing.version + 1 : 1;

      if (firebaseUid) {
        const payload = toFirestoreVehicle(draft, firebaseUid, nextVersion, nowMs);
        void persistCollectionDoc('vehicles', docId, payload, Boolean(existing));
        return;
      }

      if (existing) {
        setVehicles((prev) =>
          prev.map((v) =>
            v.id === docId
              ? {
                  ...v,
                  ...draft,
                  version: nextVersion,
                  clientUpdatedAtMs: nowMs,
                  updatedAt: now,
                }
              : v,
          ),
        );
      } else {
        const created: Vehicle = {
          ...draft,
          id: docId,
          userId,
          version: 1,
          clientUpdatedAtMs: nowMs,
          createdAt: now,
          updatedAt: now,
        };
        setVehicles((prev) => [created, ...prev]);
      }
    },
    [firebaseUid, persistCollectionDoc, userId, vehicles],
  );

  const deleteVehicle = useCallback(
    (id: string) => {
      if (firebaseUid) {
        void deleteCollectionDoc('vehicles', id);
        return;
      }
      setVehicles((prev) => prev.filter((v) => v.id !== id));
    },
    [deleteCollectionDoc, firebaseUid],
  );

  // Leads CRUD & Conversion
  const saveLead = useCallback(
    (
      draft: Omit<
        Lead,
        'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
      > & { id?: string },
    ) => {
      const now = new Date().toISOString();
      const nowMs = Date.now();
      const existing = draft.id ? leads.find((l) => l.id === draft.id) : undefined;
      const docId = draft.id || generateId('lead');
      const nextVersion = existing ? existing.version + 1 : 1;

      if (firebaseUid) {
        const payload = toFirestoreLead(draft, firebaseUid, nextVersion, nowMs);
        void persistCollectionDoc('leads', docId, payload, Boolean(existing));
        return;
      }

      if (existing) {
        setLeads((prev) =>
          prev.map((l) =>
            l.id === docId
              ? {
                  ...l,
                  ...draft,
                  version: nextVersion,
                  clientUpdatedAtMs: nowMs,
                  updatedAt: now,
                }
              : l,
          ),
        );
      } else {
        const created: Lead = {
          ...draft,
          id: docId,
          userId,
          version: 1,
          clientUpdatedAtMs: nowMs,
          createdAt: now,
          updatedAt: now,
        };
        setLeads((prev) => [created, ...prev]);
      }
    },
    [firebaseUid, leads, persistCollectionDoc, userId],
  );

  const deleteLead = useCallback(
    (id: string) => {
      if (firebaseUid) {
        void deleteCollectionDoc('leads', id);
        return;
      }
      setLeads((prev) => prev.filter((l) => l.id !== id));
    },
    [deleteCollectionDoc, firebaseUid],
  );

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

      if (firebaseUid) {
        const batch = writeBatch(db);
        const bkRef = doc(db, 'users', firebaseUid, 'bookings', newBooking.id);
        const leadRef = doc(db, 'users', firebaseUid, 'leads', lead.id);
        batch.set(bkRef, {
          ...toFirestoreBooking(newBooking, firebaseUid, 1, nowMs),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.update(leadRef, {
          status: 'Converted',
          version: lead.version + 1,
          clientUpdatedAtMs: nowMs,
          updatedAt: serverTimestamp(),
        });
        void batch.commit().catch((error) => {
          reportFatalFirestoreError(
            error,
            OperationType.WRITE,
            `users/${firebaseUid}/bookings/${newBooking.id}`,
          );
        });
        return newBooking;
      }

      setBookings((prev) => [newBooking, ...prev]);
      setLeads((prev) =>
        prev.map((l) =>
          l.id === lead.id
            ? {
                ...l,
                status: 'Converted',
                version: l.version + 1,
                clientUpdatedAtMs: nowMs,
                updatedAt: now,
              }
            : l,
        ),
      );
      return newBooking;
    },
    [drivers, firebaseUid, reportFatalFirestoreError, userId, vehicles, workspace.defaultGstPercent],
  );

  // Customers CRUD
  const saveCustomer = useCallback(
    (
      draft: Omit<
        Customer,
        'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
      > & { id?: string },
    ) => {
      const now = new Date().toISOString();
      const nowMs = Date.now();
      const existing = draft.id ? customers.find((c) => c.id === draft.id) : undefined;
      const docId = draft.id || generateId('cust');
      const nextVersion = existing ? existing.version + 1 : 1;

      if (firebaseUid) {
        const payload = toFirestoreCustomer(draft, firebaseUid, nextVersion, nowMs);
        void persistCollectionDoc('customers', docId, payload, Boolean(existing));
        return;
      }

      if (existing) {
        setCustomers((prev) =>
          prev.map((c) =>
            c.id === docId
              ? {
                  ...c,
                  ...draft,
                  version: nextVersion,
                  clientUpdatedAtMs: nowMs,
                  updatedAt: now,
                }
              : c,
          ),
        );
      } else {
        const created: Customer = {
          ...draft,
          id: docId,
          userId,
          version: 1,
          clientUpdatedAtMs: nowMs,
          createdAt: now,
          updatedAt: now,
        };
        setCustomers((prev) => [created, ...prev]);
      }
    },
    [customers, firebaseUid, persistCollectionDoc, userId],
  );

  const deleteCustomer = useCallback(
    (id: string) => {
      if (firebaseUid) {
        void deleteCollectionDoc('customers', id);
        return;
      }
      setCustomers((prev) => prev.filter((c) => c.id !== id));
    },
    [deleteCollectionDoc, firebaseUid],
  );

  // Payments CRUD
  const savePayment = useCallback(
    (
      draft: Omit<
        PaymentRecord,
        'id' | 'userId' | 'version' | 'clientUpdatedAtMs' | 'createdAt' | 'updatedAt'
      > & { id?: string },
    ) => {
      const now = new Date().toISOString();
      const nowMs = Date.now();
      const existing = draft.id ? payments.find((p) => p.id === draft.id) : undefined;
      const docId = draft.id || generateId('pay');
      const nextVersion = existing ? existing.version + 1 : 1;

      if (firebaseUid) {
        const payload = toFirestorePayment(draft, firebaseUid, nextVersion, nowMs);
        void persistCollectionDoc('payments', docId, payload, Boolean(existing));
        return;
      }

      if (existing) {
        setPayments((prev) =>
          prev.map((p) =>
            p.id === docId
              ? {
                  ...p,
                  ...draft,
                  version: nextVersion,
                  clientUpdatedAtMs: nowMs,
                  updatedAt: now,
                }
              : p,
          ),
        );
      } else {
        const created: PaymentRecord = {
          ...draft,
          id: docId,
          userId,
          version: 1,
          clientUpdatedAtMs: nowMs,
          createdAt: now,
          updatedAt: now,
        };
        setPayments((prev) => [created, ...prev]);
      }
    },
    [firebaseUid, payments, persistCollectionDoc, userId],
  );

  const deletePayment = useCallback(
    (id: string) => {
      if (firebaseUid) {
        void deleteCollectionDoc('payments', id);
        return;
      }
      setPayments((prev) => prev.filter((p) => p.id !== id));
    },
    [deleteCollectionDoc, firebaseUid],
  );

  // Workspace Profile
  const saveWorkspace = useCallback(
    (updates: Partial<WorkspaceProfile>) => {
      const now = new Date().toISOString();
      const nowMs = Date.now();
      const merged: WorkspaceProfile = {
        ...workspace,
        ...updates,
        userId,
        version: workspace.version + 1,
        clientUpdatedAtMs: nowMs,
        updatedAt: now,
      };

      if (firebaseUid) {
        const payload = toFirestoreWorkspaceProfile(
          merged,
          firebaseUid,
          merged.version,
          nowMs,
        );
        void persistCollectionDoc(
          'workspace',
          'profile',
          payload,
          hasRemoteWorkspaceRef.current,
        );
        return;
      }

      setWorkspace(merged);
    },
    [firebaseUid, persistCollectionDoc, userId, workspace],
  );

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
      const nowMs = Date.now();

      const bkRes = Array.isArray(parsed.bookings)
        ? planSafeMigration(
            'bookings',
            parsed.bookings as unknown as Record<string, unknown>[],
            bookings as unknown as Record<string, unknown>[],
          )
        : { toCreate: [], skippedDuplicates: [] };
      const drvRes = Array.isArray(parsed.drivers)
        ? planSafeMigration(
            'drivers',
            parsed.drivers as unknown as Record<string, unknown>[],
            drivers as unknown as Record<string, unknown>[],
          )
        : { toCreate: [], skippedDuplicates: [] };
      const vehRes = Array.isArray(parsed.vehicles)
        ? planSafeMigration(
            'vehicles',
            parsed.vehicles as unknown as Record<string, unknown>[],
            vehicles as unknown as Record<string, unknown>[],
          )
        : { toCreate: [], skippedDuplicates: [] };
      const leadRes = Array.isArray(parsed.leads)
        ? planSafeMigration(
            'leads',
            parsed.leads as unknown as Record<string, unknown>[],
            leads as unknown as Record<string, unknown>[],
          )
        : { toCreate: [], skippedDuplicates: [] };
      const custRes = Array.isArray(parsed.customers)
        ? planSafeMigration(
            'customers',
            parsed.customers as unknown as Record<string, unknown>[],
            customers as unknown as Record<string, unknown>[],
          )
        : { toCreate: [], skippedDuplicates: [] };
      const payRes = Array.isArray(parsed.payments)
        ? planSafeMigration(
            'payments',
            parsed.payments as unknown as Record<string, unknown>[],
            payments as unknown as Record<string, unknown>[],
          )
        : { toCreate: [], skippedDuplicates: [] };

      added =
        bkRes.toCreate.length +
        drvRes.toCreate.length +
        vehRes.toCreate.length +
        leadRes.toCreate.length +
        custRes.toCreate.length +
        payRes.toCreate.length;
      skipped =
        bkRes.skippedDuplicates.length +
        drvRes.skippedDuplicates.length +
        vehRes.skippedDuplicates.length +
        leadRes.skippedDuplicates.length +
        custRes.skippedDuplicates.length +
        payRes.skippedDuplicates.length;

      if (firebaseUid) {
        const batch = writeBatch(db);
        for (const item of bkRes.toCreate as unknown as Booking[]) {
          const id = item.id || generateId('bk');
          batch.set(doc(db, 'users', firebaseUid, 'bookings', id), {
            ...toFirestoreBooking(item, firebaseUid, item.version || 1, nowMs),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const item of drvRes.toCreate as unknown as Driver[]) {
          const id = item.id || generateId('drv');
          batch.set(doc(db, 'users', firebaseUid, 'drivers', id), {
            ...toFirestoreDriver(item, firebaseUid, item.version || 1, nowMs),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const item of vehRes.toCreate as unknown as Vehicle[]) {
          const id = item.id || generateId('veh');
          batch.set(doc(db, 'users', firebaseUid, 'vehicles', id), {
            ...toFirestoreVehicle(item, firebaseUid, item.version || 1, nowMs),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const item of leadRes.toCreate as unknown as Lead[]) {
          const id = item.id || generateId('lead');
          batch.set(doc(db, 'users', firebaseUid, 'leads', id), {
            ...toFirestoreLead(item, firebaseUid, item.version || 1, nowMs),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const item of custRes.toCreate as unknown as Customer[]) {
          const id = item.id || generateId('cust');
          batch.set(doc(db, 'users', firebaseUid, 'customers', id), {
            ...toFirestoreCustomer(item, firebaseUid, item.version || 1, nowMs),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const item of payRes.toCreate as unknown as PaymentRecord[]) {
          const id = item.id || generateId('pay');
          batch.set(doc(db, 'users', firebaseUid, 'payments', id), {
            ...toFirestorePayment(item, firebaseUid, item.version || 1, nowMs),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        if (added > 0) {
          void batch.commit().catch((error) => {
            reportFatalFirestoreError(
              error,
              OperationType.WRITE,
              `users/${firebaseUid}`,
            );
          });
        }
        if (parsed.workspaceProfile && typeof parsed.workspaceProfile === 'object') {
          saveWorkspace(parsed.workspaceProfile);
        }
        return { added, skipped };
      }

      if (bkRes.toCreate.length) {
        setBookings((prev) => [...(bkRes.toCreate as unknown as Booking[]), ...prev]);
      }
      if (drvRes.toCreate.length) {
        setDrivers((prev) => [...(drvRes.toCreate as unknown as Driver[]), ...prev]);
      }
      if (vehRes.toCreate.length) {
        setVehicles((prev) => [...(vehRes.toCreate as unknown as Vehicle[]), ...prev]);
      }
      if (leadRes.toCreate.length) {
        setLeads((prev) => [...(leadRes.toCreate as unknown as Lead[]), ...prev]);
      }
      if (custRes.toCreate.length) {
        setCustomers((prev) => [...(custRes.toCreate as unknown as Customer[]), ...prev]);
      }
      if (payRes.toCreate.length) {
        setPayments((prev) => [...(payRes.toCreate as unknown as PaymentRecord[]), ...prev]);
      }
      if (parsed.workspaceProfile && typeof parsed.workspaceProfile === 'object') {
        saveWorkspace(parsed.workspaceProfile);
      }

      return { added, skipped };
    },
    [
      bookings,
      customers,
      drivers,
      firebaseUid,
      leads,
      payments,
      reportFatalFirestoreError,
      saveWorkspace,
      vehicles,
    ],
  );

  const resetToSampleData = useCallback(() => {
    if (firebaseUid) {
      const nowMs = Date.now();
      const batch = writeBatch(db);
      const wsPayload = toFirestoreWorkspaceProfile(
        SEED_WORKSPACE,
        firebaseUid,
        SEED_WORKSPACE.version,
        nowMs,
      );
      const wsRef = doc(db, 'users', firebaseUid, 'workspace', 'profile');
      if (hasRemoteWorkspaceRef.current) {
        batch.update(wsRef, {
          ...omitImmutableKeys(wsPayload),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(wsRef, {
          ...wsPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const b of SEED_BOOKINGS) {
        batch.set(doc(db, 'users', firebaseUid, 'bookings', b.id), {
          ...toFirestoreBooking(b, firebaseUid, b.version, nowMs),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const d of SEED_DRIVERS) {
        batch.set(doc(db, 'users', firebaseUid, 'drivers', d.id), {
          ...toFirestoreDriver(d, firebaseUid, d.version, nowMs),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const v of SEED_VEHICLES) {
        batch.set(doc(db, 'users', firebaseUid, 'vehicles', v.id), {
          ...toFirestoreVehicle(v, firebaseUid, v.version, nowMs),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const l of SEED_LEADS) {
        batch.set(doc(db, 'users', firebaseUid, 'leads', l.id), {
          ...toFirestoreLead(l, firebaseUid, l.version, nowMs),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const c of SEED_CUSTOMERS) {
        batch.set(doc(db, 'users', firebaseUid, 'customers', c.id), {
          ...toFirestoreCustomer(c, firebaseUid, c.version, nowMs),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const p of SEED_PAYMENTS) {
        batch.set(doc(db, 'users', firebaseUid, 'payments', p.id), {
          ...toFirestorePayment(p, firebaseUid, p.version, nowMs),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      void batch.commit().catch((error) => {
        reportFatalFirestoreError(error, OperationType.WRITE, `users/${firebaseUid}`);
      });
      return;
    }

    setWorkspace(SEED_WORKSPACE);
    setBookings(SEED_BOOKINGS);
    setDrivers(SEED_DRIVERS);
    setVehicles(SEED_VEHICLES);
    setLeads(SEED_LEADS);
    setCustomers(SEED_CUSTOMERS);
    setPayments(SEED_PAYMENTS);
  }, [firebaseUid, reportFatalFirestoreError]);

  const clearAllRecords = useCallback(() => {
    if (firebaseUid) {
      const batch = writeBatch(db);
      for (const b of bookings) batch.delete(doc(db, 'users', firebaseUid, 'bookings', b.id));
      for (const d of drivers) batch.delete(doc(db, 'users', firebaseUid, 'drivers', d.id));
      for (const v of vehicles) batch.delete(doc(db, 'users', firebaseUid, 'vehicles', v.id));
      for (const l of leads) batch.delete(doc(db, 'users', firebaseUid, 'leads', l.id));
      for (const c of customers) batch.delete(doc(db, 'users', firebaseUid, 'customers', c.id));
      for (const p of payments) batch.delete(doc(db, 'users', firebaseUid, 'payments', p.id));
      void batch.commit().catch((error) => {
        reportFatalFirestoreError(error, OperationType.DELETE, `users/${firebaseUid}`);
      });
      return;
    }

    setBookings([]);
    setDrivers([]);
    setVehicles([]);
    setLeads([]);
    setCustomers([]);
    setPayments([]);
  }, [
    bookings,
    customers,
    drivers,
    firebaseUid,
    leads,
    payments,
    reportFatalFirestoreError,
    vehicles,
  ]);

  const signInWithGoogleAccount = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const signInOperator = useCallback(
    (email: string, displayName: string, role: OperatorSession['role']) => {
      setSession({
        uid: role === 'Master Admin' ? 'master_admin_ops' : DEFAULT_UID,
        email: email.trim() || 'ops@kaveritravels.example.in',
        displayName: displayName.trim() || 'Fleet Operator',
        role,
      });
    },
    [],
  );

  const signOutOperator = useCallback(async () => {
    if (firebaseUser) {
      await signOutFirebase();
    }
    setSession(null);
  }, [firebaseUser]);

  return {
    authReady,
    isCloudAuthenticated: Boolean(firebaseUser),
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
    signInWithGoogleAccount,
    signInOperator,
    signOutOperator,
  };
}
