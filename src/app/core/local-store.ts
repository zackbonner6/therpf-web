/**
 * Minimal on-device IndexedDB wrapper for check-ins and a local profile.
 * Never holds chat messages. Survives refreshes but NOT cleared browser data
 * or a different device, which is why exportAllData() exists.
 */
export interface Checkin {
  date: string; // YYYY-MM-DD, one per day (the key)
  mood: string;
  note: string;
  honestyLevel: number | null;
  createdAt: number;
}

const DB_NAME = 'therpf';
const DB_VERSION = 1;
const CHECKINS_STORE = 'checkins';
const PROFILE_STORE = 'profile';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(CHECKINS_STORE)) {
        db.createObjectStore(CHECKINS_STORE, { keyPath: 'date' });
      }
      if (!db.objectStoreNames.contains(PROFILE_STORE)) {
        db.createObjectStore(PROFILE_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

function req<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Newest first. */
export async function getAllCheckins(): Promise<Checkin[]> {
  const db = await openDb();
  const tx = db.transaction(CHECKINS_STORE, 'readonly');
  const records = await req<Checkin[]>(tx.objectStore(CHECKINS_STORE).getAll());
  return records.sort((a, b) => (a.date < b.date ? 1 : -1));
}

/** Upserts one check-in per calendar day. */
export async function putCheckin(record: Checkin): Promise<Checkin> {
  const db = await openDb();
  const tx = db.transaction(CHECKINS_STORE, 'readwrite');
  tx.objectStore(CHECKINS_STORE).put(record);
  await txDone(tx);
  return record;
}

export async function getProfile(): Promise<Record<string, unknown> | null> {
  const db = await openDb();
  const tx = db.transaction(PROFILE_STORE, 'readonly');
  const record = await req<Record<string, unknown> | undefined>(tx.objectStore(PROFILE_STORE).get('me'));
  return record ?? null;
}

export async function putProfile(profile: Record<string, unknown>): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(PROFILE_STORE, 'readwrite');
  tx.objectStore(PROFILE_STORE).put({ ...profile, id: 'me' });
  await txDone(tx);
}

/** Everything this device knows, for the "Export Journal" backup. */
export async function exportAllData() {
  const [checkins, profile] = await Promise.all([getAllCheckins(), getProfile()]);
  return { exportedAt: new Date().toISOString(), profile, checkins };
}
