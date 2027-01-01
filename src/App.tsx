import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Bell,
  Dumbbell,
  Home,
  MessageCircle,
  User as UserIcon,
  Utensils,
  X,
} from 'lucide-react';
import { auth } from './firebase';
import { cacheFoodDatabaseOffline } from './data/foods';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  AppSessionUser,
  AuthUiError,
  buildAppSessionUser,
  formatAuthError,
  isRedirectPending,
  resolvePendingGoogleRedirect,
  signInAsGuestOrBeta,
  signInWithGoogleSmart,
  signOutSession,
} from './services/authService';
import { buildLocalBetaPlan } from './services/localPlanBuilder';
import {
  addCoachMessage,
  addWorkoutSession,
  clearCoachHistory,
  createCustomFood,
  deleteAllUserDataAndAccount,
  deleteCustomWorkoutItem,
  getCoachMessages,
  getCurrentPlan,
  getCustomFoods,
  getCustomWorkouts,
  getDailyLog,
  getRecentActivityDays,
  getRecentDailyLogs,
  getUserDocument,
  getWorkoutHistory,
  markPermissionsPrompted,
  saveCurrentPlan,
  saveCustomWorkoutItem,
  savePhoneVerification,
  saveReminderSettings,
  saveUserOnboarding,
  updateDay7CheckInStatus,
  updateUserPreferences,
  upsertActivityDay,
  upsertDailyLog,
} from './services/firestoreService';
import { generatePlanFromServer } from './services/apiService';
import {
  getDefaultReminderSettings,
  IN_APP_REMINDER_EVENT,
  type InAppReminderAlert,
  registerNotificationTapListener,
  rescheduleAllReminders,
} from './services/remindersService';
import {
  buildStagesFromTotalHours,
  calculateStepCalories,
  calculateStepDistanceKm,
  checkHealthConnectAvailability,
  computeDeterministicStepPlan,
  getSleepQualityLabel,
  HealthConnectAvailability,
  syncTodayFromHealthConnect,
} from './services/healthConnectService';
import { calculateTargets, getTodayDateKey } from './utils/calculations';
import { resolveWorkoutSettings } from './services/workoutFeedbackService';
import {
  ActivityDayRecord,
  AppTab,
  AvatarStyle,
  CoachMessageRecord,
  CustomWorkoutItem,
  DailyLog,
  FitnessPlan,
  FoodItem,
  ReminderSettings,
  SleepStagesBreakdown,
  UserDocument,
  UserPreferences,
  UserProfileAnswers,
  WorkoutDayPlan,
  WorkoutSessionRecord,
} from './types';
import {
  AvatarPresetId,
  CustomWorkoutSplit,
  GpsRunRecord,
  PlanTrack,
  SoloProgressStats,
} from './types/muscleDrive';
import {
  XP_REWARDS,
  applySoloXpPatch,
  createDefaultSoloProgress,
  resolveActivePlanTrack,
} from './data/achievements';
import { COMEBACK_WORKOUT_DAY, getNextBeginnerDay } from './data/beginnerPlan30';
import { matchWarmupCooldownAnimationId } from './data/exerciseCatalog';
import { preloadExerciseVideos } from './utils/videoPreloader';
import { computeStreaksFromSessions } from './utils/soloHelpers';
import {
  clearLocalSoloData,
  deleteCustomSplit,
  deleteGpsRun,
  getCustomSplits,
  getGpsRuns,
  getSoloProgress,
  saveCustomSplit,
  saveGpsRun,
  saveSoloProgress,
} from './services/soloService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SplashScreen } from './components/SplashScreen';
import { LoginScreen } from './components/LoginScreen';
import { OnboardingWizard } from './components/OnboardingWizard';
import { PermissionsScreen } from './components/PermissionsScreen';
import { OfflineIndicator } from './components/PWAControls';
import { HomeTab } from './components/HomeTab';
import { WorkoutTab } from './components/WorkoutTab';
import { FoodTab } from './components/FoodTab';
import { CoachTab } from './components/CoachTab';
import { ProfileTab } from './components/ProfileTab';
import { SupportScreen } from './components/SupportScreen';
import { HelpScreen } from './components/HelpScreen';

