import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromCache,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { deleteUser, signOut, User } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { clearLocalBetaGuest, LOCAL_GUEST_UID } from './authService';
import {
  ActivityDayRecord,
  AvatarStyle,
  BetaFeedbackRecord,
  CalculatedTargets,
  CoachMessageRecord,
  CustomWorkoutItem,
  DailyLog,
  FitnessPlan,
  FoodItem,
  ReminderSettings,
  UserDocument,
  UserPreferences,
  UserProfileAnswers,
  WorkoutSessionRecord,
} from '../types';

const PLAN_CACHE_KEY = 'apexfit_current_plan_v1';
const USER_CACHE_KEY = 'apexfit_user_doc_v1';
const DAILY_LOG_CACHE_KEY = 'apexfit_daily_log_v1';
const RECENT_LOGS_CACHE_KEY = 'apexfit_recent_logs_v1';
const WORKOUTS_CACHE_KEY = 'apexfit_workouts_v1';
const CUSTOM_FOODS_CACHE_KEY = 'apexfit_custom_foods_v1';
const COACH_CACHE_KEY = 'apexfit_coach_v1';
const ACTIVITY_CACHE_KEY = 'apexfit_activity_v1';
const CUSTOM_WORKOUTS_CACHE_KEY = 'apexfit_custom_workouts_v1';

function writeOfflineJson(key: string, value: unknown): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function readOfflineJson<T>(key: string): T | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as T;
    }
  } catch {
    // Ignore parse errors
  }
  return null;
}

function isGuestSessionUid(uid: string): boolean {
  return uid === LOCAL_GUEST_UID || Boolean(auth.currentUser?.isAnonymous);
}

function updateStoredUserDoc(uid: string, patch: Partial<UserDocument>): void {
  const prev = readOfflineJson<UserDocument>(`${USER_CACHE_KEY}_${uid}`);
  if (!prev) return;
  writeOfflineJson(`${USER_CACHE_KEY}_${uid}`, {
    ...prev,
    ...patch,
    updatedAt: new Date().toISOString(),
  });
}

export const PENDING_SYNC_EVENT = 'apexfit:pending-sync';
const PENDING_SYNC_KEY = 'apexfit_pending_sync_count_v1';

export function getPendingLocalSyncCount(): number {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const n = Number(window.localStorage.getItem(PENDING_SYNC_KEY) || '0');
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    }
  } catch {
    // Ignore storage errors
  }
  return 0;
}

function emitPendingSync(count: number): void {
  try {
    if (typeof window !== 'undefined') {
      if (window.localStorage) {
        if (count > 0) {
          window.localStorage.setItem(PENDING_SYNC_KEY, String(count));
        } else {
          window.localStorage.removeItem(PENDING_SYNC_KEY);
        }
      }
      window.dispatchEvent(new CustomEvent(PENDING_SYNC_EVENT, { detail: { count } }));
    }
  } catch {
    // Ignore event/storage errors
  }
}

export function markPendingLocalSync(): void {
  emitPendingSync(getPendingLocalSyncCount() + 1);
}

export function clearPendingLocalSync(): void {
  if (getPendingLocalSyncCount() > 0) {
    emitPendingSync(0);
  }
}

function isOfflineOrUnavailableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String((error as { code: unknown }).code) : '';
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  if (code.includes('permission-denied') || msg.includes('insufficient permissions')) {
    return false;
  }
  return (
    code.includes('unavailable') ||
    code.includes('deadline-exceeded') ||
    msg.includes('client is offline') ||
    msg.includes('could not reach cloud firestore backend') ||
    msg.includes('failed to get document because the client is offline') ||
    msg.includes('network')
  );
}

export function cachePlanOffline(uid: string, plan: FitnessPlan): void {
  writeOfflineJson(`${PLAN_CACHE_KEY}_${uid}`, plan);
}

export function getOfflineCachedPlan(uid: string): FitnessPlan | null {
  return readOfflineJson<FitnessPlan>(`${PLAN_CACHE_KEY}_${uid}`);
}

