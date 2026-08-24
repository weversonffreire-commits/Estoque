import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  onSnapshot,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, firestoreDbName } from '../lib/firebase';
import { InventorySession, User } from '../types';

const STORAGE_KEYS = {
  CURRENT_USER: 'bgst_current_user',
  REGISTERED_OPERATORS: 'bgst_registered_operators',
  ACTIVE_SESSION_ID: 'bgst_active_session_id',
  LEGACY_CURRENT_SESSION: 'bgst_active_inventory_session',
  LEGACY_SAVED_SESSIONS: 'bgst_saved_sessions_list',
  SOUND_ENABLED: 'bgst_sound_enabled',
};

// Default system users list (cleared as requested)
export const DEFAULT_USERS: User[] = [];

// In-memory cache for instant synchronous 0ms access
let memoryActiveSession: InventorySession | null = null;
let memorySavedSessions: InventorySession[] = [];
let memoryUser: User | null = null;
let memoryOperators: User[] = [];
let memorySoundEnabled: boolean = true;
let isDbInitialized = false;

// Sync status listeners
type SyncStatus = 'connected' | 'syncing' | 'synced' | 'offline' | 'error';
let currentSyncStatus: SyncStatus = isFirebaseConfigured ? 'connected' : 'offline';
const syncListeners = new Set<(status: SyncStatus) => void>();

export function getSyncStatus(): SyncStatus {
  return currentSyncStatus;
}

export function subscribeSyncStatus(listener: (status: SyncStatus) => void): () => void {
  syncListeners.add(listener);
  listener(currentSyncStatus);
  return () => syncListeners.delete(listener);
}

function updateSyncStatus(status: SyncStatus) {
  currentSyncStatus = status;
  syncListeners.forEach((fn) => fn(status));
}

// -------------------------------------------------------------
// IndexedDB Engine (Local fast cache & offline fallback)
// -------------------------------------------------------------
const DB_NAME = 'BGST_INVENTORY_STORE_V2';
const DB_VERSION = 1;
const STORE_SESSIONS = 'inventory_sessions';
const STORE_APP_STATE = 'app_state';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported in this environment.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const idb = (event.target as IDBOpenDBRequest).result;
      if (!idb.objectStoreNames.contains(STORE_SESSIONS)) {
        idb.createObjectStore(STORE_SESSIONS, { keyPath: 'id' });
      }
      if (!idb.objectStoreNames.contains(STORE_APP_STATE)) {
        idb.createObjectStore(STORE_APP_STATE, { keyPath: 'key' });
      }
    };

    request.onsuccess = (event) => {
      resolve((event.target as IDBOpenDBRequest).result);
    };

    request.onerror = (event) => {
      reject((event.target as IDBOpenDBRequest).error);
    };
  });
}

async function idbPut(storeName: string, value: unknown): Promise<void> {
  try {
    const idb = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = idb.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put(value);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn('[IDB] Write failed:', err);
  }
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  try {
    const idb = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = idb.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result as T[]);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn('[IDB] GetAll failed:', err);
    return [];
  }
}

async function idbGet<T>(storeName: string, key: IDBValidKey): Promise<T | null> {
  try {
    const idb = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = idb.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(key);
      request.onsuccess = () => resolve((request.result as T) || null);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn('[IDB] Get failed:', err);
    return null;
  }
}

async function idbDelete(storeName: string, key: IDBValidKey): Promise<void> {
  try {
    const idb = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = idb.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn('[IDB] Delete failed:', err);
  }
}

async function idbClearStore(storeName: string): Promise<void> {
  try {
    const idb = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = idb.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn('[IDB] Clear failed:', err);
  }
}

function cleanupLegacyLocalStorage() {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(STORAGE_KEYS.LEGACY_SAVED_SESSIONS);
    localStorage.removeItem(STORAGE_KEYS.LEGACY_CURRENT_SESSION);
  } catch {
    // ignore
  }
}

// -------------------------------------------------------------
// Firestore Helpers & Sanitization
// -------------------------------------------------------------
function sanitizeForFirestore(obj: any): any {
  if (obj === undefined) return null;
  if (obj === null) return null;
  if (typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(sanitizeForFirestore);
  }
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      result[key] = sanitizeForFirestore(value);
    } else {
      result[key] = null;
    }
  }
  return result;
}

