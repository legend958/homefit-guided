export interface StorageAdapter {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
}

const memory = new Map<string, string>();
const DB_NAME = "homefit-guided";
const STORE_NAME = "kv";
const DB_VERSION = 1;

function hasLocalStorage() {
  try {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
}

function hasIndexedDB() {
  try {
    return typeof indexedDB !== "undefined";
  } catch {
    return false;
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB get failed"));
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error("IndexedDB set failed"));
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  });
}

async function idbRemove(key: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error("IndexedDB delete failed"));
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  });
}

const localStorageAdapter: StorageAdapter = {
  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = hasLocalStorage() ? window.localStorage.getItem(key) : memory.get(key) ?? null;
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },
  async set<T>(key: string, value: T): Promise<void> {
    const raw = JSON.stringify(value);
    if (hasLocalStorage()) {
      window.localStorage.setItem(key, raw);
    } else {
      memory.set(key, raw);
    }
  },
  async remove(key: string): Promise<void> {
    if (hasLocalStorage()) {
      window.localStorage.removeItem(key);
    } else {
      memory.delete(key);
    }
  },
};

export const browserStorage: StorageAdapter = {
  async get<T>(key: string): Promise<T | null> {
    if (hasIndexedDB()) {
      try {
        const v = await idbGet<T>(key);
        if (v !== null && v !== undefined) return v;
        // fallback read for previously stored localStorage values
        return await localStorageAdapter.get<T>(key);
      } catch {
        return localStorageAdapter.get<T>(key);
      }
    }
    return localStorageAdapter.get<T>(key);
  },
  async set<T>(key: string, value: T): Promise<void> {
    if (hasIndexedDB()) {
      try {
        await idbSet(key, value);
        return;
      } catch {
        // fallback
      }
    }
    await localStorageAdapter.set(key, value);
  },
  async remove(key: string): Promise<void> {
    if (hasIndexedDB()) {
      try {
        await idbRemove(key);
      } catch {
        // ignore and also clear fallback
      }
    }
    await localStorageAdapter.remove(key);
  },
};

export function createMemoryStorage(seed?: Record<string, unknown>): StorageAdapter {
  const store = new Map<string, string>(Object.entries(seed ?? {}).map(([k, v]) => [k, JSON.stringify(v)]));
  return {
    async get<T>(key: string) {
      const raw = store.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    },
    async set<T>(key: string, value: T) {
      store.set(key, JSON.stringify(value));
    },
    async remove(key: string) {
      store.delete(key);
    },
  };
}
