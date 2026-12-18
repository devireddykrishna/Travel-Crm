/* ==========================================================================
   FleetCRM Real-Time Bidirectional Cloud Sync Client (Firebase Web SDK v11)
   Connects Chrome Website to the EXACT same Firebase project & named Cloud
   Firestore database as the FleetCRM Android App:
     Project:  gen-lang-client-0224613684
     Database: ai-studio-android-fleetcrm-61d992d8-92f0-4625-8171-eaeac1d244ea
   ========================================================================== */
import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  onAuthStateChanged,
  signOut as firebaseSignOut
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  query,
  limit
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js';

const FIREBASE_WEB_CONFIG = {
  apiKey: 'AIzaSyAKmAMsehZlQd2a5PYwqX5dQ5vlRuyrSxA',
  authDomain: 'gen-lang-client-0224613684.firebaseapp.com',
  projectId: 'gen-lang-client-0224613684',
  storageBucket: 'gen-lang-client-0224613684.firebasestorage.app',
  messagingSenderId: '516884045684',
  appId: '1:516884045684:web:fleetcrm'
};

const FIRESTORE_DATABASE_ID = 'ai-studio-android-fleetcrm-61d992d8-92f0-4625-8171-eaeac1d244ea';
const COLLECTIONS = ['bookings', 'customers', 'drivers', 'vehicles', 'leads', 'payments'];
const ACCOUNTING_COLLECTIONS = [
  'accounting_loans',
  'accounting_assets',
  'accounting_reviews',
  'accounting_journals',
  'accounting_audit_logs'
];
const ALL_SYNC_COLLECTIONS = [...COLLECTIONS, ...ACCOUNTING_COLLECTIONS];

let firebaseApp = null;
let auth = null;
let db = null;
let initError = null;

let activeUid = '';
let activeUnsubscribers = [];
let isApplyingRemoteSnapshot = false;
let initialLoadedCollections = new Set();
let hasProfileLoaded = false;
let lastProfileSignature = '';
let lastProfileVersion = 0;
let profileExistsInCloud = false;
let hasAccountingConfigLoaded = false;
let accountingConfigExistsInCloud = false;
let lastAccountingConfigSignature = '';
let lastAccountingConfigVersion = 0;
let migrationInFlight = false;

const cloudRegistry = {
  bookings: new Map(),
  customers: new Map(),
  drivers: new Map(),
  vehicles: new Map(),
  leads: new Map(),
  payments: new Map(),
  accounting_loans: new Map(),
  accounting_assets: new Map(),
  accounting_reviews: new Map(),
  accounting_journals: new Map(),
  accounting_audit_logs: new Map()
};

function handleFirestoreError(error, operationType, path) {
  const user = auth ? auth.currentUser : null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: user?.uid || null,
      email: user?.email || null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId || null
    }
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo;
}

const syncStatus = {
  mode: 'local_only', // 'local_only' | 'connecting' | 'synced' | 'syncing' | 'offline' | 'error'
  uid: '',
  email: '',
  hasPendingWrites: false,
  isFromCache: false,
  lastSyncedAt: 0,
  lastError: '',
  migratedCount: 0
};

let statusListeners = [];
let authStateCallback = null;
let remoteDataCallback = null;

function getCore() {
  if (!window.FleetCrmSyncCore) {
    throw new Error('FleetCrmSyncCore is not loaded.');
  }
  return window.FleetCrmSyncCore;
}

function ensureFirebaseInitialized() {
  if (firebaseApp && auth && db) return true;
  try {
    firebaseApp = getApps().length > 0 ? getApp() : initializeApp(FIREBASE_WEB_CONFIG);
    auth = getAuth(firebaseApp);
    try {
      db = initializeFirestore(
        firebaseApp,
        {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager()
          })
        },
        FIRESTORE_DATABASE_ID
      );
    } catch (_) {
      db = getFirestore(firebaseApp, FIRESTORE_DATABASE_ID);
    }
    initError = null;
    return true;
  } catch (err) {
    initError = err;
    console.error('[FleetCRM CloudSync] Firebase init failed:', err);
    updateStatus({ mode: 'error', lastError: err?.message || 'Firebase initialization failed' });
    return false;
  }
}