// -------------------------------------------------------------
// Synchronous initialization from localStorage
// -------------------------------------------------------------
function initializeSyncCache() {
  if (typeof window === 'undefined') return;
  try {
    const userRaw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (userRaw) {
      memoryUser = JSON.parse(userRaw);
    }

    const soundRaw = localStorage.getItem(STORAGE_KEYS.SOUND_ENABLED);
    if (soundRaw !== null) {
      memorySoundEnabled = soundRaw === 'true';
    }
  } catch (e) {
    console.warn('[Storage] Sync cache init fallback:', e);
  }
}

initializeSyncCache();

// -------------------------------------------------------------
// Asynchronous DB hydration & Real-time Firestore Sync
// -------------------------------------------------------------
export async function initializeStorage(): Promise<{
  activeSession: InventorySession | null;
  savedSessions: InventorySession[];
  user: User | null;
}> {
  if (isDbInitialized) {
    return {
      activeSession: memoryActiveSession,
      savedSessions: memorySavedSessions,
      user: memoryUser,
    };
  }

  try {
    // 1. Try to load from Firebase Firestore first if connected
    if (isFirebaseConfigured) {
      try {
        updateSyncStatus('syncing');
        const snap = await getDocs(collection(db, 'sessions'));
        const firestoreSessions: InventorySession[] = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data() as InventorySession;
          if (data && data.id) {
            firestoreSessions.push(data);
          }
        });

        if (firestoreSessions.length > 0) {
          memorySavedSessions = firestoreSessions.sort(
            (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
          );

          // Get active session pointer from Firestore
          const activeDoc = await getDoc(doc(db, 'app_state', 'active_session'));
          if (activeDoc.exists()) {
            const activeId = activeDoc.data()?.value;
            const found = memorySavedSessions.find((s) => s.id === activeId);
            if (found) memoryActiveSession = found;
          }
          if (!memoryActiveSession && memorySavedSessions.length > 0) {
            memoryActiveSession = memorySavedSessions[0];
          }

          // Cache all into IndexedDB
          for (const s of memorySavedSessions) {
            idbPut(STORE_SESSIONS, s).catch(console.warn);
          }
          if (memoryActiveSession) {
            idbPut(STORE_APP_STATE, { key: 'active_session_id', value: memoryActiveSession.id }).catch(console.warn);
          }

          updateSyncStatus('synced');
          isDbInitialized = true;
          return {
            activeSession: memoryActiveSession,
            savedSessions: memorySavedSessions,
            user: memoryUser,
          };
        } else {
          // Cloud database is clean/empty (0 sessions)
          memorySavedSessions = [];
          memoryActiveSession = null;
          await idbClearStore(STORE_SESSIONS);
          await idbClearStore(STORE_APP_STATE);
          cleanupLegacyLocalStorage();
          updateSyncStatus('synced');
          isDbInitialized = true;
          return {
            activeSession: null,
            savedSessions: [],
            user: memoryUser,
          };
        }
      } catch (firestoreErr) {
        console.warn('[Storage] Firestore initial load warning:', firestoreErr);
      }
    }

    // 2. Fallback to IndexedDB
    const allSessions = await idbGetAll<InventorySession>(STORE_SESSIONS);
    if (allSessions && allSessions.length > 0) {
      memorySavedSessions = allSessions.sort(
        (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
      );

      const activeState = await idbGet<{ key: string; value: string }>(STORE_APP_STATE, 'active_session_id');
      if (activeState && activeState.value) {
        const found = allSessions.find((s) => s.id === activeState.value);
        if (found) {
          memoryActiveSession = found;
        }
      }
      if (!memoryActiveSession && memorySavedSessions.length > 0) {
        memoryActiveSession = memorySavedSessions[0];
      }
    }

    cleanupLegacyLocalStorage();
    isDbInitialized = true;
    updateSyncStatus(isFirebaseConfigured ? 'synced' : 'offline');
  } catch (err) {
    console.warn('[Storage] DB hydration failed, continuing with memory cache:', err);
  }

  return {
    activeSession: memoryActiveSession,
    savedSessions: memorySavedSessions,
    user: memoryUser,
  };
}

// -------------------------------------------------------------
// Real-time Firestore Listener
// -------------------------------------------------------------
export function subscribeToFirebaseSessions(
  onSessionsUpdated: (sessions: InventorySession[]) => void
): Unsubscribe | null {
  if (!isFirebaseConfigured) return null;

  try {
    return onSnapshot(
      collection(db, 'sessions'),
      (snapshot) => {
        const remoteSessions: InventorySession[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as InventorySession;
          if (data && data.id) {
            remoteSessions.push(data);
          }
        });

        const sorted = remoteSessions.sort(
          (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
        );

        memorySavedSessions = sorted;
        if (memoryActiveSession) {
          const updatedActive = sorted.find((s) => s.id === memoryActiveSession?.id);
          if (updatedActive) {
            memoryActiveSession = updatedActive;
          }
        }
        updateSyncStatus('synced');
        onSessionsUpdated(sorted);
      },
      (error) => {
        console.warn('[Firebase] Firestore onSnapshot error:', error);
        updateSyncStatus('error');
      }
    );
  } catch (e) {
    console.warn('[Firebase] Failed to bind onSnapshot:', e);
    return null;
  }
}