export async function getUserDocument(uid: string): Promise<UserDocument | null> {
  if (isGuestSessionUid(uid)) {
    return readOfflineJson<UserDocument>(`${USER_CACHE_KEY}_${uid}`);
  }
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data() as UserDocument;
    writeOfflineJson(`${USER_CACHE_KEY}_${uid}`, data);
    return data;
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      try {
        const cachedSnap = await getDocFromCache(ref);
        if (cachedSnap.exists()) {
          return cachedSnap.data() as UserDocument;
        }
      } catch {
        // Fall back to localStorage cache
      }
      const localCached = readOfflineJson<UserDocument>(`${USER_CACHE_KEY}_${uid}`);
      if (localCached) return localCached;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserOnboarding(
  uid: string,
  email: string,
  displayName: string,
  profile: UserProfileAnswers,
  targets: CalculatedTargets,
  existingPreferences?: UserPreferences,
  avatarStyle?: AvatarStyle
): Promise<UserDocument> {
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  const resolvedAvatar: AvatarStyle =
    avatarStyle ?? (profile.gender === 'female' ? 'female' : 'male');
  const preferences: UserPreferences = existingPreferences ?? {
    weightUnit: 'kg',
    heightUnit: 'cm',
    workoutReminders: true,
    waterReminders: true,
    foodNameDisplay: 'en',
  };

  if (isGuestSessionUid(uid)) {
    const prev = readOfflineJson<UserDocument>(`${USER_CACHE_KEY}_${uid}`);
    const nowIso = new Date().toISOString();
    const guestDoc: UserDocument = {
      ...(prev || {}),
      uid,
      email: email.slice(0, 200),
      displayName: (profile.name || displayName || 'Beta Tester').slice(0, 120),
      onboardingCompleted: true,
      profile,
      avatarStyle: resolvedAvatar,
      preferences,
      targets,
      createdAt: prev?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };
    writeOfflineJson(`${USER_CACHE_KEY}_${uid}`, guestDoc);
    return guestDoc;
  }

  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      const payload = {
        uid,
        email: email.slice(0, 200),
        displayName: (profile.name || displayName || 'Athlete').slice(0, 120),
        onboardingCompleted: true,
        profile,
        avatarStyle: resolvedAvatar,
        preferences,
        targets,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(docRef, payload);
      writeOfflineJson(`${USER_CACHE_KEY}_${uid}`, payload);
      return payload as UserDocument;
    } else {
      await updateDoc(docRef, {
        onboardingCompleted: true,
        profile,
        avatarStyle: resolvedAvatar,
        targets,
        displayName: (profile.name || displayName || 'Athlete').slice(0, 120),
        updatedAt: serverTimestamp(),
      });
      const prev = snap.data() as UserDocument;
      const merged = {
        ...prev,
        onboardingCompleted: true,
        profile,
        avatarStyle: resolvedAvatar,
        targets,
        displayName: (profile.name || displayName || 'Athlete').slice(0, 120),
      };
      writeOfflineJson(`${USER_CACHE_KEY}_${uid}`, merged);
      return merged;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  preferences: UserPreferences
): Promise<void> {
  updateStoredUserDoc(uid, { preferences });
  if (isGuestSessionUid(uid)) return;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      preferences,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      markPendingLocalSync();
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function savePhoneVerification(
  uid: string,
  phoneNumber: string,
  phoneVerified: boolean
): Promise<void> {
  updateStoredUserDoc(uid, { phoneNumber: phoneNumber.slice(0, 25), phoneVerified });
  if (isGuestSessionUid(uid)) return;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      phoneNumber: phoneNumber.slice(0, 25),
      phoneVerified,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveReminderSettings(
  uid: string,
  reminders: ReminderSettings
): Promise<void> {
  updateStoredUserDoc(uid, { reminders });
  if (isGuestSessionUid(uid)) return;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      reminders,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      markPendingLocalSync();
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markPermissionsPrompted(uid: string): Promise<void> {
  updateStoredUserDoc(uid, { permissionsPrompted: true });
  if (isGuestSessionUid(uid)) return;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      permissionsPrompted: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      markPendingLocalSync();
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function getCurrentPlan(uid: string): Promise<FitnessPlan | null> {
  if (isGuestSessionUid(uid)) {
    return getOfflineCachedPlan(uid);
  }
  const path = `users/${uid}/plans/current`;
  const ref = doc(db, 'users', uid, 'plans', 'current');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const plan = snap.data() as FitnessPlan;
      cachePlanOffline(uid, plan);
      return plan;
    }
    return getOfflineCachedPlan(uid);
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      try {
        const cachedSnap = await getDocFromCache(ref);
        if (cachedSnap.exists()) return cachedSnap.data() as FitnessPlan;
      } catch {
        // Fall back to localStorage
      }
      return getOfflineCachedPlan(uid);
    }
    const cached = getOfflineCachedPlan(uid);
    if (cached) return cached;
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCurrentPlan(
  uid: string,
  plan: Omit<FitnessPlan, 'ownerId' | 'generatedAt' | 'updatedAt'>
): Promise<FitnessPlan> {
  const path = `users/${uid}/plans/current`;
  const ref = doc(db, 'users', uid, 'plans', 'current');
  const serializablePlan: FitnessPlan = {
    ownerId: uid,
    targets: plan.targets,
    weeklyWorkouts: plan.weeklyWorkouts.slice(0, 7),
    dailyMeals: plan.dailyMeals,
    tips: plan.tips.slice(0, 10),
  };

  if (isGuestSessionUid(uid)) {
    cachePlanOffline(uid, serializablePlan);
    return serializablePlan;
  }

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...serializablePlan,
        generatedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        targets: serializablePlan.targets,
        weeklyWorkouts: serializablePlan.weeklyWorkouts,
        dailyMeals: serializablePlan.dailyMeals,
        tips: serializablePlan.tips,
        updatedAt: serverTimestamp(),
      });
    }
    cachePlanOffline(uid, serializablePlan);
    return serializablePlan;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function emptyDailyLog(uid: string, dateKey: string): DailyLog {
  return {
    ownerId: uid,
    date: dateKey,
    waterGlasses: 0,
    steps: 0,
    sleepHours: 0,
    weightKg: null,
    meals: [],
  };
}

export async function getDailyLog(uid: string, dateKey: string): Promise<DailyLog> {
  const cacheKey = `${DAILY_LOG_CACHE_KEY}_${uid}_${dateKey}`;
  if (isGuestSessionUid(uid)) {
    return readOfflineJson<DailyLog>(cacheKey) ?? emptyDailyLog(uid, dateKey);
  }
  const path = `users/${uid}/dailyLogs/${dateKey}`;
  const ref = doc(db, 'users', uid, 'dailyLogs', dateKey);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const log = snap.data() as DailyLog;
      writeOfflineJson(cacheKey, log);
      return log;
    }
    return readOfflineJson<DailyLog>(cacheKey) ?? emptyDailyLog(uid, dateKey);
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      try {
        const cachedSnap = await getDocFromCache(ref);
        if (cachedSnap.exists()) {
          return cachedSnap.data() as DailyLog;
        }
      } catch {
        // Fall through to localStorage or clean empty log
      }
      return readOfflineJson<DailyLog>(cacheKey) ?? emptyDailyLog(uid, dateKey);
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getRecentDailyLogs(uid: string, maxDays = 30): Promise<DailyLog[]> {
  const path = `users/${uid}/dailyLogs`;
  const cacheKey = `${RECENT_LOGS_CACHE_KEY}_${uid}`;
  if (isGuestSessionUid(uid)) {
    return (readOfflineJson<DailyLog[]>(cacheKey) ?? []).slice(-maxDays);
  }
  try {
    const q = query(
      collection(db, 'users', uid, 'dailyLogs'),
      where('ownerId', '==', uid),
      limit(90)
    );
    const snap = await getDocs(q);
    const sorted = snap.docs
      .map((d) => d.data() as DailyLog)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-maxDays);
    writeOfflineJson(cacheKey, sorted);
    return sorted;
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      return readOfflineJson<DailyLog[]>(cacheKey) ?? [];
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertDailyLog(
  uid: string,
  dateKey: string,
  logData: DailyLog
): Promise<void> {
  const path = `users/${uid}/dailyLogs/${dateKey}`;
  const ref = doc(db, 'users', uid, 'dailyLogs', dateKey);
  const safePayload = {
    ownerId: uid,
    date: dateKey,
    waterGlasses: Math.min(50, Math.max(0, Number(logData.waterGlasses) || 0)),
    steps: Math.min(200000, Math.max(0, Math.round(Number(logData.steps) || 0))),
    sleepHours: Math.min(24, Math.max(0, Number(logData.sleepHours) || 0)),
    weightKg:
      logData.weightKg !== null && logData.weightKg !== undefined
        ? Math.min(400, Math.max(20, Number(logData.weightKg)))
        : null,
    meals: logData.meals.slice(0, 60),
    updatedAt: serverTimestamp(),
  };

  const offlineLog: DailyLog = {
    ownerId: uid,
    date: dateKey,
    waterGlasses: safePayload.waterGlasses,
    steps: safePayload.steps,
    sleepHours: safePayload.sleepHours,
    weightKg: safePayload.weightKg,
    meals: safePayload.meals,
  };
  writeOfflineJson(`${DAILY_LOG_CACHE_KEY}_${uid}_${dateKey}`, offlineLog);

  const prevRecent = readOfflineJson<DailyLog[]>(`${RECENT_LOGS_CACHE_KEY}_${uid}`) ?? [];
  const nextRecent = [...prevRecent.filter((l) => l.date !== dateKey), offlineLog]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30);
  writeOfflineJson(`${RECENT_LOGS_CACHE_KEY}_${uid}`, nextRecent);

  if (isGuestSessionUid(uid)) return;

  try {
    let docExists = false;
    try {
      const snap = await getDoc(ref);
      docExists = snap.exists();
    } catch (readErr) {
      if (!isOfflineOrUnavailableError(readErr)) throw readErr;
      try {
        const cached = await getDocFromCache(ref);
        docExists = cached.exists();
      } catch {
        docExists = false;
      }
    }

    if (!docExists) {
      await setDoc(ref, safePayload);
    } else {
      await updateDoc(ref, {
        waterGlasses: safePayload.waterGlasses,
        steps: safePayload.steps,
        sleepHours: safePayload.sleepHours,
        weightKg: safePayload.weightKg,
        meals: safePayload.meals,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      markPendingLocalSync();
      return;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function getTimestampMillis(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: unknown }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function getWorkoutHistory(uid: string): Promise<WorkoutSessionRecord[]> {
  const path = `users/${uid}/workoutSessions`;
  const cacheKey = `${WORKOUTS_CACHE_KEY}_${uid}`;
  if (isGuestSessionUid(uid)) {
    return readOfflineJson<WorkoutSessionRecord[]>(cacheKey) ?? [];
  }
  try {
    const q = query(
      collection(db, 'users', uid, 'workoutSessions'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const sorted = snap.docs
      .map((d) => ({
        ...(d.data() as Omit<WorkoutSessionRecord, 'id'>),
        id: d.id,
      }))
      .sort(
        (a, b) =>
          getTimestampMillis(b.completedAt) - getTimestampMillis(a.completedAt) ||
          b.date.localeCompare(a.date)
      );
    writeOfflineJson(cacheKey, sorted);
    return sorted;
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      return readOfflineJson<WorkoutSessionRecord[]>(cacheKey) ?? [];
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addWorkoutSession(
  uid: string,
  session: Omit<WorkoutSessionRecord, 'id' | 'ownerId' | 'completedAt'>
): Promise<WorkoutSessionRecord> {
  const path = `users/${uid}/workoutSessions`;
  if (isGuestSessionUid(uid)) {
    const created: WorkoutSessionRecord = {
      ...session,
      id: `ws_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ownerId: uid,
      completedAt: new Date().toISOString(),
    };
    const prev = readOfflineJson<WorkoutSessionRecord[]>(`${WORKOUTS_CACHE_KEY}_${uid}`) ?? [];
    writeOfflineJson(`${WORKOUTS_CACHE_KEY}_${uid}`, [created, ...prev].slice(0, 50));
    return created;
  }
  try {
    const docRef = await addDoc(collection(db, 'users', uid, 'workoutSessions'), {
      ownerId: uid,
      dayTitle: session.dayTitle.slice(0, 160),
      date: session.date,
      durationMinutes: Math.max(1, Math.min(600, Math.round(session.durationMinutes))),
      exercisesCompleted: Math.max(0, Math.min(100, Math.round(session.exercisesCompleted))),
      totalSetsCompleted: Math.max(0, Math.min(500, Math.round(session.totalSetsCompleted))),
      notes: (session.notes || '').slice(0, 500),
      completedAt: serverTimestamp(),
    });
    return {
      ...session,
      id: docRef.id,
      ownerId: uid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getCustomFoods(uid: string): Promise<FoodItem[]> {
  const path = `users/${uid}/customFoods`;
  const cacheKey = `${CUSTOM_FOODS_CACHE_KEY}_${uid}`;
  if (isGuestSessionUid(uid)) {
    return readOfflineJson<FoodItem[]>(cacheKey) ?? [];
  }
  try {
    const q = query(
      collection(db, 'users', uid, 'customFoods'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const items = snap.docs
      .sort((a, b) => getTimestampMillis(b.data().createdAt) - getTimestampMillis(a.data().createdAt))
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          bengaliName: String(data.bengaliName || ''),
          englishName: String(data.name || ''),
          category: String(data.category || 'Custom'),
          servingSize: Number(data.servingSize || 100),
          servingUnit: (data.servingUnit === 'ml' ? 'ml' : 'g') as 'g' | 'ml',
          calories: Number(data.calories || 0),
          protein: Number(data.protein || 0),
          carbs: Number(data.carbs || 0),
          fat: Number(data.fat || 0),
          fibre: Number(data.fibre || 0),
          servingNote: String(data.servingNote || '1 custom serving'),
          isCustom: true,
        };
      });
    writeOfflineJson(cacheKey, items);
    return items;
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      return readOfflineJson<FoodItem[]>(cacheKey) ?? [];
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCustomFood(
  uid: string,
  food: {
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fibre?: number;
    servingSize?: number;
  }
): Promise<FoodItem> {
  const path = `users/${uid}/customFoods`;
  const payload = {
    ownerId: uid,
    name: food.name.trim().slice(0, 120),
    bengaliName: '',
    category: 'Custom',
    servingSize: Math.max(1, Number(food.servingSize) || 100),
    servingUnit: 'g' as const,
    calories: Math.max(0, Number(food.calories) || 0),
    protein: Math.max(0, Number(food.protein) || 0),
    carbs: Math.max(0, Number(food.carbs) || 0),
    fat: Math.max(0, Number(food.fat) || 0),
    fibre: Math.max(0, Number(food.fibre) || 0),
    servingNote: 'Custom food entry',
  };

  if (isGuestSessionUid(uid)) {
    const created: FoodItem = {
      id: `cf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      bengaliName: '',
      englishName: payload.name,
      category: 'Custom',
      servingSize: payload.servingSize,
      servingUnit: 'g',
      calories: payload.calories,
      protein: payload.protein,
      carbs: payload.carbs,
      fat: payload.fat,
      fibre: payload.fibre,
      servingNote: payload.servingNote,
      isCustom: true,
    };
    const prev = readOfflineJson<FoodItem[]>(`${CUSTOM_FOODS_CACHE_KEY}_${uid}`) ?? [];
    writeOfflineJson(`${CUSTOM_FOODS_CACHE_KEY}_${uid}`, [created, ...prev].slice(0, 50));
    return created;
  }

  try {
    const docRef = await addDoc(collection(db, 'users', uid, 'customFoods'), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return {
      id: docRef.id,
      bengaliName: '',
      englishName: payload.name,
      category: 'Custom',
      servingSize: payload.servingSize,
      servingUnit: 'g',
      calories: payload.calories,
      protein: payload.protein,
      carbs: payload.carbs,
      fat: payload.fat,
      fibre: payload.fibre,
      servingNote: payload.servingNote,
      isCustom: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getCoachMessages(uid: string): Promise<CoachMessageRecord[]> {
  const path = `users/${uid}/coachMessages`;
  const cacheKey = `${COACH_CACHE_KEY}_${uid}`;
  if (isGuestSessionUid(uid)) {
    return readOfflineJson<CoachMessageRecord[]>(cacheKey) ?? [];
  }
  try {
    const q = query(
      collection(db, 'users', uid, 'coachMessages'),
      where('ownerId', '==', uid),
      limit(60)
    );
    const snap = await getDocs(q);
    const messages = snap.docs
      .map((d) => ({
        ...(d.data() as Omit<CoachMessageRecord, 'id'>),
        id: d.id,
      }))
      .sort((a, b) => getTimestampMillis(a.createdAt) - getTimestampMillis(b.createdAt));
    writeOfflineJson(cacheKey, messages);
    return messages;
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      return readOfflineJson<CoachMessageRecord[]>(cacheKey) ?? [];
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addCoachMessage(
  uid: string,
  role: 'user' | 'assistant',
  text: string
): Promise<CoachMessageRecord> {
  const path = `users/${uid}/coachMessages`;
  const trimmed = text.trim().slice(0, 6000);
  if (isGuestSessionUid(uid)) {
    const saved: CoachMessageRecord = {
      id: `cm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ownerId: uid,
      role,
      text: trimmed,
    };
    const prev = readOfflineJson<CoachMessageRecord[]>(`${COACH_CACHE_KEY}_${uid}`) ?? [];
    writeOfflineJson(`${COACH_CACHE_KEY}_${uid}`, [...prev, saved].slice(-60));
    return saved;
  }
  try {
    const docRef = await addDoc(collection(db, 'users', uid, 'coachMessages'), {
      ownerId: uid,
      role,
      text: trimmed,
      createdAt: serverTimestamp(),
    });
    return {
      id: docRef.id,
      ownerId: uid,
      role,
      text: trimmed,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function clearCoachHistory(uid: string): Promise<void> {
  if (isGuestSessionUid(uid)) {
    writeOfflineJson(`${COACH_CACHE_KEY}_${uid}`, []);
    return;
  }
  const path = `users/${uid}/coachMessages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'coachMessages'),
      where('ownerId', '==', uid),
      limit(60)
    );
    const snap = await getDocs(q);
    await Promise.all(snap.docs.map((d) => deleteDoc(doc(db, 'users', uid, 'coachMessages', d.id))));
    writeOfflineJson(`${COACH_CACHE_KEY}_${uid}`, []);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function getRecentActivityDays(
  uid: string,
  maxDays = 14
): Promise<ActivityDayRecord[]> {
  const path = `users/${uid}/activity`;
  const cacheKey = `${ACTIVITY_CACHE_KEY}_${uid}`;
  if (isGuestSessionUid(uid)) {
    return (readOfflineJson<ActivityDayRecord[]>(cacheKey) ?? [])
      .filter((r) => r.source !== 'sample')
      .slice(-maxDays);
  }
  try {
    const q = query(
      collection(db, 'users', uid, 'activity'),
      where('ownerId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    const rows = snap.docs
      .map((d) => d.data() as ActivityDayRecord)
      .filter((r) => r.source !== 'sample')
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-maxDays);
    writeOfflineJson(cacheKey, rows);
    return rows;
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      return (readOfflineJson<ActivityDayRecord[]>(cacheKey) ?? []).filter(
        (r) => r.source !== 'sample'
      );
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertActivityDay(
  uid: string,
  record: Omit<ActivityDayRecord, 'ownerId' | 'updatedAt'>
): Promise<ActivityDayRecord> {
  if (record.source === 'sample') {
    throw new Error('Sample activity data cannot be saved.');
  }
  const path = `users/${uid}/activity/${record.date}`;
  const ref = doc(db, 'users', uid, 'activity', record.date);
  const cleanPayload: Omit<ActivityDayRecord, 'updatedAt'> = {
    ownerId: uid,
    date: record.date,
    steps: Math.min(200000, Math.max(0, Math.round(Number(record.steps) || 0))),
    distanceKm: Math.min(250, Math.max(0, Number(record.distanceKm) || 0)),
    caloriesBurned: Math.min(15000, Math.max(0, Math.round(Number(record.caloriesBurned) || 0))),
    stepGoal: Math.min(50000, Math.max(1000, Math.round(Number(record.stepGoal) || 8000))),
    fatBurnTargetKcal: Math.min(5000, Math.max(0, Math.round(Number(record.fatBurnTargetKcal) || 200))),
    sleepHours: Math.min(24, Math.max(0, Number(record.sleepHours) || 0)),
    sleepQuality: (record.sleepQuality || '').slice(0, 40),
    ...(record.bedtime ? { bedtime: record.bedtime.slice(0, 10) } : {}),
    ...(record.wakeTime ? { wakeTime: record.wakeTime.slice(0, 10) } : {}),
    ...(record.sleepStages ? { sleepStages: record.sleepStages } : {}),
    source: record.source,
    ...(record.syncedAt ? { syncedAt: record.syncedAt.slice(0, 50) } : {}),
  };

  // Update offline cache immediately
  const cached = readOfflineJson<ActivityDayRecord[]>(`${ACTIVITY_CACHE_KEY}_${uid}`) ?? [];
  const nextCached = [
    ...cached.filter((c) => c.date !== cleanPayload.date),
    cleanPayload,
  ].sort((a, b) => a.date.localeCompare(b.date));
  writeOfflineJson(`${ACTIVITY_CACHE_KEY}_${uid}`, nextCached);

  if (isGuestSessionUid(uid)) {
    return cleanPayload;
  }

  try {
    await setDoc(ref, {
      ...cleanPayload,
      updatedAt: serverTimestamp(),
    });
    return cleanPayload;
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      return cleanPayload;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getCustomWorkouts(uid: string): Promise<CustomWorkoutItem[]> {
  const path = `users/${uid}/customWorkouts`;
  const cacheKey = `${CUSTOM_WORKOUTS_CACHE_KEY}_${uid}`;
  if (isGuestSessionUid(uid)) {
    return readOfflineJson<CustomWorkoutItem[]>(cacheKey) ?? [];
  }
  try {
    const q = query(
      collection(db, 'users', uid, 'customWorkouts'),
      where('ownerId', '==', uid),
      limit(60)
    );
    const snap = await getDocs(q);
    const items = snap.docs
      .map((d) => ({
        ...(d.data() as Omit<CustomWorkoutItem, 'id'>),
        id: d.id,
      }))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    writeOfflineJson(cacheKey, items);
    return items;
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      return readOfflineJson<CustomWorkoutItem[]>(cacheKey) ?? [];
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCustomWorkoutItem(
  uid: string,
  item: Omit<CustomWorkoutItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<CustomWorkoutItem> {
  const id = item.id || `cw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `users/${uid}/customWorkouts/${id}`;
  const ref = doc(db, 'users', uid, 'customWorkouts', id);
  const cleanDays = Array.from(new Set(item.days.filter((d) => d >= 0 && d <= 6))).slice(0, 7);
  const safeBase = {
    ownerId: uid,
    exerciseId: item.exerciseId.slice(0, 80),
    name: item.name.slice(0, 120),
    days: cleanDays.length > 0 ? cleanDays : [1, 3, 5],
    sets: Math.min(20, Math.max(1, Math.round(item.sets || 3))),
    reps: String(item.reps || '10-12').slice(0, 40),
    restSeconds: Math.min(600, Math.max(0, Math.round(item.restSeconds || 45))),
    order: Math.min(500, Math.max(0, Math.round(item.order || 0))),
  };

  if (isGuestSessionUid(uid)) {
    const saved = { ...safeBase, id };
    const cached = readOfflineJson<CustomWorkoutItem[]>(`${CUSTOM_WORKOUTS_CACHE_KEY}_${uid}`) ?? [];
    const exists = cached.some((c) => c.id === id);
    const next = exists ? cached.map((c) => (c.id === id ? saved : c)) : [...cached, saved];
    writeOfflineJson(
      `${CUSTOM_WORKOUTS_CACHE_KEY}_${uid}`,
      next.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    );
    return saved;
  }

  try {
    if (item.id) {
      await updateDoc(ref, {
        ...safeBase,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...safeBase,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { ...safeBase, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCustomWorkoutItem(uid: string, workoutId: string): Promise<void> {
  const cached = readOfflineJson<CustomWorkoutItem[]>(`${CUSTOM_WORKOUTS_CACHE_KEY}_${uid}`) ?? [];
  writeOfflineJson(
    `${CUSTOM_WORKOUTS_CACHE_KEY}_${uid}`,
    cached.filter((c) => c.id !== workoutId)
  );
  if (isGuestSessionUid(uid)) return;
  const path = `users/${uid}/customWorkouts/${workoutId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customWorkouts', workoutId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitBetaFeedback(
  record: Omit<BetaFeedbackRecord, 'id' | 'timestamp'>
): Promise<string> {
  const id = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  if (isGuestSessionUid(record.userId)) {
    // Store feedback locally if beta guest has no verified Google session
    writeOfflineJson(`apexfit_guest_feedback_${id}`, {
      ...record,
      id,
      timestamp: new Date().toISOString(),
    });
    return id;
  }
  const path = `beta_feedback/${id}`;
  const payload: Record<string, unknown> = {
    userId: record.userId,
    screen: record.screen.slice(0, 80),
    type: record.type,
    rating: Math.min(5, Math.max(1, Math.round(record.rating || 5))),
    text: record.text.trim().slice(0, 3000),
    appVersion: record.appVersion.slice(0, 40),
    deviceModel: record.deviceModel.slice(0, 160),
    androidVersion: record.androidVersion.slice(0, 60),
    timestamp: serverTimestamp(),
  };
  if (record.screenshotDataUrl && record.screenshotDataUrl.length <= 450000) {
    payload.screenshotDataUrl = record.screenshotDataUrl;
  }
  try {
    await setDoc(doc(db, 'beta_feedback', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDay7CheckInStatus(
  uid: string,
  status: 'completed' | 'dismissed'
): Promise<void> {
  const nowIso = new Date().toISOString();
  updateStoredUserDoc(
    uid,
    status === 'completed'
      ? { day7CheckInCompletedAt: nowIso }
      : { day7CheckInDismissedAt: nowIso }
  );
  if (isGuestSessionUid(uid)) return;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...(status === 'completed'
        ? { day7CheckInCompletedAt: nowIso }
        : { day7CheckInDismissedAt: nowIso }),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      markPendingLocalSync();
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAllUserDataAndAccount(
  user: User | null,
  uidOverride?: string
): Promise<void> {
  const uid = user?.uid || uidOverride || LOCAL_GUEST_UID;
  const isGuest = !user || isGuestSessionUid(uid);

  if (!isGuest && user) {
    const subcollections = [
      'plans',
      'dailyLogs',
      'activity',
      'customWorkouts',
      'workoutSessions',
      'customFoods',
      'coachMessages',
      'gpsRuns',
      'customSplits',
      'soloProgress',
    ];

    const BATCH_SIZE = 150;
    const MAX_BATCHES = 100;
    const failedCollections: string[] = [];

    for (const sub of subcollections) {
      try {
        for (let batch = 0; batch < MAX_BATCHES; batch++) {
          const q = query(collection(db, 'users', uid, sub), limit(BATCH_SIZE));
          const snap = await getDocs(q);
          if (snap.empty) break;
          await Promise.all(snap.docs.map((d) => deleteDoc(doc(db, 'users', uid, sub, d.id))));
          if (snap.size < BATCH_SIZE) break;
        }
      } catch (err) {
        console.error(`Failed deleting subcollection ${sub}:`, err);
        failedCollections.push(sub);
      }
    }

    if (failedCollections.length > 0) {
      throw new Error(
        `Could not completely delete your cloud data (${failedCollections.join(', ')}). Please check your connection and try again.`
      );
    }

    await deleteDoc(doc(db, 'users', uid));
  }

  // Clear local caches for this user
  try {
    const keysToClear = [
      `${PLAN_CACHE_KEY}_${uid}`,
      `${USER_CACHE_KEY}_${uid}`,
      `${RECENT_LOGS_CACHE_KEY}_${uid}`,
      `${WORKOUTS_CACHE_KEY}_${uid}`,
      `${CUSTOM_FOODS_CACHE_KEY}_${uid}`,
      `${COACH_CACHE_KEY}_${uid}`,
      `${ACTIVITY_CACHE_KEY}_${uid}`,
      `${CUSTOM_WORKOUTS_CACHE_KEY}_${uid}`,
    ];
    for (const k of keysToClear) {
      window.localStorage.removeItem(k);
    }
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const k = window.localStorage.key(i);
      if (k && k.includes(uid)) {
        window.localStorage.removeItem(k);
      }
    }
  } catch {
    // Ignore localStorage cleanup errors
  }

  clearLocalBetaGuest();

  if (user) {
    try {
      await deleteUser(user);
    } catch (err) {
      if (user.isAnonymous) {
        await signOut(auth);
      } else {
        throw err;
      }
    }
  }
}
