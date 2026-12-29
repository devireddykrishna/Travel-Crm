/* ==========================================================================
   FleetCRM Permanent Cloud Sync Client (Native Android Bridge + Web SDK v11)

   - Inside Android APK WebView (window.FleetCrmNativeCloud):
     Delegates 100% of Firebase Auth (Credential Manager Google Sign-In +
     Email/Password) and Cloud Firestore persistence directly to the native
     Android Firebase SDK using google-services.json and
     R.string.firestore_database_id (single permanent production database
     across all APK updates and reinstalls).

   - In Web Browser:
     Connects to the provisioned Firebase project & named Cloud Firestore
     database from firebase-applet-config.json:
       Project:  gen-lang-client-0585645862
       Database: ai-studio-travelcrm-7a127640-fe69-4750-9687-bc6961f5613b
       Region:   asia-south1
   ========================================================================== */
import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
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
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js';

const FIREBASE_WEB_CONFIG = {
  apiKey: 'AIzaSyDEMAibrE2Aae52bNU3ISSvgvm85Ry32o8',
  authDomain: 'gen-lang-client-0585645862.firebaseapp.com',
  projectId: 'gen-lang-client-0585645862',
  storageBucket: 'gen-lang-client-0585645862.firebasestorage.app',
  messagingSenderId: '648505612000',
  appId: '1:648505612000:web:33acdbef4ad30d94dea285'
};

const WEB_FIRESTORE_DATABASE_ID = 'ai-studio-travelcrm-7a127640-fe69-4750-9687-bc6961f5613b';
const COLLECTIONS = ['bookings', 'customers', 'drivers', 'vehicles', 'leads', 'payments'];

function getNativeBridge() {
  if (typeof window === 'undefined') return null;
  const b = window.FleetCrmNativeCloud;
  if (!b || typeof b.isAvailable !== 'function') return null;
  try {
    return b.isAvailable() ? b : null;
  } catch (_) {
    return null;
  }
}

function getEffectiveDatabaseId() {
  const native = getNativeBridge();
  if (native && typeof native.getDatabaseId === 'function') {
    const id = String(native.getDatabaseId() || '').trim();
    if (id) return id;
  }
  return WEB_FIRESTORE_DATABASE_ID;
}

const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
});

function handleFirestoreError(error, operationType, path) {
  const currentUser = getActiveUserObject();
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo: currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- Native bridge async RPC helpers ---
const nativePendingRequests = new Map();
let nativeReqSeq = 0;

if (typeof window !== 'undefined') {
  window.__fleetCrmNativeCloudResolve = (msg) => {
    if (!msg || !msg.requestId) return;
    const entry = nativePendingRequests.get(msg.requestId);
    if (!entry) return;
    nativePendingRequests.delete(msg.requestId);
    clearTimeout(entry.timer);
    if (msg.ok) {
      entry.resolve(msg.data || {});
    } else {
      const err = new Error(msg.message || 'Cloud operation failed.');
      err.code = msg.code || 'unknown';
      entry.reject(err);
    }
  };

  window.__fleetCrmNativeCloudEvent = (envelope) => {
    if (!envelope || !envelope.type) return;
    const payload = envelope.payload || {};
    if (envelope.type === 'authState') {
      nativeCurrentUser = payload.user || null;
      if (typeof authStateCallback === 'function') {
        authStateCallback(nativeCurrentUser);
      }
      return;
    }
    if (envelope.type === 'collectionSnapshot') {
      handleIncomingCollectionSnapshot(
        payload.collection,
        payload.uid,
        Array.isArray(payload.docs) ? payload.docs : [],
        Boolean(payload.fromCache),
        Boolean(payload.hasPendingWrites)
      );
      return;
    }
    if (envelope.type === 'profileSnapshot') {
      handleIncomingProfileSnapshot(
        payload.uid,
        Boolean(payload.exists),
        payload.data || null,
        Boolean(payload.fromCache),
        Boolean(payload.hasPendingWrites)
      );
      return;
    }
    if (envelope.type === 'syncError') {
      updateStatus({
        mode: navigator.onLine === false ? 'offline' : 'error',
        lastError: payload.message || `Sync error on ${payload.collection || 'firestore'}`
      });
      try {
        handleFirestoreError(
          new Error(payload.message || 'Native Firestore sync error'),
          payload.collection === 'workspace/profile' ? OperationType.GET : OperationType.LIST,
          `users/${activeUid}/${payload.collection || ''}`
        );
      } catch (_) {}
    }
  };
}

function callNativeAsync(fnName, ...args) {
  const native = getNativeBridge();
  if (!native || typeof native[fnName] !== 'function') {
    return Promise.reject(new Error(`Native cloud method unavailable: ${fnName}`));
  }
  const requestId = `nc_${Date.now()}_${++nativeReqSeq}`;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (nativePendingRequests.has(requestId)) {
        nativePendingRequests.delete(requestId);
        const err = new Error(`Cloud request timed out (${fnName}).`);
        err.code = 'deadline-exceeded';
        reject(err);
      }
    }, 30000);
    nativePendingRequests.set(requestId, { resolve, reject, timer });
    try {
      native[fnName](requestId, ...args);
    } catch (err) {
      nativePendingRequests.delete(requestId);
      clearTimeout(timer);
      reject(err);
    }
  });
}