// -------------------------------------------------------------
// Public Storage API
// -------------------------------------------------------------

// -------------------------------------------------------------
// Operators Management (Dynamic Custom Operators)
// -------------------------------------------------------------
export function getStoredOperators(): User[] {
  if (memoryOperators.length > 0) return memoryOperators;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REGISTERED_OPERATORS);
    if (raw) {
      memoryOperators = JSON.parse(raw);
      return memoryOperators;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveStoredOperator(operator: User): void {
  const current = getStoredOperators();
  const existingIdx = current.findIndex((u) => u.id === operator.id);
  let updated: User[];
  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = operator;
  } else {
    updated = [...current, operator];
  }
  memoryOperators = updated;
  try {
    localStorage.setItem(STORAGE_KEYS.REGISTERED_OPERATORS, JSON.stringify(updated));
  } catch (e) {
    console.warn('[Storage] Failed to persist operator:', e);
  }
}

export function deleteStoredOperator(operatorId: string): void {
  const current = getStoredOperators();
  const updated = current.filter((u) => u.id !== operatorId);
  memoryOperators = updated;
  try {
    localStorage.setItem(STORAGE_KEYS.REGISTERED_OPERATORS, JSON.stringify(updated));
  } catch (e) {
    console.warn('[Storage] Failed to delete operator:', e);
  }
  if (memoryUser?.id === operatorId) {
    setStoredUser(null);
  }
}

export function clearAllOperators(): void {
  memoryOperators = [];
  memoryUser = null;
  try {
    localStorage.removeItem(STORAGE_KEYS.REGISTERED_OPERATORS);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  } catch (e) {
    console.warn('[Storage] Failed to clear operators:', e);
  }
}

export function getStoredUser(): User | null {
  if (memoryUser) return memoryUser;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (!raw) return null;
    memoryUser = JSON.parse(raw);
    return memoryUser;
  } catch {
    return null;
  }
}

export function setStoredUser(user: User | null): void {
  memoryUser = user;
  try {
    if (!user) {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    } else {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
      saveStoredOperator(user);
    }
  } catch (err) {
    console.warn('[Storage] Failed to save user to localStorage:', err);
  }
}

export function getActiveSession(): InventorySession | null {
  return memoryActiveSession;
}

let idbSaveDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let firestoreDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let pendingSessionToSave: InventorySession | null = null;

async function syncSessionToFirestore(session: InventorySession) {
  if (!isFirebaseConfigured) return;
  try {
    updateSyncStatus('syncing');
    const sanitized = sanitizeForFirestore(session);
    await setDoc(doc(db, 'sessions', session.id), sanitized);
    await setDoc(doc(db, 'app_state', 'active_session'), {
      key: 'active_session_id',
      value: session.id,
      updatedAt: new Date().toISOString(),
    });
    updateSyncStatus('synced');
  } catch (err) {
    console.warn('[Firestore] Sync session failed:', err);
    updateSyncStatus('error');
  }
}

function flushSave() {
  if (!pendingSessionToSave) return;
  const sessionToSave = pendingSessionToSave;
  pendingSessionToSave = null;
  if (idbSaveDebounceTimer) {
    clearTimeout(idbSaveDebounceTimer);
    idbSaveDebounceTimer = null;
  }

  idbPut(STORE_SESSIONS, sessionToSave).catch((err) => {
    console.warn('[IDB] Failed to save session:', err);
  });

  idbPut(STORE_APP_STATE, { key: 'active_session_id', value: sessionToSave.id }).catch((err) => {
    console.warn('[IDB] Failed to update active session state:', err);
  });

  syncSessionToFirestore(sessionToSave);
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    flushSave();
  });
}

