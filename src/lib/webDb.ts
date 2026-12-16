/**
 * Thin Promise wrapper around browser IndexedDB for Chirkut Web / PWA.
 */

const DB_NAME = 'chirkut-web-db';
const DB_VERSION = 1;
export const NOTES_STORE = 'notes';
export const META_STORE = 'meta';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is unavailable in this environment.'));
  }

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(NOTES_STORE)) {
        db.createObjectStore(NOTES_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB'));
    };
  });

  return dbPromise;
}

function runRequest<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

function waitForTransaction(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

export async function getAllNotes<T>(): Promise<T[]> {
  const db = await openDb();
  const tx = db.transaction(NOTES_STORE, 'readonly');
  const store = tx.objectStore(NOTES_STORE);
  const rows = await runRequest(store.getAll() as IDBRequest<T[]>);
  await waitForTransaction(tx);
  return rows;
}

export async function getNoteById<T>(id: string): Promise<T | null> {
  const db = await openDb();
  const tx = db.transaction(NOTES_STORE, 'readonly');
  const store = tx.objectStore(NOTES_STORE);
  const row = await runRequest(store.get(id) as IDBRequest<T | undefined>);
  await waitForTransaction(tx);
  return row ?? null;
}

export async function putNote<T extends { id: string }>(record: T): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(NOTES_STORE, 'readwrite');
  tx.objectStore(NOTES_STORE).put(record);
  await waitForTransaction(tx);
}

export async function deleteNoteById(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(NOTES_STORE, 'readwrite');
  tx.objectStore(NOTES_STORE).delete(id);
  await waitForTransaction(tx);
}

interface MetaEntry<T> {
  key: string;
  value: T;
}

export async function getMeta<T>(key: string): Promise<T | null> {
  const db = await openDb();
  const tx = db.transaction(META_STORE, 'readonly');
  const entry = await runRequest(
    tx.objectStore(META_STORE).get(key) as IDBRequest<MetaEntry<T> | undefined>
  );
  await waitForTransaction(tx);
  return entry ? entry.value : null;
}

export async function putMeta<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(META_STORE, 'readwrite');
  tx.objectStore(META_STORE).put({ key, value } satisfies MetaEntry<T>);
  await waitForTransaction(tx);
}

export async function clearAll(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([NOTES_STORE, META_STORE], 'readwrite');
  tx.objectStore(NOTES_STORE).clear();
  tx.objectStore(META_STORE).clear();
  await waitForTransaction(tx);
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (
      typeof navigator === 'undefined' ||
      !navigator.storage ||
      typeof navigator.storage.persist !== 'function'
    ) {
      return false;
    }
    const already = await navigator.storage.persisted?.();
    if (already) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function isStoragePersisted(): Promise<boolean> {
  try {
    if (
      typeof navigator === 'undefined' ||
      !navigator.storage ||
      typeof navigator.storage.persisted !== 'function'
    ) {
      return false;
    }
    return await navigator.storage.persisted();
  } catch {
    return false;
  }
}