function updateStatus(patch) {
  Object.assign(syncStatus, patch);
  statusListeners.forEach(fn => {
    try { fn({ ...syncStatus }); } catch (_) {}
  });
}

function resetCloudRegistry() {
  ALL_SYNC_COLLECTIONS.forEach(col => cloudRegistry[col].clear());
  initialLoadedCollections.clear();
  hasProfileLoaded = false;
  profileExistsInCloud = false;
  lastProfileSignature = '';
  lastProfileVersion = 0;
  hasAccountingConfigLoaded = false;
  accountingConfigExistsInCloud = false;
  lastAccountingConfigSignature = '';
  lastAccountingConfigVersion = 0;
}

function stopRealtimeSync() {
  activeUnsubscribers.forEach(unsub => {
    try { unsub(); } catch (_) {}
  });
  activeUnsubscribers = [];
  activeUid = '';
  resetCloudRegistry();
  updateStatus({
    mode: 'local_only',
    uid: '',
    email: '',
    hasPendingWrites: false,
    isFromCache: false
  });
}

function profileSignature(profilePayload) {
  const copy = { ...profilePayload };
  delete copy.userId;
  delete copy.version;
  delete copy.clientUpdatedAtMs;
  return JSON.stringify(copy);
}

function accountingConfigSignature(cfgPayload) {
  const copy = { ...cfgPayload };
  delete copy.userId;
  delete copy.version;
  delete copy.clientUpdatedAtMs;
  return JSON.stringify(copy);
}

function getAccountingCollectionArray(currentState, colName, core) {
  const acct = (currentState && currentState.accounting) || {};
  switch (colName) {
    case 'accounting_loans':
      return Array.isArray(acct.loans) ? acct.loans : [];
    case 'accounting_assets':
      return Array.isArray(acct.assets) ? acct.assets : [];
    case 'accounting_reviews': {
      const decMap = (acct.reviewDecisions && typeof acct.reviewDecisions === 'object') ? acct.reviewDecisions : {};
      return Object.entries(decMap).map(([sourceKey, dec]) => ({
        ...(dec || {}),
        id: core.sanitizeDocId(`rev_${sourceKey}`, 'rev'),
        sourceKey
      }));
    }
    case 'accounting_journals': {
      const posted = Array.isArray(acct.postedJournals) ? acct.postedJournals : [];
      const adjs = Array.isArray(acct.adjustments) ? acct.adjustments : [];
      return [...posted, ...adjs];
    }
    case 'accounting_audit_logs':
      return Array.isArray(acct.auditLogs) ? acct.auditLogs.slice(0, 200) : [];
    default:
      return [];
  }
}

/**
 * Safely migrates pre-existing browser localStorage records into Cloud Firestore
 * without duplicating records or overwriting newer cloud data.
 */