function MainApp() {
  const [splashDone, setSplashDone] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [resolvingRedirect, setResolvingRedirect] = useState(() => isRedirectPending());
  const [user, setUser] = useState<AppSessionUser | null>(null);
  const [authError, setAuthError] = useState<AuthUiError | null>(null);

  const [userDoc, setUserDoc] = useState<UserDocument | null>(null);
  const [loadingUserDoc, setLoadingUserDoc] = useState(false);
  const [editingAnswers, setEditingAnswers] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [homeOverlay, setHomeOverlay] = useState<'none' | 'support' | 'help'>('none');
  const [plan, setPlan] = useState<FitnessPlan | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const [todayLog, setTodayLog] = useState<DailyLog>({
    ownerId: '',
    date: getTodayDateKey(),
    waterGlasses: 0,
    steps: 0,
    sleepHours: 0,
    weightKg: null,
    meals: [],
  });
  const [recentLogs, setRecentLogs] = useState<DailyLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const [activityDays, setActivityDays] = useState<ActivityDayRecord[]>([]);
  const [healthConnectStatus, setHealthConnectStatus] = useState<HealthConnectAvailability>({
    available: false,
    installed: false,
    hasPermission: false,
  });
  const [customWorkouts, setCustomWorkouts] = useState<CustomWorkoutItem[]>([]);
  const [customWorkoutsLoading, setCustomWorkoutsLoading] = useState(false);

  const [workoutHistory, setWorkoutHistory] = useState<WorkoutSessionRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [activeSessionDay, setActiveSessionDay] = useState<WorkoutDayPlan | null>(null);

  const [customFoods, setCustomFoods] = useState<FoodItem[]>([]);
  const [coachMessages, setCoachMessages] = useState<CoachMessageRecord[]>([]);
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachPrefill, setCoachPrefill] = useState<string | null>(null);
  const [inAppReminder, setInAppReminder] = useState<InAppReminderAlert | null>(null);

  const [soloProgress, setSoloProgress] = useState<SoloProgressStats>(() =>
    createDefaultSoloProgress()
  );
  const [gpsRuns, setGpsRuns] = useState<GpsRunRecord[]>([]);
  const [customSplits, setCustomSplits] = useState<CustomWorkoutSplit[]>([]);
  const [activeBeginnerDayNum, setActiveBeginnerDayNum] = useState<number | null>(null);
  const [activeIsComeback, setActiveIsComeback] = useState(false);
  const [openRunTrackerSignal, setOpenRunTrackerSignal] = useState(0);

  useEffect(() => {
    const onReminder = (event: Event) => {
      const detail = (event as CustomEvent<InAppReminderAlert>).detail;
      if (detail) {
        setInAppReminder(detail);
      }
    };
    window.addEventListener(IN_APP_REMINDER_EVENT, onReminder);
    return () => window.removeEventListener(IN_APP_REMINDER_EVENT, onReminder);
  }, []);

  const videosPreloadStartedRef = useRef(false);

  useEffect(() => {
    cacheFoodDatabaseOffline();
    const timer = window.setTimeout(() => setSplashDone(true), 1450);
    return () => window.clearTimeout(timer);
  }, []);

  // Preload and cache all 38 hosted MP4 videos once on startup after initial paint
  useEffect(() => {
    if (videosPreloadStartedRef.current) return;

    const collectPriorityIds = (): string[] => {
      const ids: string[] = [];
      const addDay = (day?: { warmup?: string[]; exercises?: Array<{ id?: string; name?: string }>; cooldown?: string[] }) => {
        if (!day) return;
        for (const item of day.warmup || []) {
          const matched = matchWarmupCooldownAnimationId(item);
          if (matched) ids.push(matched);
        }
        for (const ex of day.exercises || []) {
          if (ex.id) ids.push(ex.id);
          if (ex.name) {
            const matched = matchWarmupCooldownAnimationId(ex.name);
            if (matched) ids.push(matched);
          }
        }
        for (const item of day.cooldown || []) {
          const matched = matchWarmupCooldownAnimationId(item);
          if (matched) ids.push(matched);
        }
      };

      const beginnerDay = getNextBeginnerDay(soloProgress.completedBeginnerDays);
      addDay(beginnerDay);
      if (plan?.weeklyWorkouts?.length) {
        const jsDay = new Date().getDay();
        const planIdx = jsDay === 0 ? 6 : jsDay - 1;
        addDay(plan.weeklyWorkouts[planIdx] || plan.weeklyWorkouts[0]);
      }
      return ids;
    };

    const startPreload = () => {
      if (videosPreloadStartedRef.current) return;
      videosPreloadStartedRef.current = true;
      void preloadExerciseVideos(collectPriorityIds());
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(startPreload, { timeout: 100 });
      return () => {
        win.cancelIdleCallback?.(idleId);
      };
    }

    const timeoutId = window.setTimeout(startPreload, 100);
    return () => window.clearTimeout(timeoutId);
  }, []);



  useEffect(() => {
    let active = true;

    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      if (!active) return;
      setUser(buildAppSessionUser(firebaseUser));
      setAuthReady(true);
    });

    resolvePendingGoogleRedirect().then(({ user: redirectUser, error }) => {
      if (!active) return;
      if (redirectUser) {
        setUser(buildAppSessionUser(redirectUser));
        setAuthError(null);
      } else if (error) {
        setAuthError(error);
      }
      setResolvingRedirect(false);
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const syncWatchActivityForUser = useCallback(
    async (
      uid: string,
      docData: UserDocument,
      currentDays: ActivityDayRecord[],
      dayLog?: DailyLog
    ) => {
      const hc = await checkHealthConnectAvailability();
      setHealthConnectStatus(hc);

      const realDays = currentDays.filter(
        (d) => d.source === 'health_connect' || d.source === 'manual'
      );
      const realStepDays = realDays.filter(
        (d) => d.source === 'health_connect' || d.steps > 0
      );
      const realLast7Steps = realStepDays.slice(-7);

      const avg =
        realLast7Steps.length >= 3
          ? Math.round(
              realLast7Steps.reduce((s, d) => s + (d.steps || 0), 0) / realLast7Steps.length
            )
          : 0;
      const stepPlan = computeDeterministicStepPlan({
        sevenDayAvgSteps: avg,
        realDaysCount: realStepDays.length,
        age: docData.profile.age,
        gender: docData.profile.gender,
        weightKg: docData.profile.weightKg,
        targetWeightKg: docData.profile.targetWeightKg,
        goal: docData.profile.goal,
        activityLevel: docData.profile.activityLevel,
        heightCm: docData.profile.heightCm,
      });

      const todayKey = getTodayDateKey();
      const existingToday = realDays.find((d) => d.date === todayKey);
      const synced = await syncTodayFromHealthConnect({
        uid,
        heightCm: docData.profile.heightCm,
        weightKg: docData.profile.weightKg,
        stepGoal: stepPlan.dailyStepGoal,
        fatBurnTargetKcal: stepPlan.fatBurnTargetKcal,
      });

      if (synced.synced) {
        const steps = synced.steps ?? existingToday?.steps ?? 0;
        const sleepHours = synced.sleepHours ?? existingToday?.sleepHours ?? 0;
        const sleepStages =
          synced.sleepStages ??
          existingToday?.sleepStages ??
          (sleepHours > 0 ? buildStagesFromTotalHours(sleepHours) : undefined);
        const bedtime =
          synced.bedtime ?? existingToday?.bedtime ?? (sleepHours > 0 ? '23:15' : undefined);
        const wakeTime =
          synced.wakeTime ?? existingToday?.wakeTime ?? (sleepHours > 0 ? '06:45' : undefined);

        const nextToday: ActivityDayRecord = {
          ownerId: uid,
          date: todayKey,
          steps,
          distanceKm: calculateStepDistanceKm(steps, docData.profile.heightCm),
          caloriesBurned: calculateStepCalories(steps, docData.profile.weightKg),
          stepGoal: stepPlan.dailyStepGoal,
          fatBurnTargetKcal: stepPlan.fatBurnTargetKcal,
          sleepHours,
          sleepQuality: getSleepQualityLabel(sleepHours, sleepStages?.awake ?? 15),
          ...(bedtime ? { bedtime } : {}),
          ...(wakeTime ? { wakeTime } : {}),
          ...(sleepStages ? { sleepStages } : {}),
          source: 'health_connect',
          syncedAt: synced.syncedAt,
        };
        const saved = await upsertActivityDay(uid, nextToday);
        const merged = [
          ...realDays.filter((d) => d.date !== todayKey),
          saved,
        ].sort((a, b) => a.date.localeCompare(b.date));
        setActivityDays(merged);

        if (dayLog && (steps !== dayLog.steps || sleepHours !== dayLog.sleepHours)) {
          const updatedLog = { ...dayLog, steps, sleepHours };
          setTodayLog(updatedLog);
          await upsertDailyLog(uid, todayKey, updatedLog);
        }
      } else {
        setActivityDays(realDays);
      }
    },
    []
  );

  const loadUserWorkspace = useCallback(
    async (uid: string) => {
      setLoadingUserDoc(true);
      try {
        const docData = await getUserDocument(uid);
        setUserDoc(docData);
        if (docData && docData.onboardingCompleted) {
          setPlanLoading(true);
          setLogsLoading(true);
          setHistoryLoading(true);
          setCoachLoading(true);
          setCustomWorkoutsLoading(true);

          const dateKey = getTodayDateKey();
          const [
            planData,
            dayLog,
            recent,
            history,
            coach,
            custom,
            actDays,
            cwItems,
            soloData,
            runsData,
            splitsData,
          ] = await Promise.all([
            getCurrentPlan(uid),
            getDailyLog(uid, dateKey),
            getRecentDailyLogs(uid, 21),
            getWorkoutHistory(uid),
            getCoachMessages(uid),
            getCustomFoods(uid),
            getRecentActivityDays(uid, 14),
            getCustomWorkouts(uid),
            getSoloProgress(uid),
            getGpsRuns(uid),
            getCustomSplits(uid),
          ]);

          setPlan(planData);
          setTodayLog(dayLog);
          setRecentLogs(recent);
          setWorkoutHistory(history);
          setCoachMessages(coach);
          setCustomFoods(custom);
          setCustomWorkouts(cwItems);
          setSoloProgress(soloData);
          setGpsRuns(runsData);
          setCustomSplits(splitsData);

          await syncWatchActivityForUser(uid, docData, actDays, dayLog);
        }
      } catch (err) {
        setAuthError(formatAuthError(err));
      } finally {
        setLoadingUserDoc(false);
        setPlanLoading(false);
        setLogsLoading(false);
        setHistoryLoading(false);
        setCoachLoading(false);
        setCustomWorkoutsLoading(false);
      }
    },
    [syncWatchActivityForUser]
  );

  useEffect(() => {
    if (!authReady || !user) {
      setUserDoc(null);
      setPlan(null);
      setActivityDays([]);
      setCustomWorkouts([]);
      setSoloProgress(createDefaultSoloProgress());
      setGpsRuns([]);
      setCustomSplits([]);
      return;
    }
    loadUserWorkspace(user.uid);
  }, [authReady, user, loadUserWorkspace]);

  const isOnboarded = Boolean(userDoc && userDoc.onboardingCompleted);
  const effectiveReminders = useMemo(
    () => (userDoc?.onboardingCompleted ? userDoc.reminders ?? getDefaultReminderSettings(userDoc.profile) : null),
    [userDoc?.onboardingCompleted, userDoc?.reminders, userDoc?.profile]
  );
  const reminderSettingsKey = useMemo(
    () => (effectiveReminders ? JSON.stringify(effectiveReminders) : ''),
    [effectiveReminders]
  );

  const userRef = useRef(user);
  const userDocRef = useRef(userDoc);
  const activityDaysRef = useRef(activityDays);
  const todayLogRef = useRef(todayLog);
  const remindersRef = useRef(effectiveReminders);
  const syncWatchActivityForUserRef = useRef(syncWatchActivityForUser);

  useEffect(() => {
    userRef.current = user;
    userDocRef.current = userDoc;
    activityDaysRef.current = activityDays;
    todayLogRef.current = todayLog;
    remindersRef.current = effectiveReminders;
    syncWatchActivityForUserRef.current = syncWatchActivityForUser;
  });

  // Reschedule local reminders only when reminder settings actually change
  useEffect(() => {
    if (!reminderSettingsKey || !remindersRef.current) return;
    rescheduleAllReminders(remindersRef.current);
  }, [reminderSettingsKey]);

  // Register notification tap listener once per onboarded session
  useEffect(() => {
    if (!isOnboarded) return;
    let active = true;
    let removeTapListener: (() => void) | null = null;
    registerNotificationTapListener((tab) => {
      if (!active) return;
      setHomeOverlay('none');
      setActiveTab(tab);
    }).then((cleanup) => {
      if (active) {
        removeTapListener = cleanup;
      } else {
        cleanup?.();
      }
    });
    return () => {
      active = false;
      removeTapListener?.();
    };
  }, [isOnboarded]);

  // Register Capacitor foreground resume listener independently of log/activity updates
  useEffect(() => {
    if (!isOnboarded || !Capacitor.isNativePlatform()) return;
    let active = true;
    let appStateHandle: { remove: () => Promise<void> } | null = null;
    CapacitorApp.addListener('appStateChange', (state) => {
      if (!state.isActive) return;
      if (remindersRef.current) {
        rescheduleAllReminders(remindersRef.current);
      }
      const currentUser = userRef.current;
      const currentDoc = userDocRef.current;
      if (currentUser && currentDoc) {
        syncWatchActivityForUserRef.current(
          currentUser.uid,
          currentDoc,
          activityDaysRef.current,
          todayLogRef.current
        );
      }
    })
      .then((h) => {
        if (active) {
          appStateHandle = h;
        } else {
          h.remove();
        }
      })
      .catch(() => {
        // Ignore listener failure
      });

    return () => {
      active = false;
      appStateHandle?.remove();
    };
  }, [isOnboarded, user?.uid]);

  const handleGoogleLogin = async (options?: { forceRedirect?: boolean }) => {
    setAuthError(null);
    await signInWithGoogleSmart(options);
  };

  const handleGuestLogin = async () => {
    setAuthError(null);
    const guestSession = await signInAsGuestOrBeta();
    setUser(guestSession);
  };

  const handleLogout = async () => {
    await signOutSession();
    setUser(null);
    setUserDoc(null);
    setPlan(null);
    setHomeOverlay('none');
    setActiveTab('home');
    setEditingAnswers(false);
    setSoloProgress(createDefaultSoloProgress());
    setGpsRuns([]);
    setCustomSplits([]);
    setActiveBeginnerDayNum(null);
    setActiveIsComeback(false);
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    await deleteAllUserDataAndAccount(user.firebaseUser, user.uid);
    clearLocalSoloData(user.uid);
    setUser(null);
    setUserDoc(null);
    setPlan(null);
    setActivityDays([]);
    setCustomWorkouts([]);
    setSoloProgress(createDefaultSoloProgress());
    setGpsRuns([]);
    setCustomSplits([]);
    setActiveBeginnerDayNum(null);
    setActiveIsComeback(false);
    setHomeOverlay('none');
    setActiveTab('home');
    setEditingAnswers(false);
  };

  const handleCompleteOnboarding = async (
    answers: UserProfileAnswers,
    avatarStyle: AvatarStyle
  ) => {
    if (!user) return;
    const targets = calculateTargets(answers);
    const savedDoc = await saveUserOnboarding(
      user.uid,
      user.email || '',
      user.displayName || answers.name,
      answers,
      targets,
      userDoc?.preferences,
      avatarStyle
    );
    setUserDoc(savedDoc);

    setPlanLoading(true);
    setPlanError(null);
    try {
      let generated: Omit<FitnessPlan, 'ownerId' | 'generatedAt' | 'updatedAt'>;
      if (user.firebaseUser) {
        try {
          generated = await generatePlanFromServer(answers, targets);
        } catch (aiErr) {
          if (user.isLocalBeta) {
            generated = buildLocalBetaPlan(answers, targets);
          } else {
            throw aiErr;
          }
        }
      } else {
        generated = buildLocalBetaPlan(answers, targets);
      }
      const savedPlan = await saveCurrentPlan(user.uid, generated);
      setPlan(savedPlan);
    } catch (err) {
      setPlanError(
        err instanceof Error ? err.message : 'Plan generation failed. Tap Regenerate plan to retry.'
      );
      throw err;
    } finally {
      setPlanLoading(false);
    }

    setEditingAnswers(false);
    await loadUserWorkspace(user.uid);
    setActiveTab('workout');
  };

  const handleRegeneratePlan = async () => {
    if (!user || !userDoc) return;
    setPlanLoading(true);
    setPlanError(null);
    try {
      const targets = calculateTargets(userDoc.profile);
      let generated: Omit<FitnessPlan, 'ownerId' | 'generatedAt' | 'updatedAt'>;
      if (user.firebaseUser) {
        try {
          generated = await generatePlanFromServer(userDoc.profile, targets);
        } catch (aiErr) {
          if (user.isLocalBeta) {
            generated = buildLocalBetaPlan(userDoc.profile, targets);
          } else {
            throw aiErr;
          }
        }
      } else {
        generated = buildLocalBetaPlan(userDoc.profile, targets);
      }
      const savedPlan = await saveCurrentPlan(user.uid, generated);
      setPlan(savedPlan);
    } catch (err) {
      setPlanError(
        err instanceof Error ? err.message : 'Could not regenerate plan. Please try again.'
      );
    } finally {
      setPlanLoading(false);
    }
  };

  const awardSoloUpdate = useCallback(
    async (
      xpDelta: number,
      patch?: Partial<SoloProgressStats>,
      extras?: { customSplitsCount?: number }
    ) => {
      if (!user) return;
      const { next } = applySoloXpPatch(soloProgress, xpDelta, patch, {
        customSplitsCount: extras?.customSplitsCount ?? customSplits.length,
      });
      setSoloProgress(next);
      await saveSoloProgress(user.uid, next);
    },
    [user, soloProgress, customSplits.length]
  );

  const handleUpdateLog = async (updated: DailyLog) => {
    if (!user) return;
    const withOwner = { ...updated, ownerId: user.uid };
    setTodayLog(withOwner);
    await upsertDailyLog(user.uid, withOwner.date, withOwner);
    setRecentLogs((prev) => {
      const exists = prev.some((l) => l.date === withOwner.date);
      if (exists) return prev.map((l) => (l.date === withOwner.date ? withOwner : l));
      return [...prev, withOwner];
    });

    if (userDoc) {
      const todayKey = getTodayDateKey();
      const targetGlasses = Math.max(6, Math.round((userDoc.targets.waterLitres * 1000) / 250));
      const sameDay = soloProgress.dailyXpDate === todayKey;
      const waterAlready = sameDay && soloProgress.dailyWaterXpAwarded;
      const mealsAlready = sameDay && soloProgress.dailyMealsXpAwarded;
      const dailyRunAlready = sameDay ? soloProgress.dailyRunXpAwarded : 0;

      const grantWater = !waterAlready && withOwner.waterGlasses >= targetGlasses;
      const grantMeals = !mealsAlready && withOwner.meals.length >= 2;
      if (grantWater || grantMeals || !sameDay) {
        const xpGain =
          (grantWater ? XP_REWARDS.WATER_GOAL : 0) +
          (grantMeals ? XP_REWARDS.TWO_MEALS_LOGGED : 0);
        await awardSoloUpdate(xpGain, {
          dailyXpDate: todayKey,
          dailyWaterXpAwarded: waterAlready || grantWater,
          dailyMealsXpAwarded: mealsAlready || grantMeals,
          dailyRunXpAwarded: dailyRunAlready,
        });
      }
    }
  };

  const handleSyncFromWatch = async () => {
    if (!user || !userDoc) return;
    await syncWatchActivityForUser(user.uid, userDoc, activityDays, todayLog);
  };

  const handleSaveManualActivity = async (patch: {
    steps?: number;
    sleepHours?: number;
    bedtime?: string;
    wakeTime?: string;
    sleepStages?: SleepStagesBreakdown;
  }) => {
    if (!user || !userDoc) return;
    const todayKey = getTodayDateKey();
    const realDays = activityDays.filter(
      (d) => d.source === 'health_connect' || d.source === 'manual'
    );
    const existing = realDays.find((d) => d.date === todayKey);

    const realStepDays = realDays.filter(
      (d) => d.source === 'health_connect' || d.steps > 0
    );
    const realLast7Steps = realStepDays.slice(-7);
    const avg =
      realLast7Steps.length >= 3
        ? Math.round(
            realLast7Steps.reduce((s, d) => s + (d.steps || 0), 0) / realLast7Steps.length
          )
        : 0;
    const stepPlan = computeDeterministicStepPlan({
      sevenDayAvgSteps: avg,
      realDaysCount: realStepDays.length,
      age: userDoc.profile.age,
      gender: userDoc.profile.gender,
      weightKg: userDoc.profile.weightKg,
      targetWeightKg: userDoc.profile.targetWeightKg,
      goal: userDoc.profile.goal,
      activityLevel: userDoc.profile.activityLevel,
      heightCm: userDoc.profile.heightCm,
    });

    const nextSteps = patch.steps ?? existing?.steps ?? (todayLog.steps > 0 ? todayLog.steps : 0);
    const nextSleepHours =
      patch.sleepHours ?? existing?.sleepHours ?? (todayLog.sleepHours > 0 ? todayLog.sleepHours : 0);
    const nextStages =
      patch.sleepStages ??
      existing?.sleepStages ??
      (nextSleepHours > 0 ? buildStagesFromTotalHours(nextSleepHours) : undefined);
    const nextBedtime = patch.bedtime ?? existing?.bedtime;
    const nextWakeTime = patch.wakeTime ?? existing?.wakeTime;

    const saved = await upsertActivityDay(user.uid, {
      date: todayKey,
      steps: nextSteps,
      distanceKm: calculateStepDistanceKm(nextSteps, userDoc.profile.heightCm),
      caloriesBurned: calculateStepCalories(nextSteps, userDoc.profile.weightKg),
      stepGoal: stepPlan.dailyStepGoal,
      fatBurnTargetKcal: stepPlan.fatBurnTargetKcal,
      sleepHours: nextSleepHours,
      sleepQuality: getSleepQualityLabel(nextSleepHours, nextStages?.awake ?? 15),
      ...(nextBedtime ? { bedtime: nextBedtime } : {}),
      ...(nextWakeTime ? { wakeTime: nextWakeTime } : {}),
      ...(nextStages ? { sleepStages: nextStages } : {}),
      source: 'manual',
      syncedAt: new Date().toISOString(),
    });

    setActivityDays((prev) =>
      [
        ...prev.filter(
          (d) => (d.source === 'health_connect' || d.source === 'manual') && d.date !== todayKey
        ),
        saved,
      ].sort((a, b) => a.date.localeCompare(b.date))
    );

    await handleUpdateLog({
      ...todayLog,
      steps: nextSteps,
      sleepHours: nextSleepHours,
    });
  };

  const handleSaveCustomWorkout = async (
    item: Omit<CustomWorkoutItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => {
    if (!user) return;
    const saved = await saveCustomWorkoutItem(user.uid, item);
    setCustomWorkouts((prev) => {
      const exists = prev.some((w) => w.id === saved.id);
      const next = exists
        ? prev.map((w) => (w.id === saved.id ? saved : w))
        : [...prev, saved];
      return next.sort((a, b) => a.order - b.order);
    });
  };

  const handleDeleteCustomWorkout = async (workoutId: string) => {
    if (!user) return;
    await deleteCustomWorkoutItem(user.uid, workoutId);
    setCustomWorkouts((prev) => prev.filter((w) => w.id !== workoutId));
  };

  const handleReorderCustomWorkout = async (workoutId: string, direction: 'up' | 'down') => {
    if (!user) return;
    const idx = customWorkouts.findIndex((w) => w.id === workoutId);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= customWorkouts.length) return;

    const reordered = [...customWorkouts];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, moved);
    const normalized = reordered.map((item, i) => ({ ...item, order: i }));
    setCustomWorkouts(normalized);

    await Promise.all([
      saveCustomWorkoutItem(user.uid, normalized[idx]),
      saveCustomWorkoutItem(user.uid, normalized[swapIdx]),
    ]);
  };

  const handleFinishWorkout = async (
    record: Omit<WorkoutSessionRecord, 'id' | 'ownerId' | 'completedAt'>
  ) => {
    if (!user) return;
    const created = await addWorkoutSession(user.uid, record);
    const nextHistory = [created, ...workoutHistory];
    setWorkoutHistory(nextHistory);

    const { currentStreak, longestStreak } = computeStreaksFromSessions(nextHistory);
    const xpGain = activeIsComeback
      ? XP_REWARDS.COMEBACK_COMPLETE
      : activeBeginnerDayNum
        ? XP_REWARDS.BEGINNER_DAY_COMPLETE
        : XP_REWARDS.WORKOUT_COMPLETE;

    const completedBeginnerDays = activeBeginnerDayNum
      ? Array.from(new Set([...(soloProgress.completedBeginnerDays || []), activeBeginnerDayNum]))
      : soloProgress.completedBeginnerDays || [];

    await awardSoloUpdate(xpGain, {
      workoutsCompleted: (soloProgress.workoutsCompleted || 0) + 1,
      currentStreakDays: currentStreak,
      longestStreakDays: Math.max(soloProgress.longestStreakDays || 0, longestStreak),
      comebacksCompleted: (soloProgress.comebacksCompleted || 0) + (activeIsComeback ? 1 : 0),
      completedBeginnerDays,
    });
    setActiveBeginnerDayNum(null);
    setActiveIsComeback(false);
  };

  const handleSaveGpsRun = async (run: Omit<GpsRunRecord, 'id' | 'ownerId'>) => {
    if (!user) return;
    const saved = await saveGpsRun(user.uid, run);
    setGpsRuns((prev) => [saved, ...prev]);

    const todayKey = getTodayDateKey();
    const sameDay = soloProgress.dailyXpDate === todayKey;
    const alreadyRunXp = sameDay ? (soloProgress.dailyRunXpAwarded ?? 0) : 0;
    const rawXp = Math.round(Math.max(0, run.distanceKm) * XP_REWARDS.GPS_RUN_PER_KM);
    const xpGain = Math.max(0, Math.min(XP_REWARDS.GPS_RUN_DAILY_CAP - alreadyRunXp, rawXp));

    await awardSoloUpdate(xpGain, {
      totalRunKm: Number(((soloProgress.totalRunKm || 0) + Math.max(0, run.distanceKm)).toFixed(2)),
      dailyXpDate: todayKey,
      dailyWaterXpAwarded: sameDay ? Boolean(soloProgress.dailyWaterXpAwarded) : false,
      dailyMealsXpAwarded: sameDay ? Boolean(soloProgress.dailyMealsXpAwarded) : false,
      dailyRunXpAwarded: alreadyRunXp + xpGain,
    });
  };

  const handleDeleteGpsRun = async (runId: string) => {
    if (!user) return;
    await deleteGpsRun(user.uid, runId);
    setGpsRuns((prev) => prev.filter((r) => r.id !== runId));
  };

  const handleSaveCustomSplit = async (
    split: Omit<CustomWorkoutSplit, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => {
    if (!user) return;
    const saved = await saveCustomSplit(user.uid, split);
    const exists = customSplits.some((s) => s.id === saved.id);
    const nextSplits = exists
      ? customSplits.map((s) => (s.id === saved.id ? saved : s))
      : [saved, ...customSplits];
    setCustomSplits(nextSplits);
    await awardSoloUpdate(0, {}, { customSplitsCount: nextSplits.length });
  };

  const handleDeleteCustomSplit = async (splitId: string) => {
    if (!user) return;
    await deleteCustomSplit(user.uid, splitId);
    setCustomSplits((prev) => prev.filter((s) => s.id !== splitId));
  };

  const handleSelectAvatarPreset = async (preset: AvatarPresetId) => {
    if (!user) return;
    await awardSoloUpdate(0, { avatarPresetId: preset });
  };

  const handleChangePlanTrack = async (track: PlanTrack) => {
    if (!user) return;
    await awardSoloUpdate(0, { activePlanTrack: track });
  };

  const handleCreateCustomFood = async (food: {
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }): Promise<FoodItem> => {
    if (!user) throw new Error('Not signed in');
    const created = await createCustomFood(user.uid, food);
    setCustomFoods((prev) => [created, ...prev]);
    return created;
  };

  const handlePersistCoachMessage = async (role: 'user' | 'assistant', text: string) => {
    if (!user) return;
    const saved = await addCoachMessage(user.uid, role, text);
    setCoachMessages((prev) => [...prev, saved]);
  };

  const handleClearCoachHistory = async () => {
    if (!user) return;
    await clearCoachHistory(user.uid);
    setCoachMessages([]);
  };

  const handleUpdatePreferences = async (prefs: UserPreferences) => {
    if (!user || !userDoc) return;
    setUserDoc({ ...userDoc, preferences: prefs });
    await updateUserPreferences(user.uid, prefs);
  };

  const handleSaveDefaultRestSeconds = async (seconds: number) => {
    if (!user || !userDoc) return;
    const currentWorkout = resolveWorkoutSettings(userDoc.preferences.workoutSettings);
    const nextPrefs: UserPreferences = {
      ...userDoc.preferences,
      workoutSettings: {
        ...currentWorkout,
        defaultRestSeconds: Math.min(120, Math.max(10, Math.round(seconds))),
      },
    };
    setUserDoc({ ...userDoc, preferences: nextPrefs });
    await updateUserPreferences(user.uid, nextPrefs);
  };

  const handleSavePhoneVerification = async (phoneNumber: string) => {
    if (!user || !userDoc) return;
    await savePhoneVerification(user.uid, phoneNumber, true);
    setUserDoc({ ...userDoc, phoneNumber, phoneVerified: true });
  };

  const handleSaveReminders = async (reminders: ReminderSettings) => {
    if (!user || !userDoc) return;
    setUserDoc({ ...userDoc, reminders });
    await saveReminderSettings(user.uid, reminders);
  };

  const handleCompletePermissionsFlow = async () => {
    if (!user || !userDoc) return;
    await markPermissionsPrompted(user.uid);
    setUserDoc({ ...userDoc, permissionsPrompted: true });
  };

  const handleDay7Status = async (status: 'completed' | 'dismissed') => {
    if (!user || !userDoc) return;
    const nowIso = new Date().toISOString();
    setUserDoc({
      ...userDoc,
      ...(status === 'completed'
        ? { day7CheckInCompletedAt: nowIso }
        : { day7CheckInDismissedAt: nowIso }),
    });
    await updateDay7CheckInStatus(user.uid, status);
  };

  const handleStartWorkout = (day: WorkoutDayPlan) => {
    setHomeOverlay('none');
    setActiveBeginnerDayNum(null);
    setActiveIsComeback(false);
    setActiveSessionDay(day);
    setActiveTab('workout');
  };

  const handleStartBeginnerDay = (day: WorkoutDayPlan, dayNumber: number) => {
    setHomeOverlay('none');
    setActiveBeginnerDayNum(dayNumber);
    setActiveIsComeback(false);
    setActiveSessionDay(day);
    setActiveTab('workout');
  };

  const handleStartComebackWorkout = () => {
    setHomeOverlay('none');
    setActiveBeginnerDayNum(null);
    setActiveIsComeback(true);
    setActiveSessionDay(COMEBACK_WORKOUT_DAY);
    setActiveTab('workout');
  };

  const handleOpenRunTracker = () => {
    setHomeOverlay('none');
    setActiveTab('workout');
    setOpenRunTrackerSignal((n) => n + 1);
  };

  if (!splashDone || !authReady || (user && loadingUserDoc && !userDoc)) {
    return <SplashScreen />;
  }

  if (!user) {
    return (
      <LoginScreen
        onGoogleLogin={handleGoogleLogin}
        onGuestLogin={handleGuestLogin}
        externalError={authError}
        resolvingRedirect={resolvingRedirect}
      />
    );
  }

  if (!userDoc || !userDoc.onboardingCompleted || editingAnswers) {
    return (
      <OnboardingWizard
        initialAnswers={userDoc?.profile}
        initialAvatarStyle={userDoc?.avatarStyle}
        defaultName={user.displayName || ''}
        isEditing={editingAnswers}
        onCancelEdit={editingAnswers ? () => setEditingAnswers(false) : undefined}
        onSubmitPlan={handleCompleteOnboarding}
      />
    );
  }

  if (!userDoc.permissionsPrompted) {
    return (
      <PermissionsScreen
        mode="onboarding"
        onCompleteOnboardingFlow={handleCompletePermissionsFlow}
      />
    );
  }

  const foodNameDisplay = 'en' as const;
  const effectivePlanTrack: PlanTrack = resolveActivePlanTrack(
    soloProgress,
    userDoc.profile.experience
  );

  const navItems: Array<{ id: AppTab; label: string; icon: typeof Home }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'workout', label: 'Workout', icon: Dumbbell },
    { id: 'food', label: 'Food', icon: Utensils },
    { id: 'coach', label: 'Coach', icon: MessageCircle },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <OfflineIndicator />

      {inAppReminder && (
        <div className="fixed top-4 left-4 right-4 z-50 max-w-md mx-auto rounded-2xl bg-[#0D0D0D] border border-[#22C55E] p-3.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setHomeOverlay('none');
              setActiveTab(inAppReminder.targetTab);
              setInAppReminder(null);
            }}
            className="flex items-center gap-3 text-left min-w-0 flex-1"
          >
            <div className="w-9 h-9 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">{inAppReminder.title}</div>
              <div className="text-xs text-[#A1A1AA] truncate">{inAppReminder.body}</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setInAppReminder(null)}
            className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-[#A1A1AA]"
            aria-label="Dismiss reminder"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 pt-5 pb-24">
        {activeTab === 'home' && homeOverlay === 'support' && (
          <SupportScreen
            onBack={() => setHomeOverlay('none')}
            onBackToHome={() => setHomeOverlay('none')}
          />
        )}

        {activeTab === 'home' && homeOverlay === 'help' && (
          <HelpScreen onBack={() => setHomeOverlay('none')} />
        )}

        {activeTab === 'home' && homeOverlay === 'none' && (
          <HomeTab
            userDoc={userDoc}
            todayLog={todayLog}
            recentLogs={recentLogs}
            activityDays={activityDays}
            customWorkouts={customWorkouts}
            customWorkoutsLoading={customWorkoutsLoading}
            healthConnectStatus={healthConnectStatus}
            plan={plan}
            workoutHistory={workoutHistory}
            loading={logsLoading}
            onUpdateLog={handleUpdateLog}
            onStartWorkout={handleStartWorkout}
            onGoToPlan={() => setActiveTab('workout')}
            onOpenSupport={() => setHomeOverlay('support')}
            onOpenHelp={() => setHomeOverlay('help')}
            onSyncFromWatch={handleSyncFromWatch}
            onSaveManualActivity={handleSaveManualActivity}
            onSaveCustomWorkout={handleSaveCustomWorkout}
            onDeleteCustomWorkout={handleDeleteCustomWorkout}
            onReorderCustomWorkout={handleReorderCustomWorkout}
            onDay7Completed={() => handleDay7Status('completed')}
            onDay7Dismiss={() => handleDay7Status('dismissed')}
            soloProgress={soloProgress}
            activePlanTrack={effectivePlanTrack}
            customSplits={customSplits}
            onSaveCustomSplit={handleSaveCustomSplit}
            onDeleteCustomSplit={handleDeleteCustomSplit}
            onStartBeginnerDay={handleStartBeginnerDay}
            onStartComebackWorkout={handleStartComebackWorkout}
            onOpenRunTracker={handleOpenRunTracker}
          />
        )}

        {activeTab === 'workout' && (
          <WorkoutTab
            uid={user.uid}
            plan={plan}
            planLoading={planLoading}
            planError={planError}
            history={workoutHistory}
            historyLoading={historyLoading}
            activeSessionDay={activeSessionDay}
            userWeightKg={userDoc.profile.weightKg}
            workoutSettings={resolveWorkoutSettings(userDoc.preferences.workoutSettings)}
            foodNameDisplay={foodNameDisplay}
            soloProgress={soloProgress}
            activePlanTrack={effectivePlanTrack}
            onChangePlanTrack={handleChangePlanTrack}
            userExperience={userDoc.profile.experience}
            gpsRuns={gpsRuns}
            openRunTrackerSignal={openRunTrackerSignal}
            onSaveGpsRun={handleSaveGpsRun}
            onDeleteGpsRun={handleDeleteGpsRun}
            onStartBeginnerDay={handleStartBeginnerDay}
            customWorkouts={customWorkouts}
            customWorkoutsLoading={customWorkoutsLoading}
            onSaveCustomWorkout={handleSaveCustomWorkout}
            onDeleteCustomWorkout={handleDeleteCustomWorkout}
            onReorderCustomWorkout={handleReorderCustomWorkout}
            customSplits={customSplits}
            onSaveCustomSplit={handleSaveCustomSplit}
            onDeleteCustomSplit={handleDeleteCustomSplit}
            onSelectSessionDay={(day) => {
              if (!day) {
                setActiveBeginnerDayNum(null);
                setActiveIsComeback(false);
              }
              setActiveSessionDay(day);
            }}
            onFinishWorkout={handleFinishWorkout}
            onSaveDefaultRestSeconds={handleSaveDefaultRestSeconds}
            onAskCoachAboutExercise={(exerciseName) => {
              setCoachPrefill(
                `Explain proper form, breathing cues, and beginner modifications for ${exerciseName}.`
              );
              setHomeOverlay('none');
              setActiveTab('coach');
            }}
            onRegeneratePlan={handleRegeneratePlan}
            onEditAnswers={() => setEditingAnswers(true)}
          />
        )}

        {activeTab === 'food' && (
          <FoodTab
            todayLog={todayLog}
            targets={userDoc.targets}
            customFoods={customFoods}
            loading={logsLoading}
            foodNameDisplay={foodNameDisplay}
            onUpdateLog={handleUpdateLog}
            onCreateCustomFood={handleCreateCustomFood}
          />
        )}

        {activeTab === 'coach' && (
          <CoachTab
            profile={userDoc.profile}
            targets={userDoc.targets}
            todayLog={todayLog}
            messages={coachMessages}
            loading={coachLoading}
            isGuestMode={Boolean(user.isLocalBeta || user.isAnonymous)}
            prefillPrompt={coachPrefill}
            onConsumePrefill={() => setCoachPrefill(null)}
            onPersistMessage={handlePersistCoachMessage}
            onClearHistory={handleClearCoachHistory}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileTab
            userDoc={userDoc}
            soloProgress={soloProgress}
            onSelectAvatarPreset={handleSelectAvatarPreset}
            onEditAnswers={() => setEditingAnswers(true)}
            onUpdatePreferences={handleUpdatePreferences}
            onSavePhoneVerification={handleSavePhoneVerification}
            onSaveReminders={handleSaveReminders}
            onGoHome={() => {
              setHomeOverlay('none');
              setActiveTab('home');
            }}
            onLogout={handleLogout}
            onDeleteAccount={handleDeleteAccount}
          />
        )}
      </main>

      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-black border-t border-[#222222] pb-safe"
      >
        <div className="max-w-4xl mx-auto grid grid-cols-5 h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setHomeOverlay('none');
                  setActiveTab(item.id);
                }}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[#22C55E]' : 'text-[#A1A1AA]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