export function saveActiveSession(session: InventorySession | null): void {
  try {
    if (!session) {
      memoryActiveSession = null;
      pendingSessionToSave = null;
      if (idbSaveDebounceTimer) {
        clearTimeout(idbSaveDebounceTimer);
        idbSaveDebounceTimer = null;
      }
      idbPut(STORE_APP_STATE, { key: 'active_session_id', value: null }).catch(console.warn);
      try {
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION_ID);
      } catch {
        // ignore
      }
      if (isFirebaseConfigured) {
        setDoc(doc(db, 'app_state', 'active_session'), {
          key: 'active_session_id',
          value: null,
          updatedAt: new Date().toISOString(),
        }).catch(console.warn);
      }
      return;
    }

    const updated: InventorySession = {
      ...session,
      updatedAt: new Date().toISOString(),
    };

    // 1. Update In-Memory Cache immediately (0ms synchronous latency)
    memoryActiveSession = updated;

    const existingIdx = memorySavedSessions.findIndex((s) => s.id === session.id);
    if (existingIdx >= 0) {
      memorySavedSessions[existingIdx] = updated;
    } else {
      memorySavedSessions.unshift(updated);
    }

    // 2. Debounce Persist to IndexedDB & Firestore
    pendingSessionToSave = updated;
    if (idbSaveDebounceTimer) {
      clearTimeout(idbSaveDebounceTimer);
    }
    idbSaveDebounceTimer = setTimeout(() => {
      flushSave();
    }, 250);

    // 3. Safe lightweight pointer in localStorage
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION_ID, updated.id);
      cleanupLegacyLocalStorage();
    } catch {
      // ignore
    }
  } catch (err) {
    console.error('Failed to save session to storage', err);
  }
}

export function getSavedSessionsList(): InventorySession[] {
  return memorySavedSessions;
}

export async function deleteSavedSession(sessionId: string): Promise<void> {
  try {
    memorySavedSessions = memorySavedSessions.filter((s) => s.id !== sessionId);
    if (memoryActiveSession?.id === sessionId) {
      memoryActiveSession = memorySavedSessions[0] || null;
    }

    // Delete locally
    await idbDelete(STORE_SESSIONS, sessionId);
    if (memoryActiveSession) {
      await idbPut(STORE_APP_STATE, { key: 'active_session_id', value: memoryActiveSession.id });
    } else {
      await idbPut(STORE_APP_STATE, { key: 'active_session_id', value: null });
    }

    // Delete in Firestore
    if (isFirebaseConfigured) {
      updateSyncStatus('syncing');
      await deleteDoc(doc(db, 'sessions', sessionId));
      if (memoryActiveSession) {
        await setDoc(doc(db, 'app_state', 'active_session'), {
          key: 'active_session_id',
          value: memoryActiveSession.id,
          updatedAt: new Date().toISOString(),
        });
      }
      updateSyncStatus('synced');
    }
  } catch (err) {
    console.error('Failed to delete saved session', err);
    updateSyncStatus('error');
  }
}

// -------------------------------------------------------------
// Clear ENTIRE Database (Local + Remote Firestore)
// -------------------------------------------------------------
export async function clearAllDatabase(): Promise<void> {
  try {
    updateSyncStatus('syncing');

    // 1. Clear Memory State
    memoryActiveSession = null;
    memorySavedSessions = [];
    pendingSessionToSave = null;
    if (idbSaveDebounceTimer) {
      clearTimeout(idbSaveDebounceTimer);
      idbSaveDebounceTimer = null;
    }
    if (firestoreDebounceTimer) {
      clearTimeout(firestoreDebounceTimer);
      firestoreDebounceTimer = null;
    }

    // 2. Clear IndexedDB
    await idbClearStore(STORE_SESSIONS);
    await idbClearStore(STORE_APP_STATE);

    // 3. Clear LocalStorage keys
    try {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION_ID);
      localStorage.removeItem(STORAGE_KEYS.LEGACY_CURRENT_SESSION);
      localStorage.removeItem(STORAGE_KEYS.LEGACY_SAVED_SESSIONS);
    } catch {
      // ignore
    }

    // 4. Clear Firestore documents
    if (isFirebaseConfigured) {
      const snap = await getDocs(collection(db, 'sessions'));
      const batch = writeBatch(db);
      snap.forEach((docSnap) => {
        batch.delete(docSnap.ref);
      });
      const appStateSnap = await getDocs(collection(db, 'app_state'));
      appStateSnap.forEach((docSnap) => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();
    }

    updateSyncStatus('synced');
  } catch (err) {
    console.error('[Storage] Error clearing all database:', err);
    updateSyncStatus('error');
    throw err;
  }
}

export function getSoundPreference(): boolean {
  return memorySoundEnabled;
}

export function setSoundPreference(enabled: boolean): void {
  memorySoundEnabled = enabled;
  try {
    localStorage.setItem(STORAGE_KEYS.SOUND_ENABLED, String(enabled));
  } catch (err) {
    console.warn('[Storage] Failed to save sound pref to localStorage:', err);
  }
}