let firebaseApp = null;
let auth = null;
let db = null;
let initError = null;
let connectionTested = false;
let nativeCurrentUser = null;

let activeUid = '';
let activeUnsubscribers = [];
let activeGetCurrentState = () => ({});
let isApplyingRemoteSnapshot = false;
let initialLoadedCollections = new Set();
let serverConfirmedCollections = new Set();
let hasProfileLoaded = false;
let lastProfileSignature = '';
let lastProfileVersion = 0;
let profileExistsInCloud = false;
let migrationInFlight = false;

const cloudRegistry = {
  bookings: new Map(),
  customers: new Map(),
  drivers: new Map(),
  vehicles: new Map(),
  leads: new Map(),
  payments: new Map()
};

const syncStatus = {
  mode: 'local_only', // 'local_only' | 'connecting' | 'synced' | 'syncing' | 'offline' | 'error'
  uid: '',
  email: '',
  hasPendingWrites: false,
  isFromCache: false,
  lastSyncedAt: 0,
  lastError: '',
  migratedCount: 0,
  databaseId: getEffectiveDatabaseId(),
  transport: getNativeBridge() ? 'android_native' : 'web_sdk'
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

function getActiveUserObject() {
  if (getNativeBridge()) {
    if (nativeCurrentUser) return nativeCurrentUser;
    try {
      const raw = getNativeBridge().getCurrentUserJson();
      if (raw) {
        nativeCurrentUser = JSON.parse(raw);
        return nativeCurrentUser;
      }
    } catch (_) {}
    return null;
  }
  return auth ? auth.currentUser : null;
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

function ensureFirebaseInitialized() {
  const native = getNativeBridge();
  if (native) {
    syncStatus.transport = 'android_native';
    syncStatus.databaseId = getEffectiveDatabaseId();
    initError = null;
    return true;
  }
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
        WEB_FIRESTORE_DATABASE_ID
      );
    } catch (_) {
      db = getFirestore(firebaseApp, WEB_FIRESTORE_DATABASE_ID);
    }
    if (!connectionTested && typeof window !== 'undefined') {
      connectionTested = true;
      testConnection();
    }
    syncStatus.transport = 'web_sdk';
    syncStatus.databaseId = WEB_FIRESTORE_DATABASE_ID;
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
  COLLECTIONS.forEach(col => cloudRegistry[col].clear());
  initialLoadedCollections.clear();
  serverConfirmedCollections.clear();
  hasProfileLoaded = false;
  profileExistsInCloud = false;
  lastProfileSignature = '';
  lastProfileVersion = 0;
}

