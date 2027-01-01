import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { LOCAL_GUEST_UID } from './authService';
import {
  CustomWorkoutSplit,
  GpsRunRecord,
  SoloProgressStats,
} from '../types/muscleDrive';
import { createDefaultSoloProgress } from '../data/achievements';
import { downsampleRoute } from '../utils/soloHelpers';

const LS_SOLO_PROGRESS = (uid: string) => `apexfit_solo_progress_${uid}`;
const LS_GPS_RUNS = (uid: string) => `apexfit_gps_runs_${uid}`;
const LS_CUSTOM_SPLITS = (uid: string) => `apexfit_custom_splits_${uid}`;

function isGuestOrOfflineUid(uid: string): boolean {
  return (
    !uid ||
    uid === LOCAL_GUEST_UID ||
    uid.startsWith('guest_') ||
    uid.startsWith('local_') ||
    Boolean(auth.currentUser?.isAnonymous)
  );
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export async function getSoloProgress(uid: string): Promise<SoloProgressStats> {
  const fallback = readJson<SoloProgressStats>(
    LS_SOLO_PROGRESS(uid),
    createDefaultSoloProgress()
  );
  if (isGuestOrOfflineUid(uid)) return fallback;

  try {
    const snap = await getDoc(doc(db, 'users', uid, 'soloProgress', 'stats'));
    if (!snap.exists()) return fallback;
    const data = snap.data() as Partial<SoloProgressStats>;
    const merged: SoloProgressStats = {
      ...createDefaultSoloProgress(),
      ...data,
    };
    writeJson(LS_SOLO_PROGRESS(uid), merged);
    return merged;
  } catch {
    return fallback;
  }
}

export async function saveSoloProgress(
  uid: string,
  stats: SoloProgressStats
): Promise<SoloProgressStats> {
  const payload: SoloProgressStats = {
    ...stats,
    updatedAt: new Date().toISOString(),
  };
  writeJson(LS_SOLO_PROGRESS(uid), payload);
  if (isGuestOrOfflineUid(uid)) return payload;

  try {
    await setDoc(doc(db, 'users', uid, 'soloProgress', 'stats'), payload, { merge: true });
  } catch {
    // Kept locally if offline or rules not yet deployed
  }
  return payload;
}

export async function getGpsRuns(uid: string): Promise<GpsRunRecord[]> {
  const local = readJson<GpsRunRecord[]>(LS_GPS_RUNS(uid), []);
  if (isGuestOrOfflineUid(uid)) return local;

  try {
    const q = query(
      collection(db, 'users', uid, 'gpsRuns'),
      orderBy('startedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as GpsRunRecord);
    writeJson(LS_GPS_RUNS(uid), list);
    return list;
  } catch {
    return local;
  }
}

export async function saveGpsRun(
  uid: string,
  run: Omit<GpsRunRecord, 'id' | 'ownerId'>
): Promise<GpsRunRecord> {
  const id = `run_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const record: GpsRunRecord = {
    ...run,
    id,
    ownerId: uid,
    route: downsampleRoute(run.route || [], 300),
  };

  const local = readJson<GpsRunRecord[]>(LS_GPS_RUNS(uid), []);
  const nextLocal = [record, ...local].slice(0, 50);
  writeJson(LS_GPS_RUNS(uid), nextLocal);

  if (isGuestOrOfflineUid(uid)) return record;

  try {
    await setDoc(doc(db, 'users', uid, 'gpsRuns', id), record);
  } catch {
    // Kept locally if offline or rules not yet deployed
  }
  return record;
}

export async function deleteGpsRun(uid: string, runId: string): Promise<void> {
  const local = readJson<GpsRunRecord[]>(LS_GPS_RUNS(uid), []).filter((r) => r.id !== runId);
  writeJson(LS_GPS_RUNS(uid), local);
  if (isGuestOrOfflineUid(uid)) return;
  try {
    await deleteDoc(doc(db, 'users', uid, 'gpsRuns', runId));
  } catch {
    // ignore
  }
}

export async function getCustomSplits(uid: string): Promise<CustomWorkoutSplit[]> {
  const local = readJson<CustomWorkoutSplit[]>(LS_CUSTOM_SPLITS(uid), []);
  if (isGuestOrOfflineUid(uid)) return local;

  try {
    const q = query(
      collection(db, 'users', uid, 'customSplits'),
      orderBy('updatedAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as CustomWorkoutSplit);
    writeJson(LS_CUSTOM_SPLITS(uid), list);
    return list;
  } catch {
    return local;
  }
}

export async function saveCustomSplit(
  uid: string,
  split: Omit<CustomWorkoutSplit, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<CustomWorkoutSplit> {
  const nowIso = new Date().toISOString();
  const id = split.id || `split_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const record: CustomWorkoutSplit = {
    id,
    ownerId: uid,
    name: split.name.trim().slice(0, 60) || 'Custom Split',
    weekdays: Array.from(new Set(split.weekdays)).filter((d) => d >= 0 && d <= 6).sort(),
    isRestDay: Boolean(split.isRestDay),
    exercises: (split.exercises || []).slice(0, 20),
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const local = readJson<CustomWorkoutSplit[]>(LS_CUSTOM_SPLITS(uid), []);
  const exists = local.some((s) => s.id === id);
  const nextLocal = exists
    ? local.map((s) => (s.id === id ? record : s))
    : [record, ...local];
  writeJson(LS_CUSTOM_SPLITS(uid), nextLocal);

  if (isGuestOrOfflineUid(uid)) return record;

  try {
    await setDoc(doc(db, 'users', uid, 'customSplits', id), record, { merge: true });
  } catch {
    // Kept locally if offline or rules not yet deployed
  }
  return record;
}

export async function deleteCustomSplit(uid: string, splitId: string): Promise<void> {
  const local = readJson<CustomWorkoutSplit[]>(LS_CUSTOM_SPLITS(uid), []).filter(
    (s) => s.id !== splitId
  );
  writeJson(LS_CUSTOM_SPLITS(uid), local);
  if (isGuestOrOfflineUid(uid)) return;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customSplits', splitId));
  } catch {
    // ignore
  }
}

export function clearLocalSoloData(uid: string): void {
  try {
    localStorage.removeItem(LS_SOLO_PROGRESS(uid));
    localStorage.removeItem(LS_GPS_RUNS(uid));
    localStorage.removeItem(LS_CUSTOM_SPLITS(uid));
  } catch {
    // ignore
  }
}
