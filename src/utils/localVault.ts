import { PrivateTransformationPhoto } from '../types/muscleDrive';

const DB_NAME = 'apexfit_local_vault_v1';
const DB_VERSION = 1;
const STORE_PHOTOS = 'transformation_photos';
const STORE_AUDIO = 'reminder_audio';

const LS_PHOTOS_PREFIX = 'apexfit_vault_photos_';
const LS_AUDIO_META_PREFIX = 'apexfit_vault_audio_meta_';

export interface StoredCustomAudio {
  key: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  updatedAt: string;
}

function openVaultDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
          db.createObjectStore(STORE_PHOTOS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_AUDIO)) {
          db.createObjectStore(STORE_AUDIO, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readLocalPhotosFallback(uid: string): PrivateTransformationPhoto[] {
  try {
    const raw = localStorage.getItem(`${LS_PHOTOS_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PrivateTransformationPhoto[]) : [];
  } catch {
    return [];
  }
}

function writeLocalPhotosFallback(uid: string, photos: PrivateTransformationPhoto[]): void {
  try {
    localStorage.setItem(`${LS_PHOTOS_PREFIX}${uid}`, JSON.stringify(photos));
  } catch {
    // Storage quota full — ignore gracefully
  }
}

export async function loadPrivatePhotos(uid: string): Promise<PrivateTransformationPhoto[]> {
  const db = await openVaultDb();
  if (!db) return readLocalPhotosFallback(uid);

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PHOTOS, 'readonly');
      const store = tx.objectStore(STORE_PHOTOS);
      const req = store.getAll();
      req.onsuccess = () => {
        const all = (req.result || []) as Array<PrivateTransformationPhoto & { uid?: string }>;
        const mine = all.filter((item) => item.uid === uid || item.id.startsWith(`${uid}_`));
        mine.sort((a, b) => a.takenAt.localeCompare(b.takenAt));
        resolve(mine.map(({ id, label, takenAt, localDataUrl }) => ({ id, label, takenAt, localDataUrl })));
      };
      req.onerror = () => resolve(readLocalPhotosFallback(uid));
    } catch {
      resolve(readLocalPhotosFallback(uid));
    }
  });
}

export async function savePrivatePhoto(
  uid: string,
  label: 'day1' | 'current',
  localDataUrl: string
): Promise<PrivateTransformationPhoto> {
  const photo: PrivateTransformationPhoto = {
    id: `${uid}_${label}`,
    label,
    takenAt: new Date().toISOString(),
    localDataUrl,
  };
  const db = await openVaultDb();
  if (!db) {
    const existing = readLocalPhotosFallback(uid).filter((p) => p.label !== label);
    writeLocalPhotosFallback(uid, [...existing, photo]);
    return photo;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PHOTOS, 'readwrite');
      const store = tx.objectStore(STORE_PHOTOS);
      store.put({ ...photo, uid });
      tx.oncomplete = () => resolve(photo);
      tx.onerror = () => {
        const existing = readLocalPhotosFallback(uid).filter((p) => p.label !== label);
        writeLocalPhotosFallback(uid, [...existing, photo]);
        resolve(photo);
      };
    } catch {
      const existing = readLocalPhotosFallback(uid).filter((p) => p.label !== label);
      writeLocalPhotosFallback(uid, [...existing, photo]);
      resolve(photo);
    }
  });
}

export async function deletePrivatePhoto(uid: string, label: 'day1' | 'current'): Promise<void> {
  const id = `${uid}_${label}`;
  const db = await openVaultDb();
  if (!db) {
    const existing = readLocalPhotosFallback(uid).filter((p) => p.label !== label);
    writeLocalPhotosFallback(uid, existing);
    return;
  }
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_PHOTOS, 'readwrite');
      tx.objectStore(STORE_PHOTOS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function saveCustomAlarmAudio(
  uid: string,
  file: File
): Promise<StoredCustomAudio> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read audio file.'));
    reader.readAsDataURL(file);
  });

  const record: StoredCustomAudio = {
    key: `${uid}_alarm`,
    name: file.name.slice(0, 80),
    mimeType: file.type || 'audio/mpeg',
    dataUrl,
    updatedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(
      `${LS_AUDIO_META_PREFIX}${uid}`,
      JSON.stringify({ name: record.name, updatedAt: record.updatedAt })
    );
  } catch {
    // ignore
  }

  const db = await openVaultDb();
  if (!db) {
    throw new Error('Local audio storage is unavailable on this browser.');
  }

  await new Promise<void>((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_AUDIO, 'readwrite');
      tx.objectStore(STORE_AUDIO).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error('Could not save audio file locally.'));
    } catch {
      reject(new Error('Could not save audio file locally.'));
    }
  });

  return record;
}

export async function loadCustomAlarmAudio(uid: string): Promise<StoredCustomAudio | null> {
  const db = await openVaultDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const req = tx.objectStore(STORE_AUDIO).get(`${uid}_alarm`);
      req.onsuccess = () => resolve((req.result as StoredCustomAudio) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteCustomAlarmAudio(uid: string): Promise<void> {
  try {
    localStorage.removeItem(`${LS_AUDIO_META_PREFIX}${uid}`);
  } catch {
    // ignore
  }
  const db = await openVaultDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_AUDIO, 'readwrite');
      tx.objectStore(STORE_AUDIO).delete(`${uid}_alarm`);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