function stopRealtimeSync() {
  const native = getNativeBridge();
  if (native && typeof native.stopSync === 'function') {
    try { native.stopSync(); } catch (_) {}
  }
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

function handleIncomingCollectionSnapshot(colName, snapshotUid, docsList, fromCache, isPending) {
  if (!activeUid || (snapshotUid && snapshotUid !== activeUid)) return;
  if (!COLLECTIONS.includes(colName)) return;

  const core = getCore();
  const curState = activeGetCurrentState() || {};
  const existingLocalList = Array.isArray(curState[colName]) ? curState[colName] : [];
  const existingLocalMap = new Map(existingLocalList.map(item => [String(item.id), item]));

  const mappedRecords = [];
  const nextRegistry = new Map();

  docsList.forEach(entry => {
    const id = entry.id;
    const data = entry.data || {};
    const mapped = core.fromFirestoreDoc(
      colName,
      id,
      data,
      existingLocalMap.get(id) || null
    );
    mappedRecords.push(mapped);
    nextRegistry.set(id, {
      signature: core.canonicalSignature(colName, mapped),
      version: mapped.version || 1,
      clientUpdatedAtMs: mapped.clientUpdatedAtMs || mapped.updatedAt || 0
    });
  });

  mappedRecords.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));

  // Protect against empty cached snapshots or in-flight local migration wiping real local records
  const protectNonEmptyLocal = (mappedRecords.length === 0 && existingLocalList.length > 0 && (fromCache || migrationInFlight));

  if (!protectNonEmptyLocal) {
    cloudRegistry[colName] = nextRegistry;
    initialLoadedCollections.add(colName);
    if (!fromCache) {
      serverConfirmedCollections.add(colName);
    }
  } else {
    updateStatus({
      mode: navigator.onLine === false ? 'offline' : 'syncing',
      isFromCache: fromCache,
      hasPendingWrites: isPending
    });
    return;
  }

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

  if (typeof remoteDataCallback === 'function') {
    isApplyingRemoteSnapshot = true;
    try {
      remoteDataCallback({
        type: 'collection',
        collectionName: colName,
        records: mappedRecords,
        fromCache,
        hasPendingWrites: isPending
      });
    } finally {
      isApplyingRemoteSnapshot = false;
    }
  }
}

function handleIncomingProfileSnapshot(snapshotUid, exists, rawData, fromCache, isPending) {
  if (!activeUid || (snapshotUid && snapshotUid !== activeUid)) return;
  hasProfileLoaded = true;
  if (!exists || !rawData) {
    profileExistsInCloud = false;
    return;
  }
  profileExistsInCloud = true;
  const core = getCore();
  const curState = activeGetCurrentState() || {};
  const existingLogo = curState.companyRegistration && curState.companyRegistration.companyLogoDataUrl
    ? curState.companyRegistration.companyLogoDataUrl
    : '';
  const parsed = core.fromFirestoreWorkspaceProfile(rawData, existingLogo);
  lastProfileVersion = parsed.version || 1;
  const canonicalProfile = core.toFirestoreWorkspaceProfile(
    parsed.settings,
    parsed.companyRegistration,
    parsed.subscription,
    activeUid,
    lastProfileVersion,
    parsed.clientUpdatedAtMs
  );
  lastProfileSignature = profileSignature(canonicalProfile);

  if (typeof remoteDataCallback === 'function') {
    isApplyingRemoteSnapshot = true;
    try {
      remoteDataCallback({
        type: 'profile',
        profile: parsed,
        fromCache,
        hasPendingWrites: isPending
      });
    } finally {
      isApplyingRemoteSnapshot = false;
    }
  }
}

