import { useCallback, useEffect, useState } from 'react';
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
  buildSampleWeekActivity,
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
  const [inAppReminder, setInAppReminder] = useState<InAppReminderAlert | null>(null);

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

  useEffect(() => {
    cacheFoodDatabaseOffline();
    const timer = window.setTimeout(() => setSplashDone(true), 1450);
    return () => window.clearTimeout(timer);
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

      let workingDays = currentDays;
      if (workingDays.length === 0) {
        workingDays = buildSampleWeekActivity({
          uid,
          heightCm: docData.profile.heightCm,
          weightKg: docData.profile.weightKg,
          targetWeightKg: docData.profile.targetWeightKg,
          age: docData.profile.age,
          gender: docData.profile.gender,
          goal: docData.profile.goal,
          activityLevel: docData.profile.activityLevel,
          defaultSleepHours: docData.profile.sleepHours,
        });
      }

      const avg = Math.round(
        workingDays.reduce((s, d) => s + (d.steps || 0), 0) / Math.max(1, workingDays.length)
      );
      const stepPlan = computeDeterministicStepPlan({
        sevenDayAvgSteps: avg,
        age: docData.profile.age,
        gender: docData.profile.gender,
        weightKg: docData.profile.weightKg,
        targetWeightKg: docData.profile.targetWeightKg,
        goal: docData.profile.goal,
        activityLevel: docData.profile.activityLevel,
        heightCm: docData.profile.heightCm,
      });

      const todayKey = getTodayDateKey();
      const existingToday = workingDays.find((d) => d.date === todayKey);
      const synced = await syncTodayFromHealthConnect({
        uid,
        heightCm: docData.profile.heightCm,
        weightKg: docData.profile.weightKg,
        stepGoal: stepPlan.dailyStepGoal,
        fatBurnTargetKcal: stepPlan.fatBurnTargetKcal,
      });

      if (synced.synced) {
        const steps = synced.steps ?? existingToday?.steps ?? 0;
        const sleepHours = synced.sleepHours ?? existingToday?.sleepHours ?? docData.profile.sleepHours;
        const sleepStages =
          synced.sleepStages ?? existingToday?.sleepStages ?? buildStagesFromTotalHours(sleepHours);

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
          bedtime: synced.bedtime ?? existingToday?.bedtime ?? '23:15',
          wakeTime: synced.wakeTime ?? existingToday?.wakeTime ?? '06:45',
          sleepStages,
          source: 'health_connect',
          syncedAt: synced.syncedAt,
        };
        const saved = await upsertActivityDay(uid, nextToday);
        const merged = [
          ...workingDays.filter((d) => d.date !== todayKey),
          saved,
        ].sort((a, b) => a.date.localeCompare(b.date));
        setActivityDays(merged);

        if (dayLog && (steps !== dayLog.steps || sleepHours !== dayLog.sleepHours)) {
          const updatedLog = { ...dayLog, steps, sleepHours };
          setTodayLog(updatedLog);
          await upsertDailyLog(uid, todayKey, updatedLog);
        }
      } else {
        setActivityDays(workingDays);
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
          const [planData, dayLog, recent, history, coach, custom, actDays, cwItems] =
            await Promise.all([
              getCurrentPlan(uid),
              getDailyLog(uid, dateKey),
              getRecentDailyLogs(uid, 21),
              getWorkoutHistory(uid),
              getCoachMessages(uid),
              getCustomFoods(uid),
              getRecentActivityDays(uid, 14),
              getCustomWorkouts(uid),
            ]);

          setPlan(planData);
          setTodayLog(dayLog);
          setRecentLogs(recent);
          setWorkoutHistory(history);
          setCoachMessages(coach);
          setCustomFoods(custom);
          setCustomWorkouts(cwItems);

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
      return;
    }
    loadUserWorkspace(user.uid);
  }, [authReady, user, loadUserWorkspace]);

  useEffect(() => {
    if (!userDoc || !userDoc.onboardingCompleted) return;
    const effectiveReminders =
      userDoc.reminders ?? getDefaultReminderSettings(userDoc.profile);
    rescheduleAllReminders(effectiveReminders);

    let removeTapListener: (() => void) | null = null;
    registerNotificationTapListener((tab) => {
      setHomeOverlay('none');
      setActiveTab(tab);
    }).then((cleanup) => {
      removeTapListener = cleanup;
    });

    let appStateHandle: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener('appStateChange', (state) => {
        if (state.isActive) {
          rescheduleAllReminders(effectiveReminders);
          if (user) {
            syncWatchActivityForUser(user.uid, userDoc, activityDays, todayLog);
          }
        }
      })
        .then((h) => {
          appStateHandle = h;
        })
        .catch(() => {
          // Ignore listener failure
        });
    }

    return () => {
      removeTapListener?.();
      appStateHandle?.remove();
    };
  }, [userDoc, user, activityDays, todayLog, syncWatchActivityForUser]);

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
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    await deleteAllUserDataAndAccount(user.firebaseUser, user.uid);
    setUser(null);
    setUserDoc(null);
    setPlan(null);
    setActivityDays([]);
    setCustomWorkouts([]);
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
    const existing =
      activityDays.find((d) => d.date === todayKey) ||
      activityDays[activityDays.length - 1];

    const avg = Math.round(
      activityDays.reduce((s, d) => s + (d.steps || 0), 0) / Math.max(1, activityDays.length)
    );
    const stepPlan = computeDeterministicStepPlan({
      sevenDayAvgSteps: avg,
      age: userDoc.profile.age,
      gender: userDoc.profile.gender,
      weightKg: userDoc.profile.weightKg,
      targetWeightKg: userDoc.profile.targetWeightKg,
      goal: userDoc.profile.goal,
      activityLevel: userDoc.profile.activityLevel,
      heightCm: userDoc.profile.heightCm,
    });

    const nextSteps = patch.steps ?? existing?.steps ?? todayLog.steps ?? 0;
    const nextSleepHours =
      patch.sleepHours ?? existing?.sleepHours ?? todayLog.sleepHours ?? userDoc.profile.sleepHours;
    const nextStages =
      patch.sleepStages ?? existing?.sleepStages ?? buildStagesFromTotalHours(nextSleepHours);

    const saved = await upsertActivityDay(user.uid, {
      date: todayKey,
      steps: nextSteps,
      distanceKm: calculateStepDistanceKm(nextSteps, userDoc.profile.heightCm),
      caloriesBurned: calculateStepCalories(nextSteps, userDoc.profile.weightKg),
      stepGoal: stepPlan.dailyStepGoal,
      fatBurnTargetKcal: stepPlan.fatBurnTargetKcal,
      sleepHours: nextSleepHours,
      sleepQuality: getSleepQualityLabel(nextSleepHours, nextStages?.awake ?? 15),
      bedtime: patch.bedtime ?? existing?.bedtime ?? '23:15',
      wakeTime: patch.wakeTime ?? existing?.wakeTime ?? '06:45',
      sleepStages: nextStages,
      source: 'manual',
      syncedAt: new Date().toISOString(),
    });

    setActivityDays((prev) =>
      [...prev.filter((d) => d.date !== todayKey), saved].sort((a, b) =>
        a.date.localeCompare(b.date)
      )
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
    setWorkoutHistory((prev) => [created, ...prev]);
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
    setActiveSessionDay(day);
    setActiveTab('workout');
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

  const foodNameDisplay = userDoc.preferences.foodNameDisplay ?? 'both';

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
          />
        )}

        {activeTab === 'workout' && (
          <WorkoutTab
            plan={plan}
            planLoading={planLoading}
            planError={planError}
            history={workoutHistory}
            historyLoading={historyLoading}
            activeSessionDay={activeSessionDay}
            foodNameDisplay={foodNameDisplay}
            onSelectSessionDay={setActiveSessionDay}
            onFinishWorkout={handleFinishWorkout}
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
            onPersistMessage={handlePersistCoachMessage}
            onClearHistory={handleClearCoachHistory}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileTab
            userDoc={userDoc}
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
