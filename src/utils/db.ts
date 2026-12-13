import { AppState } from '../types';

const DB_NAME = 'kassa_local_db';
const DB_VERSION = 1;
const STORE_NAME = 'kv';
const STATE_KEY = 'app_state';
const LEGACY_LS_KEY = 'kassa_app_v1';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadAppState(): Promise<Partial<AppState> | null> {
  try {
    const db = await openDB();
    const fromIdb = await new Promise<Partial<AppState> | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(STATE_KEY);
      req.onsuccess = () => resolve((req.result as Partial<AppState>) || null);
      req.onerror = () => reject(req.error);
    });
    if (fromIdb) return fromIdb;

    // Автоматическая миграция со старого localStorage
    const legacy = localStorage.getItem(LEGACY_LS_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy) as Partial<AppState>;
      await saveAppState(parsed as AppState);
      return parsed;
    }
    return null;
  } catch {
    try {
      const legacy = localStorage.getItem(LEGACY_LS_KEY);
      return legacy ? (JSON.parse(legacy) as Partial<AppState>) : null;
    } catch {
      return null;
    }
  }
}

export async function saveAppState(state: AppState): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(state, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(LEGACY_LS_KEY, JSON.stringify(state));
    } catch {
      // ignore quota error
    }
  }
}

export async function clearAppState(): Promise<void> {
  try {
    localStorage.removeItem(LEGACY_LS_KEY);
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function getStorageStats(): Promise<{ usedMB: string; quotaMB: string } | null> {
  if (!navigator.storage?.estimate) return null;
  try {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    return {
      usedMB: (usage / (1024 * 1024)).toFixed(2),
      quotaMB: Math.round(quota / (1024 * 1024)).toLocaleString('ru-RU'),
    };
  } catch {
    return null;
  }
}