async function migrateLocalDataToCloud(uid, email, getLocalCandidatesFn) {
  if (!uid || !ensureFirebaseInitialized() || migrationInFlight) return 0;
  const migrationKey = `fleetcrm_cloud_migrated_v1_${uid}_${String(email || '').toLowerCase()}`;
  const core = getCore();
  const candidates = typeof getLocalCandidatesFn === 'function' ? getLocalCandidatesFn(email, uid) : null;
  if (!candidates) return 0;

  const hasAnyLocalRecords = COLLECTIONS.some(col => Array.isArray(candidates[col]) && candidates[col].length > 0) ||
    Boolean(candidates.companyRegistration || candidates.subscription || (candidates.settings && candidates.settings.agencyName));

  if (!hasAnyLocalRecords) {
    try { localStorage.setItem(migrationKey, String(Date.now())); } catch (_) {}
    return 0;
  }

  // Always check idempotently if there are un-uploaded local records, even if previously run
  migrationInFlight = true;
  let uploadedCount = 0;

  try {
    updateStatus({ mode: 'syncing' });
    const nowMs = Date.now();

    for (const colName of COLLECTIONS) {
      const localList = Array.isArray(candidates[colName]) ? candidates[colName] : [];
      if (localList.length === 0) continue;

      const colRef = collection(db, 'users', uid, colName);
      const existingSnap = await getDocs(colRef);
      const cloudRecords = existingSnap.docs.map(d =>
        core.fromFirestoreDoc(colName, d.id, d.data(), null)
      );

      const { toCreate } = core.planSafeMigration(colName, localList, cloudRecords);
      for (const item of toCreate) {
        const docRef = doc(db, 'users', uid, colName, item.id);
        const payload = {
          ...core.toCanonicalPayload(colName, item.record, uid, 1, nowMs),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        await setDoc(docRef, payload);
        cloudRegistry[colName].set(item.id, {
          signature: core.canonicalSignature(colName, item.record),
          version: 1,
          clientUpdatedAtMs: nowMs
        });
        uploadedCount++;
      }
    }

    // Safely migrate workspace profile / settings / subscription if cloud profile does not exist
    // or if local has a newer active subscription expiry
    const profileRef = doc(db, 'users', uid, 'workspace', 'profile');
    const profileSnap = await getDoc(profileRef);
    const localProfilePayload = core.toFirestoreWorkspaceProfile(
      candidates.settings,
      candidates.companyRegistration,
      candidates.subscription,
      uid,
      1,
      nowMs
    );
    const localHasMeaningfulProfile = Boolean(
      localProfilePayload.agencyName ||
      localProfilePayload.companyName ||
      localProfilePayload.subExpiresAtMillis > 0
    );

    if (localHasMeaningfulProfile) {
      if (!profileSnap.exists()) {
        await setDoc(profileRef, {
          ...localProfilePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        profileExistsInCloud = true;
        lastProfileVersion = 1;
        lastProfileSignature = profileSignature(localProfilePayload);
        uploadedCount++;
      } else {
        const cloudData = profileSnap.data() || {};
        const cloudSubExp = Number(cloudData.subExpiresAtMillis) || 0;
        const localSubExp = Number(localProfilePayload.subExpiresAtMillis) || 0;
        const shouldUpgradeProfile =
          (!cloudData.agencyName && localProfilePayload.agencyName) ||
          (!cloudData.companyName && localProfilePayload.companyName) ||
          (localSubExp > cloudSubExp && localSubExp > Date.now());

        if (shouldUpgradeProfile) {
          const nextVer = (Number(cloudData.version) || 1) + 1;
          const merged = {
            ...cloudData,
            agencyName: cloudData.agencyName || localProfilePayload.agencyName,
            agencyGstin: cloudData.agencyGstin || localProfilePayload.agencyGstin,
            companyName: cloudData.companyName || localProfilePayload.companyName,
            ownerName: cloudData.ownerName || localProfilePayload.ownerName,
            companyAddress: cloudData.companyAddress || localProfilePayload.companyAddress,
            city: cloudData.city || localProfilePayload.city,
            state: cloudData.state || localProfilePayload.state,
            pincode: cloudData.pincode || localProfilePayload.pincode,
            cityState: cloudData.cityState || localProfilePayload.cityState,
            mobileNumber: cloudData.mobileNumber || localProfilePayload.mobileNumber,
            businessEmail: cloudData.businessEmail || localProfilePayload.businessEmail,
            invoicePrefix: cloudData.invoicePrefix || localProfilePayload.invoicePrefix || 'INV',
            subPlanId: localSubExp > cloudSubExp ? localProfilePayload.subPlanId : (cloudData.subPlanId || ''),
            subPlanName: localSubExp > cloudSubExp ? localProfilePayload.subPlanName : (cloudData.subPlanName || ''),
            subPriceInr: localSubExp > cloudSubExp ? localProfilePayload.subPriceInr : (Number(cloudData.subPriceInr) || 0),
            subIsTrial: localSubExp > cloudSubExp ? localProfilePayload.subIsTrial : Boolean(cloudData.subIsTrial),
            subCouponCode: localSubExp > cloudSubExp ? localProfilePayload.subCouponCode : (cloudData.subCouponCode || ''),
            subActivatedAtMillis: localSubExp > cloudSubExp ? localProfilePayload.subActivatedAtMillis : (Number(cloudData.subActivatedAtMillis) || 0),
            subExpiresAtMillis: Math.max(cloudSubExp, localSubExp),
            version: nextVer,
            clientUpdatedAtMs: nowMs,
            updatedAt: serverTimestamp()
          };
          delete merged.createdAt;
          delete merged.userId;
          await updateDoc(profileRef, merged);
          profileExistsInCloud = true;
          lastProfileVersion = nextVer;
        }
      }
    }

    try { localStorage.setItem(migrationKey, String(Date.now())); } catch (_) {}
    if (uploadedCount > 0) {
      updateStatus({ migratedCount: syncStatus.migratedCount + uploadedCount });
    }
    return uploadedCount;
  } catch (err) {
    console.warn('[FleetCRM CloudSync] Local migration warning:', err);
    return uploadedCount;
  } finally {
    migrationInFlight = false;
  }
}

/**
 * Starts real-time onSnapshot listeners for ALL CRM modules + workspace profile
 * under /users/{uid}/ in the central named Firestore database.
 */
function startRealtimeSync(uid, email, options = {}) {
  if (!uid || !ensureFirebaseInitialized()) return false;
  if (activeUid === uid && activeUnsubscribers.length > 0) return true;

  stopRealtimeSync();
  activeUid = uid;
  const core = getCore();
  const getCurrentState = options.getCurrentState || (() => ({}));
  const onRemoteApply = options.onRemoteApply || remoteDataCallback;

  updateStatus({
    mode: navigator.onLine === false ? 'offline' : 'connecting',
    uid,
    email: email || '',
    lastError: ''
  });

  // 1. Subscribe to all 6 operational CRM collections
  COLLECTIONS.forEach(colName => {
    const colRef = collection(db, 'users', uid, colName);
    const unsub = onSnapshot(
      colRef,
      { includeMetadataChanges: true },
      (snapshot) => {
        const curState = getCurrentState() || {};
        const existingLocalList = Array.isArray(curState[colName]) ? curState[colName] : [];
        const existingLocalMap = new Map(existingLocalList.map(item => [String(item.id), item]));

        const mappedRecords = [];
        const nextRegistry = new Map();

        snapshot.docs.forEach(docSnap => {
          const data = docSnap.data({ serverTimestamps: 'estimate' });
          const mapped = core.fromFirestoreDoc(
            colName,
            docSnap.id,
            data,
            existingLocalMap.get(docSnap.id) || null
          );
          mappedRecords.push(mapped);
          nextRegistry.set(docSnap.id, {
            signature: core.canonicalSignature(colName, mapped),
            version: mapped.version || 1,
            clientUpdatedAtMs: mapped.clientUpdatedAtMs || mapped.updatedAt || 0
          });
        });

        // Sort newest first (matches Android CrmRepository.observe* order)
        mappedRecords.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));

        cloudRegistry[colName] = nextRegistry;
        initialLoadedCollections.add(colName);

        const isPending = snapshot.metadata.hasPendingWrites;
        const fromCache = snapshot.metadata.fromCache;
        const nextMode = navigator.onLine === false
          ? 'offline'
          : (isPending ? 'syncing' : 'synced');

        updateStatus({
          mode: nextMode,
          hasPendingWrites: isPending,
          isFromCache: fromCache,
          lastSyncedAt: isPending ? syncStatus.lastSyncedAt : Date.now(),
          lastError: ''
        });

        if (typeof onRemoteApply === 'function') {
          isApplyingRemoteSnapshot = true;
          try {
            onRemoteApply({ type: 'collection', collectionName: colName, records: mappedRecords });
          } finally {
            isApplyingRemoteSnapshot = false;
          }
        }
      },
      (error) => {
        console.error(`[FleetCRM CloudSync] Listener error on ${colName}:`, error);
        updateStatus({
          mode: navigator.onLine === false ? 'offline' : 'error',
          lastError: error?.message || `Sync error on ${colName}`
        });
      }
    );
    activeUnsubscribers.push(unsub);
  });

  // 2. Subscribe to /users/{uid}/workspace/profile for live Company Settings & Subscription sync
  const profileRef = doc(db, 'users', uid, 'workspace', 'profile');
  const profileUnsub = onSnapshot(
    profileRef,
    { includeMetadataChanges: true },
    (docSnap) => {
      hasProfileLoaded = true;
      if (!docSnap.exists()) {
        profileExistsInCloud = false;
        return;
      }
      profileExistsInCloud = true;
      const rawData = docSnap.data({ serverTimestamps: 'estimate' });
      const curState = getCurrentState() || {};
      const existingLogo = curState.companyRegistration && curState.companyRegistration.companyLogoDataUrl
        ? curState.companyRegistration.companyLogoDataUrl
        : '';
      const parsed = core.fromFirestoreWorkspaceProfile(rawData, existingLogo);
      lastProfileVersion = parsed.version || 1;
      const canonicalProfile = core.toFirestoreWorkspaceProfile(
        parsed.settings,
        parsed.companyRegistration,
        parsed.subscription,
        uid,
        lastProfileVersion,
        parsed.clientUpdatedAtMs
      );
      lastProfileSignature = profileSignature(canonicalProfile);

      if (typeof onRemoteApply === 'function') {
        isApplyingRemoteSnapshot = true;
        try {
          onRemoteApply({ type: 'profile', profile: parsed });
        } finally {
          isApplyingRemoteSnapshot = false;
        }
      }
    },
    (error) => {
      console.warn('[FleetCRM CloudSync] Workspace profile listener error:', error);
    }
  );
  activeUnsubscribers.push(profileUnsub);

  // 3. Subscribe to Accounting subcollections (Phase 1 & 2)
  ACCOUNTING_COLLECTIONS.forEach(colName => {
    const colPath = `users/${uid}/${colName}`;
    const colQuery = query(collection(db, 'users', uid, colName), limit(500));
    const unsub = onSnapshot(
      colQuery,
      { includeMetadataChanges: true },
      (snapshot) => {
        const mappedRecords = [];
        const nextRegistry = new Map();
        snapshot.docs.forEach(docSnap => {
          const data = docSnap.data({ serverTimestamps: 'estimate' });
          const mapped = core.fromFirestoreDoc(colName, docSnap.id, data, null);
          mappedRecords.push(mapped);
          nextRegistry.set(docSnap.id, {
            signature: core.canonicalSignature(colName, mapped),
            version: mapped.version || 1,
            clientUpdatedAtMs: mapped.clientUpdatedAtMs || mapped.updatedAt || 0
          });
        });

        cloudRegistry[colName] = nextRegistry;
        initialLoadedCollections.add(colName);

        if (typeof onRemoteApply === 'function') {
          isApplyingRemoteSnapshot = true;
          try {
            onRemoteApply({ type: 'accounting_collection', collectionName: colName, records: mappedRecords });
          } finally {
            isApplyingRemoteSnapshot = false;
          }
        }
      },
      (error) => {
        handleFirestoreError(error, 'list', colPath);
      }
    );
    activeUnsubscribers.push(unsub);
  });

  // 4. Subscribe to /users/{uid}/accounting_config/default
  const acctCfgPath = `users/${uid}/accounting_config/default`;
  const acctCfgRef = doc(db, 'users', uid, 'accounting_config', 'default');
  const acctCfgUnsub = onSnapshot(
    acctCfgRef,
    { includeMetadataChanges: true },
    (docSnap) => {
      hasAccountingConfigLoaded = true;
      if (!docSnap.exists()) {
        accountingConfigExistsInCloud = false;
        return;
      }
      accountingConfigExistsInCloud = true;
      const rawData = docSnap.data({ serverTimestamps: 'estimate' });
      const parsed = core.fromFirestoreAccountingConfig(rawData);
      lastAccountingConfigVersion = parsed.version || 1;
      const canonicalCfg = core.toFirestoreAccountingConfig(parsed, uid, lastAccountingConfigVersion, parsed.clientUpdatedAtMs);
      lastAccountingConfigSignature = accountingConfigSignature(canonicalCfg);

      if (typeof onRemoteApply === 'function') {
        isApplyingRemoteSnapshot = true;
        try {
          onRemoteApply({ type: 'accounting_config', config: parsed });
        } finally {
          isApplyingRemoteSnapshot = false;
        }
      }
    },
    (error) => {
      handleFirestoreError(error, 'get', acctCfgPath);
    }
  );
  activeUnsubscribers.push(acctCfgUnsub);

  return true;
}

/**
 * Computes exact CREATE / UPDATE / DELETE diffs from Web UI state and writes
 * them directly to Cloud Firestore (queued automatically when offline).
 */
async function syncStateDiff(currentState) {
  if (!activeUid || !ensureFirebaseInitialized() || isApplyingRemoteSnapshot) return;
  const uid = activeUid;
  const core = getCore();
  const nowMs = Date.now();
  let hadWrites = false;

  try {
    for (const colName of COLLECTIONS) {
      // Avoid deleting cloud records before the initial snapshot for this collection has arrived
      const canEmitDeletes = initialLoadedCollections.has(colName);
      const currentList = Array.isArray(currentState[colName]) ? currentState[colName] : [];
      const diff = core.computeCollectionDiff(colName, cloudRegistry[colName], currentList);

      // CREATES
      for (const item of diff.creates) {
        hadWrites = true;
        const docRef = doc(db, 'users', uid, colName, item.id);
        const payload = {
          ...core.toCanonicalPayload(colName, item.record, uid, 1, nowMs),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        cloudRegistry[colName].set(item.id, {
          signature: item.signature,
          version: 1,
          clientUpdatedAtMs: nowMs
        });
        // Normalize the local record ID if sanitization changed it
        if (item.record && item.record.id !== item.id) {
          item.record.id = item.id;
        }
        setDoc(docRef, payload).catch(err => {
          console.error(`[FleetCRM CloudSync] Create failed (${colName}/${item.id}):`, err);
          updateStatus({ mode: 'error', lastError: err?.message || 'Cloud save failed' });
        });
      }

      // UPDATES (preserve immutable createdAt & userId via updateDoc, with safe setDoc fallback)
      for (const item of diff.updates) {
        hadWrites = true;
        const docRef = doc(db, 'users', uid, colName, item.id);
        const fullPayload = core.toCanonicalPayload(colName, item.record, uid, item.nextVersion, nowMs);
        const updatePayload = { ...fullPayload, updatedAt: serverTimestamp() };
        delete updatePayload.userId;

        cloudRegistry[colName].set(item.id, {
          signature: item.signature,
          version: item.nextVersion,
          clientUpdatedAtMs: nowMs
        });

        updateDoc(docRef, updatePayload).catch(err => {
          if (err && (err.code === 'not-found' || String(err.message || '').includes('No document to update'))) {
            return setDoc(docRef, {
              ...fullPayload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
          }
          console.error(`[FleetCRM CloudSync] Update failed (${colName}/${item.id}):`, err);
          updateStatus({ mode: 'error', lastError: err?.message || 'Cloud update failed' });
        });
      }

      // DELETES
      if (canEmitDeletes) {
        for (const item of diff.deletes) {
          hadWrites = true;
          cloudRegistry[colName].delete(item.id);
          const docRef = doc(db, 'users', uid, colName, item.id);
          deleteDoc(docRef).catch(err => {
            console.error(`[FleetCRM CloudSync] Delete failed (${colName}/${item.id}):`, err);
            updateStatus({ mode: 'error', lastError: err?.message || 'Cloud delete failed' });
          });
        }
      }
    }

    // Sync Workspace Profile (Company Settings, Registration, Subscription)
    const nextProfileVer = Math.max(1, lastProfileVersion + 1);
    const nextProfilePayload = core.toFirestoreWorkspaceProfile(
      currentState.settings,
      currentState.companyRegistration,
      currentState.subscription,
      uid,
      nextProfileVer,
      nowMs
    );
    const nextProfileSig = profileSignature(nextProfilePayload);
    const hasMeaningfulProfile = Boolean(
      nextProfilePayload.agencyName ||
      nextProfilePayload.companyName ||
      nextProfilePayload.subExpiresAtMillis > 0
    );

    if (hasMeaningfulProfile && nextProfileSig !== lastProfileSignature) {
      hadWrites = true;
      lastProfileSignature = nextProfileSig;
      lastProfileVersion = nextProfileVer;
      const profileRef = doc(db, 'users', uid, 'workspace', 'profile');

      if (!profileExistsInCloud) {
        profileExistsInCloud = true;
        setDoc(profileRef, {
          ...nextProfilePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        }).catch(err => {
          // If doc actually existed, retry with updateDoc
          const upd = { ...nextProfilePayload, updatedAt: serverTimestamp() };
          delete upd.userId;
          updateDoc(profileRef, upd).catch(err2 => {
            console.warn('[FleetCRM CloudSync] Profile sync error:', err2);
          });
        });
      } else {
        const upd = { ...nextProfilePayload, updatedAt: serverTimestamp() };
        delete upd.userId;
        updateDoc(profileRef, upd).catch(err => {
          if (err && (err.code === 'not-found' || String(err.message || '').includes('No document to update'))) {
            return setDoc(profileRef, {
              ...nextProfilePayload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
          }
          console.warn('[FleetCRM CloudSync] Profile update error:', err);
        });
      }
    }

    if (hadWrites) {
      updateStatus({
        mode: navigator.onLine === false ? 'offline' : 'syncing',
        hasPendingWrites: true
      });
    }

    // 3. Sync Accounting subcollections (additive & isolated from operational CRM collections)
    if (currentState && currentState.accounting) {
      for (const colName of ACCOUNTING_COLLECTIONS) {
        const isAppendOnly = colName === 'accounting_journals' || colName === 'accounting_audit_logs';
        const canEmitDeletes = !isAppendOnly && initialLoadedCollections.has(colName);
        const currentList = getAccountingCollectionArray(currentState, colName, core);
        const diff = core.computeCollectionDiff(colName, cloudRegistry[colName], currentList);

        for (const item of diff.creates) {
          const docRef = doc(db, 'users', uid, colName, item.id);
          const basePayload = core.toCanonicalPayload(colName, item.record, uid, 1, nowMs);
          const payload = colName === 'accounting_audit_logs'
            ? { ...basePayload, createdAt: serverTimestamp() }
            : { ...basePayload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
          cloudRegistry[colName].set(item.id, {
            signature: item.signature,
            version: 1,
            clientUpdatedAtMs: nowMs
          });
          setDoc(docRef, payload).catch(err => {
            handleFirestoreError(err, 'create', `users/${uid}/${colName}/${item.id}`);
          });
        }

        if (!isAppendOnly) {
          for (const item of diff.updates) {
            const docRef = doc(db, 'users', uid, colName, item.id);
            const fullPayload = core.toCanonicalPayload(colName, item.record, uid, item.nextVersion, nowMs);
            const updatePayload = { ...fullPayload, updatedAt: serverTimestamp() };
            delete updatePayload.userId;
            if (colName === 'accounting_reviews') delete updatePayload.sourceKey;

            cloudRegistry[colName].set(item.id, {
              signature: item.signature,
              version: item.nextVersion,
              clientUpdatedAtMs: nowMs
            });
            updateDoc(docRef, updatePayload).catch(err => {
              if (err && (err.code === 'not-found' || String(err.message || '').includes('No document to update'))) {
                return setDoc(docRef, { ...fullPayload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
              }
              handleFirestoreError(err, 'update', `users/${uid}/${colName}/${item.id}`);
            });
          }

          if (canEmitDeletes) {
            for (const item of diff.deletes) {
              cloudRegistry[colName].delete(item.id);
              deleteDoc(doc(db, 'users', uid, colName, item.id)).catch(err => {
                handleFirestoreError(err, 'delete', `users/${uid}/${colName}/${item.id}`);
              });
            }
          }
        }
      }

      const nextCfgVer = Math.max(1, lastAccountingConfigVersion + 1);
      const nextCfgPayload = core.toFirestoreAccountingConfig(currentState.accounting, uid, nextCfgVer, nowMs);
      const nextCfgSig = accountingConfigSignature(nextCfgPayload);
      const hasMeaningfulAcctCfg = Boolean(
        Object.keys(nextCfgPayload.taxRuleSets || {}).length > 0 ||
        Object.keys(nextCfgPayload.openingBalancesByFy || {}).length > 0 ||
        Object.keys(nextCfgPayload.fyLocks || {}).length > 0
      );

      if (hasMeaningfulAcctCfg && nextCfgSig !== lastAccountingConfigSignature) {
        lastAccountingConfigSignature = nextCfgSig;
        lastAccountingConfigVersion = nextCfgVer;
        const acctCfgRef = doc(db, 'users', uid, 'accounting_config', 'default');
        if (!accountingConfigExistsInCloud) {
          accountingConfigExistsInCloud = true;
          setDoc(acctCfgRef, {
            ...nextCfgPayload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          }).catch(err => {
            const upd = { ...nextCfgPayload, updatedAt: serverTimestamp() };
            delete upd.userId;
            updateDoc(acctCfgRef, upd).catch(err2 => {
              handleFirestoreError(err2, 'write', `users/${uid}/accounting_config/default`);
            });
          });
        } else {
          const upd = { ...nextCfgPayload, updatedAt: serverTimestamp() };
          delete upd.userId;
          updateDoc(acctCfgRef, upd).catch(err => {
            if (err && (err.code === 'not-found' || String(err.message || '').includes('No document to update'))) {
              return setDoc(acctCfgRef, {
                ...nextCfgPayload,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
              });
            }
            handleFirestoreError(err, 'update', `users/${uid}/accounting_config/default`);
          });
        }
      }
    }
  } catch (err) {
    console.error('[FleetCRM CloudSync] Diff sync error:', err);
    updateStatus({ mode: 'error', lastError: err?.message || 'Sync error' });
  }
}

async function signInWithGoogle() {
  if (!ensureFirebaseInitialized()) {
    throw new Error(initError?.message || 'Cloud database service could not initialize.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (err) {
    const code = err && err.code ? String(err.code) : '';
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw err;
  }
}

async function signOutCloud() {
  stopRealtimeSync();
  if (auth) {
    try { await firebaseSignOut(auth); } catch (_) {}
  }
}

function initAuthObserver(onUserChanged, onRemoteApply) {
  authStateCallback = onUserChanged;
  remoteDataCallback = onRemoteApply;
  if (!ensureFirebaseInitialized()) return;

  // Handle redirect result (e.g. if browser blocked popup and redirected)
  getRedirectResult(auth).catch(err => {
    if (err && err.code && err.code !== 'auth/no-current-user') {
      console.warn('[FleetCRM CloudSync] Redirect sign-in error:', err);
      updateStatus({ mode: 'error', lastError: err.message || 'Google Sign-In failed' });
    }
  });

  onAuthStateChanged(auth, (user) => {
    if (typeof authStateCallback === 'function') {
      authStateCallback(user || null);
    }
  });

  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
      if (activeUid) {
        updateStatus({ mode: syncStatus.hasPendingWrites ? 'syncing' : 'synced' });
      }
    });
    window.addEventListener('offline', () => {
      if (activeUid) {
        updateStatus({ mode: 'offline' });
      }
    });
  }
}

window.FleetCrmCloudSync = {
  FIRESTORE_DATABASE_ID,
  isReady: () => ensureFirebaseInitialized(),
  initAuthObserver,
  signInWithGoogle,
  signOutCloud,
  startRealtimeSync,
  stopRealtimeSync,
  migrateLocalDataToCloud,
  syncStateDiff,
  getCurrentUser: () => (auth ? auth.currentUser : null),
  getStatus: () => ({ ...syncStatus }),
  onStatusChange: (fn) => {
    if (typeof fn === 'function') statusListeners.push(fn);
  }
};

window.dispatchEvent(new CustomEvent('fleetcrm-cloud-sync-ready'));