async function readCollectionDocs(uid, colName) {
  const native = getNativeBridge();
  if (native) {
    const res = await callNativeAsync('getCollection', colName);
    return Array.isArray(res.docs) ? res.docs : [];
  }
  const colPath = `users/${uid}/${colName}`;
  const colRef = collection(db, 'users', uid, colName);
  try {
    const snap = await getDocs(colRef);
    return snap.docs.map(d => ({ id: d.id, data: d.data() }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

async function readProfileDoc(uid) {
  const native = getNativeBridge();
  if (native) {
    const res = await callNativeAsync('getProfile');
    return { exists: Boolean(res.exists), data: res.data || null };
  }
  const profilePath = `users/${uid}/workspace/profile`;
  const profileRef = doc(db, 'users', uid, 'workspace', 'profile');
  try {
    const snap = await getDoc(profileRef);
    return { exists: snap.exists(), data: snap.exists() ? snap.data() : null };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, profilePath);
  }
}

async function writeCreateDoc(uid, colName, docId, payload) {
  const native = getNativeBridge();
  if (native) {
    return callNativeAsync('setDocument', colName, docId, JSON.stringify(payload));
  }
  const docPath = `users/${uid}/${colName}/${docId}`;
  const docRef = doc(db, 'users', uid, colName, docId);
  try {
    return await setDoc(docRef, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, docPath);
  }
}

async function writeUpdateDoc(uid, colName, docId, fullPayload) {
  const native = getNativeBridge();
  if (native) {
    return callNativeAsync('updateDocument', colName, docId, JSON.stringify(fullPayload));
  }
  const docPath = `users/${uid}/${colName}/${docId}`;
  const docRef = doc(db, 'users', uid, colName, docId);
  const updatePayload = { ...fullPayload, updatedAt: serverTimestamp() };
  delete updatePayload.userId;
  try {
    return await updateDoc(docRef, updatePayload);
  } catch (err) {
    if (err && (err.code === 'not-found' || String(err.message || '').includes('No document to update'))) {
      try {
        return await setDoc(docRef, {
          ...fullPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } catch (err2) {
        handleFirestoreError(err2, OperationType.CREATE, docPath);
      }
    }
    handleFirestoreError(err, OperationType.UPDATE, docPath);
  }
}

async function writeDeleteDoc(uid, colName, docId) {
  const native = getNativeBridge();
  if (native) {
    return callNativeAsync('deleteDocument', colName, docId);
  }
  const docPath = `users/${uid}/${colName}/${docId}`;
  const docRef = doc(db, 'users', uid, colName, docId);
  try {
    return await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
  }
}

async function writeProfileDoc(uid, payload, existsAlready) {
  const native = getNativeBridge();
  if (native) {
    return existsAlready
      ? callNativeAsync('updateProfile', JSON.stringify(payload))
      : callNativeAsync('setProfile', JSON.stringify(payload));
  }
  const profilePath = `users/${uid}/workspace/profile`;
  const profileRef = doc(db, 'users', uid, 'workspace', 'profile');
  if (!existsAlready) {
    try {
      return await setDoc(profileRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } catch (_) {
      const upd = { ...payload, updatedAt: serverTimestamp() };
      delete upd.userId;
      try {
        return await updateDoc(profileRef, upd);
      } catch (err2) {
        handleFirestoreError(err2, OperationType.WRITE, profilePath);
      }
    }
  }
  const upd = { ...payload, updatedAt: serverTimestamp() };
  delete upd.userId;
  try {
    return await updateDoc(profileRef, upd);
  } catch (err) {
    if (err && (err.code === 'not-found' || String(err.message || '').includes('No document to update'))) {
      try {
        return await setDoc(profileRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } catch (err2) {
        handleFirestoreError(err2, OperationType.CREATE, profilePath);
      }
    }
    handleFirestoreError(err, OperationType.UPDATE, profilePath);
  }
}

/**
 * Safely migrates pre-existing browser/WebView localStorage records into Cloud Firestore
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

  migrationInFlight = true;
  let uploadedCount = 0;

  try {
    updateStatus({ mode: 'syncing' });
    const nowMs = Date.now();

    for (const colName of COLLECTIONS) {
      const localList = Array.isArray(candidates[colName]) ? candidates[colName] : [];
      if (localList.length === 0) continue;

      const existingDocs = await readCollectionDocs(uid, colName);
      const cloudRecords = existingDocs.map(d =>
        core.fromFirestoreDoc(colName, d.id, d.data, null)
      );

      const { toCreate } = core.planSafeMigration(colName, localList, cloudRecords);
      for (const item of toCreate) {
        const payload = core.toCanonicalPayload(colName, item.record, uid, 1, nowMs);
        await writeCreateDoc(uid, colName, item.id, payload);
        cloudRegistry[colName].set(item.id, {
          signature: core.canonicalSignature(colName, item.record),
          version: 1,
          clientUpdatedAtMs: nowMs
        });
        uploadedCount++;
      }
    }

    const profileSnap = await readProfileDoc(uid);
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
      if (!profileSnap.exists) {
        await writeProfileDoc(uid, localProfilePayload, false);
        profileExistsInCloud = true;
        lastProfileVersion = 1;
        lastProfileSignature = profileSignature(localProfilePayload);
        uploadedCount++;
      } else {
        const cloudData = profileSnap.data || {};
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
            clientUpdatedAtMs: nowMs
          };
          delete merged.createdAt;
          delete merged.updatedAt;
          delete merged.userId;
          await writeProfileDoc(uid, merged, true);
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
    updateStatus({
      mode: navigator.onLine === false ? 'offline' : 'error',
      lastError: err?.message || 'Pending cloud migration will retry automatically.'
    });
    return uploadedCount;
  } finally {
    migrationInFlight = false;
  }
}

/**
 * Starts real-time snapshot listeners for ALL CRM modules + workspace profile
 * under /users/{uid}/ in the single production Firestore database.
 */
function startRealtimeSync(uid, email, options = {}) {
  if (!uid || !ensureFirebaseInitialized()) return false;
  activeGetCurrentState = options.getCurrentState || activeGetCurrentState;
  remoteDataCallback = options.onRemoteApply || remoteDataCallback;

  if (activeUid === uid && (activeUnsubscribers.length > 0 || getNativeBridge())) {
    if (getNativeBridge()) {
      getNativeBridge().startSync(uid);
    }
    return true;
  }

  stopRealtimeSync();
  activeUid = uid;

  updateStatus({
    mode: navigator.onLine === false ? 'offline' : 'connecting',
    uid,
    email: email || '',
    lastError: '',
    databaseId: getEffectiveDatabaseId(),
    transport: getNativeBridge() ? 'android_native' : 'web_sdk'
  });

  const native = getNativeBridge();
  if (native) {
    native.startSync(uid);
    return true;
  }

  COLLECTIONS.forEach(colName => {
    const colRef = collection(db, 'users', uid, colName);
    const unsub = onSnapshot(
      colRef,
      { includeMetadataChanges: true },
      (snapshot) => {
        const docsList = snapshot.docs.map(docSnap => ({
          id: docSnap.id,
          data: docSnap.data({ serverTimestamps: 'estimate' })
        }));
        handleIncomingCollectionSnapshot(
          colName,
          uid,
          docsList,
          snapshot.metadata.fromCache,
          snapshot.metadata.hasPendingWrites
        );
      },
      (error) => {
        updateStatus({
          mode: navigator.onLine === false ? 'offline' : 'error',
          lastError: error?.message || `Sync error on ${colName}`
        });
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/${colName}`);
      }
    );
    activeUnsubscribers.push(unsub);
  });

  const profileRef = doc(db, 'users', uid, 'workspace', 'profile');
  const profileUnsub = onSnapshot(
    profileRef,
    { includeMetadataChanges: true },
    (docSnap) => {
      handleIncomingProfileSnapshot(
        uid,
        docSnap.exists(),
        docSnap.exists() ? docSnap.data({ serverTimestamps: 'estimate' }) : null,
        docSnap.metadata.fromCache,
        docSnap.metadata.hasPendingWrites
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${uid}/workspace/profile`);
    }
  );
  activeUnsubscribers.push(profileUnsub);

  return true;
}

/**
 * Computes exact CREATE / UPDATE / DELETE diffs from UI state and saves them
 * immediately to Cloud Firestore. Never emits DELETE until a server-confirmed
 * snapshot has loaded and no local migration is in flight.
 */
async function syncStateDiff(currentState) {
  if (!activeUid || !ensureFirebaseInitialized() || isApplyingRemoteSnapshot) return;
  const uid = activeUid;
  const core = getCore();
  const nowMs = Date.now();
  let hadWrites = false;

  try {
    for (const colName of COLLECTIONS) {
      const canEmitDeletes =
        initialLoadedCollections.has(colName) &&
        serverConfirmedCollections.has(colName) &&
        !migrationInFlight;

      const currentList = Array.isArray(currentState[colName]) ? currentState[colName] : [];
      const diff = core.computeCollectionDiff(colName, cloudRegistry[colName], currentList);

      // CREATES
      for (const item of diff.creates) {
        hadWrites = true;
        const payload = core.toCanonicalPayload(colName, item.record, uid, 1, nowMs);
        const prevEntry = cloudRegistry[colName].get(item.id);
        cloudRegistry[colName].set(item.id, {
          signature: item.signature,
          version: 1,
          clientUpdatedAtMs: nowMs
        });
        if (item.record && item.record.id !== item.id) {
          item.record.id = item.id;
        }
        writeCreateDoc(uid, colName, item.id, payload)
          .then(() => {
            updateStatus({ mode: 'synced', hasPendingWrites: false, lastSyncedAt: Date.now(), lastError: '' });
          })
          .catch(err => {
            // Revert registry entry so the next save retries uploading this record
            if (prevEntry) cloudRegistry[colName].set(item.id, prevEntry);
            else cloudRegistry[colName].delete(item.id);
            updateStatus({ mode: 'error', lastError: err?.message || 'Cloud save failed' });
          });
      }

      // UPDATES
      for (const item of diff.updates) {
        hadWrites = true;
        const fullPayload = core.toCanonicalPayload(colName, item.record, uid, item.nextVersion, nowMs);
        const prevEntry = cloudRegistry[colName].get(item.id);
        cloudRegistry[colName].set(item.id, {
          signature: item.signature,
          version: item.nextVersion,
          clientUpdatedAtMs: nowMs
        });
        writeUpdateDoc(uid, colName, item.id, fullPayload)
          .then(() => {
            updateStatus({ mode: 'synced', hasPendingWrites: false, lastSyncedAt: Date.now(), lastError: '' });
          })
          .catch(err => {
            if (prevEntry) cloudRegistry[colName].set(item.id, prevEntry);
            updateStatus({ mode: 'error', lastError: err?.message || 'Cloud update failed' });
          });
      }

      // DELETES (strictly gated on server-confirmed snapshot & completed migration)
      if (canEmitDeletes) {
        for (const item of diff.deletes) {
          hadWrites = true;
          const prevEntry = cloudRegistry[colName].get(item.id);
          cloudRegistry[colName].delete(item.id);
          writeDeleteDoc(uid, colName, item.id)
            .then(() => {
              updateStatus({ mode: 'synced', hasPendingWrites: false, lastSyncedAt: Date.now(), lastError: '' });
            })
            .catch(err => {
              if (prevEntry) cloudRegistry[colName].set(item.id, prevEntry);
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
      const prevSig = lastProfileSignature;
      const prevVer = lastProfileVersion;
      const wasExisting = profileExistsInCloud;
      lastProfileSignature = nextProfileSig;
      lastProfileVersion = nextProfileVer;
      profileExistsInCloud = true;

      writeProfileDoc(uid, nextProfilePayload, wasExisting)
        .then(() => {
          updateStatus({ mode: 'synced', hasPendingWrites: false, lastSyncedAt: Date.now(), lastError: '' });
        })
        .catch(err => {
          lastProfileSignature = prevSig;
          lastProfileVersion = prevVer;
          profileExistsInCloud = wasExisting;
          updateStatus({ mode: 'error', lastError: err?.message || 'Profile cloud save failed' });
        });
    }

    if (hadWrites) {
      updateStatus({
        mode: navigator.onLine === false ? 'offline' : 'syncing',
        hasPendingWrites: true
      });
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
  const native = getNativeBridge();
  if (native) {
    const res = await callNativeAsync('signInWithGoogle');
    nativeCurrentUser = res.user || null;
    return nativeCurrentUser;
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

async function signInWithEmail(email, password) {
  if (!ensureFirebaseInitialized()) {
    throw new Error(initError?.message || 'Cloud database service could not initialize.');
  }
  const native = getNativeBridge();
  if (native) {
    const res = await callNativeAsync('signInWithEmail', String(email || '').trim(), String(password || ''));
    nativeCurrentUser = res.user || null;
    return nativeCurrentUser;
  }
  const result = await signInWithEmailAndPassword(auth, String(email || '').trim(), String(password || ''));
  return result.user;
}

async function registerWithEmail(email, password) {
  if (!ensureFirebaseInitialized()) {
    throw new Error(initError?.message || 'Cloud database service could not initialize.');
  }
  const native = getNativeBridge();
  if (native) {
    const res = await callNativeAsync('registerWithEmail', String(email || '').trim(), String(password || ''));
    nativeCurrentUser = res.user || null;
    return nativeCurrentUser;
  }
  const result = await createUserWithEmailAndPassword(auth, String(email || '').trim(), String(password || ''));
  return result.user;
}

async function sendCloudPasswordReset(email) {
  if (!ensureFirebaseInitialized()) {
    throw new Error(initError?.message || 'Cloud database service could not initialize.');
  }
  const native = getNativeBridge();
  if (native) {
    await callNativeAsync('sendPasswordReset', String(email || '').trim());
    return true;
  }
  await sendPasswordResetEmail(auth, String(email || '').trim());
  return true;
}

async function signOutCloud() {
  stopRealtimeSync();
  const native = getNativeBridge();
  if (native) {
    nativeCurrentUser = null;
    try { await callNativeAsync('signOut'); } catch (_) {}
    return;
  }
  if (auth) {
    try { await firebaseSignOut(auth); } catch (_) {}
  }
}

function initAuthObserver(onUserChanged, onRemoteApply) {
  authStateCallback = onUserChanged;
  remoteDataCallback = onRemoteApply;
  if (!ensureFirebaseInitialized()) return;

  const native = getNativeBridge();
  if (native) {
    const existingUser = getActiveUserObject();
    if (existingUser && existingUser.uid && typeof authStateCallback === 'function') {
      authStateCallback(existingUser);
    }
  } else {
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
  }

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
  get FIRESTORE_DATABASE_ID() {
    return getEffectiveDatabaseId();
  },
  isNativeAndroid: () => Boolean(getNativeBridge()),
  isReady: () => ensureFirebaseInitialized(),
  initAuthObserver,
  signInWithGoogle,
  signInWithEmail,
  registerWithEmail,
  sendCloudPasswordReset,
  signOutCloud,
  startRealtimeSync,
  stopRealtimeSync,
  migrateLocalDataToCloud,
  syncStateDiff,
  getCurrentUser: () => getActiveUserObject(),
  getStatus: () => ({ ...syncStatus }),
  onStatusChange: (fn) => {
    if (typeof fn === 'function') statusListeners.push(fn);
  }
};

window.dispatchEvent(new CustomEvent('fleetcrm-cloud-sync-ready'));
