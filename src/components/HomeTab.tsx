import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Droplets,
  Dumbbell,
  Eye,
  Flame,
  Footprints,
  Heart,
  HelpCircle,
  Loader2,
  MapPin,
  Minus,
  Moon,
  Play,
  Plus,
  RotateCcw,
  Scale,
  TrendingDown,
  TrendingUp,
  Watch,
  Zap,
} from 'lucide-react';
import {
  ActivityDayRecord,
  CustomWorkoutItem,
  DailyLog,
  FitnessPlan,
  SleepStagesBreakdown,
  UserDocument,
  WorkoutDayPlan,
  WorkoutSessionRecord,
} from '../types';
import { CustomWorkoutSplit, PlanTrack, SoloProgressStats } from '../types/muscleDrive';
import { computeLevelFromXp, resolveActivePlanTrack } from '../data/achievements';
import { beginnerDayToWorkoutDayPlan, COMEBACK_WORKOUT_DAY, getNextBeginnerDay } from '../data/beginnerPlan30';
import { analyzeComebackStatus } from '../utils/soloHelpers';
import { formatWeight, getTodayDateKey } from '../utils/calculations';
import { ProgressRing } from './ProgressRing';
import { resolveClosestExercise, resolveExerciseAnimationId } from '../data/exerciseCatalog';
import { estimateSetDurationSeconds } from '../data/exerciseGuide';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import { resolveWorkoutSettings } from '../services/workoutFeedbackService';
import {
  buildSampleWeekActivity,
  calculateStepDistanceKm,
  computeDeterministicStepPlan,
  computeRecommendedSleepHours,
  formatMinutesAsHourMin,
  getHealthConnectStatusLine,
  getSleepQualityLabel,
  HealthConnectAvailability,
} from '../services/healthConnectService';
import {
  HealthConnectRationaleModal,
  ManualSleepModal,
  ManualStepsModal,
  SleepDetailScreen,
  StepsDetailScreen,
} from './ActivityDetailScreens';
import { CustomPlanSection } from './CustomPlanSection';
import { Day7CheckInCard } from './FeedbackSheet';

interface HomeTabProps {
  userDoc: UserDocument;
  todayLog: DailyLog;
  recentLogs: DailyLog[];
  activityDays: ActivityDayRecord[];
  customWorkouts: CustomWorkoutItem[];
  customWorkoutsLoading: boolean;
  healthConnectStatus: HealthConnectAvailability;
  plan: FitnessPlan | null;
  workoutHistory: WorkoutSessionRecord[];
  loading: boolean;
  onUpdateLog: (updated: DailyLog) => Promise<void>;
  onStartWorkout: (day: WorkoutDayPlan) => void;
  onGoToPlan: () => void;
  onOpenSupport: () => void;
  onOpenHelp: () => void;
  onSyncFromWatch: () => Promise<void>;
  onSaveManualActivity: (patch: {
    steps?: number;
    sleepHours?: number;
    bedtime?: string;
    wakeTime?: string;
    sleepStages?: SleepStagesBreakdown;
  }) => Promise<void>;
  onSaveCustomWorkout: (
    item: Omit<CustomWorkoutItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<void>;
  onDeleteCustomWorkout: (id: string) => Promise<void>;
  onReorderCustomWorkout: (id: string, direction: 'up' | 'down') => Promise<void>;
  onDay7Completed: () => Promise<void>;
  onDay7Dismiss: () => Promise<void>;
  soloProgress?: SoloProgressStats;
  activePlanTrack?: PlanTrack;
  customSplits?: CustomWorkoutSplit[];
  onSaveCustomSplit?: (
    split: Omit<CustomWorkoutSplit, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<void>;
  onDeleteCustomSplit?: (splitId: string) => Promise<void>;
  onStartBeginnerDay?: (day: WorkoutDayPlan, dayNumber: number) => void;
  onStartComebackWorkout?: () => void;
  onOpenRunTracker?: () => void;
}

function getCreatedAtMillis(raw: unknown): number {
  if (!raw) return 0;
  if (typeof raw === 'object' && 'toMillis' in raw && typeof (raw as { toMillis: unknown }).toMillis === 'function') {
    return (raw as { toMillis: () => number }).toMillis();
  }
  if (typeof raw === 'object' && 'seconds' in raw && typeof (raw as { seconds: unknown }).seconds === 'number') {
    return (raw as { seconds: number }).seconds * 1000;
  }
  if (typeof raw === 'string' || typeof raw === 'number') {
    const t = new Date(raw).getTime();
    return Number.isFinite(t) ? t : 0;
  }
  return 0;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  userDoc,
  todayLog,
  recentLogs,
  activityDays,
  customWorkouts,
  customWorkoutsLoading,
  healthConnectStatus,
  plan,
  workoutHistory,
  loading,
  onUpdateLog,
  onStartWorkout,
  onGoToPlan,
  onOpenSupport,
  onOpenHelp,
  onSyncFromWatch,
  onSaveManualActivity,
  onSaveCustomWorkout,
  onDeleteCustomWorkout,
  onReorderCustomWorkout,
  onDay7Completed,
  onDay7Dismiss,
  soloProgress,
  activePlanTrack,
  customSplits,
  onSaveCustomSplit,
  onDeleteCustomSplit,
  onStartBeginnerDay,
  onStartComebackWorkout,
  onOpenRunTracker,
}) => {
  const { profile, targets, preferences } = userDoc;
  const [detailView, setDetailView] = useState<'overview' | 'steps' | 'sleep'>('overview');
  const [samplePreviewEnabled, setSamplePreviewEnabled] = useState(false);
  const [showWatchModal, setShowWatchModal] = useState(false);
  const [showManualStepsModal, setShowManualStepsModal] = useState(false);
  const [showManualSleepModal, setShowManualSleepModal] = useState(false);
  const [weightInput, setWeightInput] = useState(
    todayLog.weightKg
      ? String(
          preferences.weightUnit === 'lb'
            ? (todayLog.weightKg * 2.20462).toFixed(1)
            : todayLog.weightKg.toFixed(1)
        )
      : ''
  );
  const [savingField, setSavingField] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [homeDetailState, setHomeDetailState] = useState<{
    source: 'today' | 'comeback';
    index: number;
  } | null>(null);
  const [todayRepsOverrides, setTodayRepsOverrides] = useState<Record<number, string>>({});
  const [comebackRepsOverrides, setComebackRepsOverrides] = useState<Record<number, string>>({});
  const [homePreviewExerciseId, setHomePreviewExerciseId] = useState<string | null>(null);

  React.useEffect(() => {
    setWeightInput(
      todayLog.weightKg
        ? String(
            preferences.weightUnit === 'lb'
              ? (todayLog.weightKg * 2.20462).toFixed(1)
              : todayLog.weightKg.toFixed(1)
          )
        : ''
    );
  }, [todayLog.date, todayLog.weightKg, preferences.weightUnit]);

  const flashSaved = (label: string) => {
    setSavedToast(label);
    setTimeout(() => setSavedToast(null), 1800);
  };

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const avatarStyle =
    userDoc.avatarStyle ?? (profile.gender === 'female' ? 'female' : 'male');
  const portraitSrc =
    avatarStyle === 'female'
      ? '/assets/avatars/female-back.webp'
      : '/assets/avatars/male-back.webp';

  const todayKey = getTodayDateKey();
  // Strictly exclude sample data from all real calculations and AI coaching
  const realDays = useMemo(
    () => activityDays.filter((d) => d.source === 'health_connect' || d.source === 'manual'),
    [activityDays]
  );
  const realStepDays = useMemo(
    () => realDays.filter((d) => d.source === 'health_connect' || d.steps > 0),
    [realDays]
  );
  const realSleepDays = useMemo(
    () => realDays.filter((d) => (d.sleepHours || 0) > 0),
    [realDays]
  );
  const hasAnyRealData = realDays.length > 0;

  useEffect(() => {
    if (hasAnyRealData && samplePreviewEnabled) {
      setSamplePreviewEnabled(false);
    }
  }, [hasAnyRealData, samplePreviewEnabled]);

  const realLast7Steps = useMemo(() => realStepDays.slice(-7), [realStepDays]);
  const sevenDayAvgSteps = useMemo(() => {
    if (realLast7Steps.length < 3) return 0;
    return Math.round(
      realLast7Steps.reduce((s, d) => s + (d.steps || 0), 0) / realLast7Steps.length
    );
  }, [realLast7Steps]);

  const stepPlan = useMemo(
    () =>
      computeDeterministicStepPlan({
        sevenDayAvgSteps,
        realDaysCount: realStepDays.length,
        age: profile.age,
        gender: profile.gender,
        weightKg: profile.weightKg,
        targetWeightKg: profile.targetWeightKg,
        goal: profile.goal,
        activityLevel: profile.activityLevel,
        heightCm: profile.heightCm,
      }),
    [
      sevenDayAvgSteps,
      realStepDays.length,
      profile.age,
      profile.gender,
      profile.weightKg,
      profile.targetWeightKg,
      profile.goal,
      profile.activityLevel,
      profile.heightCm,
    ]
  );

  const showingSamplePreview = !hasAnyRealData && samplePreviewEnabled;
  const samplePreviewDays = useMemo(() => {
    if (!showingSamplePreview) return [];
    return buildSampleWeekActivity({
      uid: userDoc.uid,
      heightCm: profile.heightCm,
      weightKg: profile.weightKg,
      targetWeightKg: profile.targetWeightKg,
      age: profile.age,
      gender: profile.gender,
      goal: profile.goal,
      activityLevel: profile.activityLevel,
      defaultSleepHours: profile.sleepHours,
    });
  }, [
    showingSamplePreview,
    userDoc.uid,
    profile.heightCm,
    profile.weightKg,
    profile.targetWeightKg,
    profile.age,
    profile.gender,
    profile.goal,
    profile.activityLevel,
    profile.sleepHours,
  ]);

  const realTodayStepsRecord = useMemo(
    () => realStepDays.find((d) => d.date === todayKey),
    [realStepDays, todayKey]
  );
  const realLatestSleepRecord = useMemo(
    () =>
      realSleepDays.find((d) => d.date === todayKey) ||
      realSleepDays[realSleepDays.length - 1],
    [realSleepDays, todayKey]
  );
  const sampleTodayRecord = samplePreviewDays[samplePreviewDays.length - 1];

  const hasStepsCardData = realStepDays.length > 0 || showingSamplePreview;
  const hasSleepCardData = realSleepDays.length > 0 || showingSamplePreview;

  const displaySteps =
    realStepDays.length > 0
      ? (realTodayStepsRecord?.steps ?? 0)
      : showingSamplePreview
        ? (sampleTodayRecord?.steps ?? 0)
        : 0;
  const displayDistanceKm = calculateStepDistanceKm(displaySteps, profile.heightCm);

  const displaySleepHours =
    realSleepDays.length > 0
      ? (realLatestSleepRecord?.sleepHours ?? 0)
      : showingSamplePreview
        ? (sampleTodayRecord?.sleepHours ?? 0)
        : 0;
  const recommendedSleepHours = computeRecommendedSleepHours(profile.age);
  const sleepRecordForLabel =
    realSleepDays.length > 0
      ? realLatestSleepRecord
      : showingSamplePreview
        ? sampleTodayRecord
        : undefined;
  const sleepQualityLabel = hasSleepCardData
    ? sleepRecordForLabel?.sleepQuality ||
      getSleepQualityLabel(displaySleepHours, sleepRecordForLabel?.sleepStages?.awake ?? 15)
    : 'Not logged';

  const latestHealthSyncAt = useMemo(() => {
    const syncedTimes = realDays
      .filter((d) => d.source === 'health_connect' && d.syncedAt)
      .map((d) => d.syncedAt as string)
      .sort();
    return syncedTimes[syncedTimes.length - 1];
  }, [realDays]);
  const hcStatus = getHealthConnectStatusLine(healthConnectStatus, latestHealthSyncAt);
  const isStarterGoalAny = stepPlan.isStarterGoal || realSleepDays.length < 3;

  const todaysCompletedWorkouts = useMemo(() => {
    const todaySessions = workoutHistory.filter((w) => w.date === todayKey);
    const totalMinutes = todaySessions.reduce((s, w) => s + (w.durationMinutes || 0), 0);
    const totalSets = todaySessions.reduce((s, w) => s + (w.totalSetsCompleted || 0), 0);
    const totalCalories = todaySessions.reduce((s, w) => {
      const m = (w.notes || '').match(/(\d+)\s*kcal/i);
      if (m) return s + Number(m[1]);
      return s + Math.round(4.5 * Math.max(30, profile.weightKg || 70) * ((w.durationMinutes || 0) / 60));
    }, 0);
    return { count: todaySessions.length, totalMinutes, totalSets, totalCalories };
  }, [workoutHistory, todayKey, profile.weightKg]);

  const showDay7Card = useMemo(() => {
    if (userDoc.day7CheckInCompletedAt || userDoc.day7CheckInDismissedAt) return false;
    const createdMs = getCreatedAtMillis(userDoc.createdAt);
    if (!createdMs) return false;
    const ageDays = (Date.now() - createdMs) / (1000 * 60 * 60 * 24);
    return ageDays >= 7;
  }, [userDoc.createdAt, userDoc.day7CheckInCompletedAt, userDoc.day7CheckInDismissedAt]);

  const comeback = useMemo(() => analyzeComebackStatus(workoutHistory), [workoutHistory]);
  const levelInfo = useMemo(
    () => computeLevelFromXp(soloProgress?.xpTotal || 0),
    [soloProgress?.xpTotal]
  );

  const totals = useMemo(() => {
    return todayLog.meals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        protein: acc.protein + m.protein,
        carbs: acc.carbs + m.carbs,
        fat: acc.fat + m.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [todayLog.meals]);

  const remainingCalories = Math.max(0, Math.round(targets.calories - totals.calories));
  const targetGlasses = Math.max(6, Math.round((targets.waterLitres * 1000) / 250));

  const handleWaterDelta = async (delta: number) => {
    const next = Math.min(30, Math.max(0, todayLog.waterGlasses + delta));
    setSavingField('water');
    try {
      await onUpdateLog({ ...todayLog, waterGlasses: next });
    } finally {
      setSavingField(null);
    }
  };

  const handleSaveWeight = async () => {
    const raw = Number(weightInput);
    if (!raw || raw <= 0) return;
    const kg = preferences.weightUnit === 'lb' ? Number((raw / 2.20462).toFixed(1)) : raw;
    if (kg < 25 || kg > 350) return;
    setSavingField('weight');
    try {
      await onUpdateLog({ ...todayLog, weightKg: kg });
      flashSaved('Weight logged');
    } finally {
      setSavingField(null);
    }
  };

  const effectivePlanTrack: PlanTrack =
    activePlanTrack ?? resolveActivePlanTrack(soloProgress, profile.experience);

  const nextBeginnerDay = useMemo(
    () => getNextBeginnerDay(soloProgress?.completedBeginnerDays),
    [soloProgress?.completedBeginnerDays]
  );

  const beginnerCompletedCount = soloProgress?.completedBeginnerDays?.length ?? 0;

  const standardTodaysWorkout: WorkoutDayPlan | null = useMemo(() => {
    const workouts = plan?.weeklyWorkouts;
    if (!workouts || workouts.length === 0) return null;
    const jsDay = new Date().getDay(); // 0 = Sun .. 6 = Sat
    const mondayIndex = jsDay === 0 ? 6 : jsDay - 1; // 0 = Mon .. 6 = Sun
    if (workouts.length === 7) {
      return (
        workouts.find((w) => w.dayNumber === mondayIndex + 1) ??
        workouts[mondayIndex] ??
        workouts[0]
      );
    }
    const scheduledIdx = mondayIndex % workouts.length;
    return (
      workouts[scheduledIdx] ??
      workouts[workoutHistory.length % workouts.length] ??
      workouts[0]
    );
  }, [plan, workoutHistory.length]);

  const todaysWorkout: WorkoutDayPlan | null = useMemo(() => {
    if (effectivePlanTrack === 'beginner30') {
      return beginnerDayToWorkoutDayPlan(nextBeginnerDay);
    }
    return standardTodaysWorkout;
  }, [effectivePlanTrack, nextBeginnerDay, standardTodaysWorkout]);

  useEffect(() => {
    setTodayRepsOverrides({});
  }, [effectivePlanTrack, todaysWorkout?.dayNumber]);

  const todaysWorkoutEstMinutes = useMemo(() => {
    if (effectivePlanTrack === 'beginner30') {
      return nextBeginnerDay.estimatedMinutes;
    }
    if (!todaysWorkout) return profile.workoutDurationMinutes;
    const restSec = resolveWorkoutSettings(preferences.workoutSettings).defaultRestSeconds;
    let setSec = 0;
    let totalSets = 0;
    for (const ex of todaysWorkout.exercises) {
      const resolved = resolveClosestExercise(ex.id, ex.name, todaysWorkout.focus);
      setSec += estimateSetDurationSeconds(resolved.id, ex.reps).seconds * ex.sets;
      totalSets += ex.sets;
    }
    const totalSec = setSec + Math.max(0, totalSets - 1) * restSec;
    return Math.max(1, Math.round(totalSec / 60));
  }, [effectivePlanTrack, nextBeginnerDay.estimatedMinutes, todaysWorkout, preferences.workoutSettings, profile.workoutDurationMinutes]);

  const weightPoints = useMemo(() => {
    const pts = recentLogs
      .filter((l) => typeof l.weightKg === 'number' && l.weightKg > 0)
      .map((l) => ({ date: l.date, weightKg: l.weightKg as number }));
    if (
      typeof todayLog.weightKg === 'number' &&
      todayLog.weightKg > 0 &&
      !pts.some((p) => p.date === todayLog.date)
    ) {
      pts.push({ date: todayLog.date, weightKg: todayLog.weightKg });
    }
    if (pts.length === 0) {
      pts.push({ date: getTodayDateKey(), weightKg: profile.weightKg });
    }
    return pts.slice(-14);
  }, [recentLogs, todayLog.weightKg, todayLog.date, profile.weightKg]);

  const weeklySummary = useMemo(() => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const cutoff = `${sevenDaysAgo.getFullYear()}-${String(sevenDaysAgo.getMonth() + 1).padStart(2, '0')}-${String(sevenDaysAgo.getDate()).padStart(2, '0')}`;

    const workoutsCompleted = workoutHistory.filter((w) => w.date >= cutoff).length;
    const weekLogs = recentLogs.filter((l) => l.date >= cutoff && l.meals.length > 0);
    const avgCalories =
      weekLogs.length > 0
        ? Math.round(
            weekLogs.reduce(
              (sum, l) => sum + l.meals.reduce((ms, m) => ms + m.calories, 0),
              0
            ) / weekLogs.length
          )
        : 0;
    const avgProtein =
      weekLogs.length > 0
        ? Math.round(
            weekLogs.reduce(
              (sum, l) => sum + l.meals.reduce((ms, m) => ms + m.protein, 0),
              0
            ) / weekLogs.length
          )
        : 0;

    return { workoutsCompleted, avgCalories, avgProtein };
  }, [workoutHistory, recentLogs]);

  const chartWidth = 320;
  const chartHeight = 130;
  const padX = 16;
  const padY = 18;
  const allWeights = [...weightPoints.map((p) => p.weightKg), profile.targetWeightKg];
  const minW = Math.min(...allWeights) - 1.5;
  const maxW = Math.max(...allWeights) + 1.5;
  const spanW = Math.max(2, maxW - minW);

  const getY = (kg: number) =>
    chartHeight - padY - ((kg - minW) / spanW) * (chartHeight - padY * 2);
  const getX = (idx: number, total: number) =>
    total <= 1
      ? chartWidth / 2
      : padX + (idx / (total - 1)) * (chartWidth - padX * 2);

  const targetY = getY(profile.targetWeightKg);
  const linePath = weightPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx, weightPoints.length)} ${getY(p.weightKg)}`)
    .join(' ');

  if (detailView === 'steps') {
    return (
      <StepsDetailScreen
        userId={userDoc.uid}
        profile={profile}
        activityDays={activityDays}
        healthConnectStatus={healthConnectStatus}
        samplePreviewEnabled={samplePreviewEnabled}
        onToggleSamplePreview={setSamplePreviewEnabled}
        onBack={() => setDetailView('overview')}
        onSyncFromWatch={onSyncFromWatch}
        onSaveManualActivity={onSaveManualActivity}
      />
    );
  }

  if (detailView === 'sleep') {
    return (
      <SleepDetailScreen
        userId={userDoc.uid}
        profile={profile}
        activityDays={activityDays}
        healthConnectStatus={healthConnectStatus}
        samplePreviewEnabled={samplePreviewEnabled}
        onToggleSamplePreview={setSamplePreviewEnabled}
        onBack={() => setDetailView('overview')}
        onSyncFromWatch={onSyncFromWatch}
        onSaveManualActivity={onSaveManualActivity}
      />
    );
  }

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#22C55E]" />
        <p className="mt-3 text-sm text-[#A1A1AA]">Loading your daily dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-6">
      {/* Hero Greeting Header with 9:16 Portrait Background + Top-Right Heart & Help */}
      <div className="relative h-44 rounded-[24px] overflow-hidden border border-[#222222] bg-[#0D0D0D]">
        <img
          src={portraitSrc}
          alt="Athlete portrait"
          className="w-full h-full object-cover object-[center_42%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/25" />

        {/* Top Bar inside Hero */}
        <div className="absolute top-3 left-4 right-3 flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold tracking-wider uppercase text-[#22C55E]">
            APEX FIT
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSupport}
              className="min-h-[42px] min-w-[42px] rounded-2xl bg-black/70 backdrop-blur-sm border border-[#222222] flex items-center justify-center text-[#22C55E] active:scale-95 transition-transform"
              aria-label="Support APEX FIT"
            >
              <Heart className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenHelp}
              className="min-h-[42px] min-w-[42px] rounded-2xl bg-black/70 backdrop-blur-sm border border-[#222222] flex items-center justify-center text-white active:scale-95 transition-transform"
              aria-label="Help and FAQ"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bottom-left Greeting */}
        <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs text-[#A1A1AA]">{greeting},</p>
            <h1 className="text-2xl font-bold text-white tracking-tight leading-tight">
              {profile.name || userDoc.displayName}
            </h1>
          </div>
          {savedToast && (
            <span className="text-xs font-medium text-[#22C55E] flex items-center gap-1 bg-black/80 px-2.5 py-1 rounded-xl border border-[#22C55E]/40">
              <Check className="w-3.5 h-3.5" />
              {savedToast}
            </span>
          )}
        </div>
      </div>

      {/* Solo Level / XP Strip + Quick Run Launcher */}
      <div className="rounded-[20px] bg-[#0F1114] border border-[#1F2937] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 flex flex-col items-center justify-center shrink-0">
            <span className="text-[9px] font-bold uppercase text-[#22C55E] leading-none">LV</span>
            <span className="text-sm font-black text-white leading-tight tabular-nums">
              {levelInfo.level}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-white truncate">{levelInfo.title}</span>
              <span className="text-[11px] font-semibold text-[#22C55E] flex items-center gap-1 tabular-nums shrink-0">
                <Zap className="w-3 h-3" />
                {soloProgress?.xpTotal || 0} XP
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#161920] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#22C55E] transition-all duration-300"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
          </div>
        </div>
        {onOpenRunTracker && (
          <button
            type="button"
            onClick={onOpenRunTracker}
            className="min-h-[38px] px-3 rounded-xl bg-[#121417] border border-[#1F2937] text-xs font-semibold text-[#22C55E] flex items-center gap-1.5 shrink-0 active:scale-95 transition-transform"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Run</span>
          </button>
        )}
      </div>

      {/* Comeback Mode Banner (shown after missed days) */}
      {comeback.active && onStartComebackWorkout && (
        <div className="rounded-[20px] bg-[#121417] border border-[#22C55E]/40 p-4 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center shrink-0">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider text-[#22C55E]">
                Comeback Mode
              </div>
              <p className="text-xs text-[#D4D4D8] mt-0.5 leading-relaxed">
                {comeback.reason}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onStartComebackWorkout}
              className="flex-1 min-h-[42px] rounded-xl bg-[#22C55E] text-black font-bold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
            >
              <Play className="w-3.5 h-3.5 fill-black" />
              <span>Start 10-Min Comeback (+30 XP)</span>
            </button>
            <button
              type="button"
              onClick={() => setHomeDetailState({ source: 'comeback', index: 0 })}
              className="min-h-[42px] px-3 rounded-xl bg-[#0F1114] border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1 active:scale-95 transition-transform shrink-0"
              aria-label="Preview comeback exercises"
            >
              <Eye className="w-3.5 h-3.5 text-[#22C55E]" />
              <span>Moves</span>
            </button>
          </div>
        </div>
      )}

      {/* Day 7 Feedback Check-In Card (shown 7+ days after onboarding) */}
      {showDay7Card && (
        <Day7CheckInCard
          userId={userDoc.uid}
          onCompleted={onDay7Completed}
          onDismiss={onDay7Dismiss}
        />
      )}

      {/* Single Master Today's Plan Card (Unified Source of Truth) */}
      <div className="rounded-[20px] bg-[#0F1114] border border-[#1F2937] p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#22C55E]">
              {todaysWorkout
                ? `TODAY'S PLAN · DAY ${todaysWorkout.dayNumber}`
                : "TODAY'S WORKOUT PLAN"}
            </div>
            {todaysWorkout ? (
              <>
                <h2 className="text-base font-bold text-white leading-snug break-words mt-0.5">
                  {todaysWorkout.title}
                </h2>
                <p className="text-[11px] text-[#A1A1AA] mt-0.5 tabular-nums leading-snug">
                  {todaysWorkout.focus} · {todaysWorkout.exercises.length} exercises · ~
                  {todaysWorkoutEstMinutes} min
                </p>
              </>
            ) : (
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Generate your personalized workout plan to preview today&apos;s exercises.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (!todaysWorkout) {
                onGoToPlan();
                return;
              }
              const patchedWorkout: WorkoutDayPlan =
                Object.keys(todayRepsOverrides).length > 0
                  ? {
                      ...todaysWorkout,
                      exercises: todaysWorkout.exercises.map((ex, idx) =>
                        todayRepsOverrides[idx] ? { ...ex, reps: todayRepsOverrides[idx] } : ex
                      ),
                    }
                  : todaysWorkout;
              if (effectivePlanTrack === 'beginner30') {
                if (onStartBeginnerDay) {
                  onStartBeginnerDay(patchedWorkout, nextBeginnerDay.dayNumber);
                } else {
                  onStartWorkout(patchedWorkout);
                }
              } else {
                onStartWorkout(patchedWorkout);
              }
            }}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#22C55E] text-black font-bold text-xs flex items-center gap-1.5 shrink-0 active:scale-[0.98] transition-transform"
          >
            <Play className="w-3.5 h-3.5 fill-black" />
            <span>{todaysWorkout ? 'Start' : 'Open Plan'}</span>
          </button>
        </div>

        {/* Subtle 30-Day Progress Bar inside the same single card */}
        {effectivePlanTrack === 'beginner30' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
              <span className="text-[#A1A1AA] font-medium">
                {beginnerCompletedCount}/30 complete · Week {nextBeginnerDay.week} ·{' '}
                <span className="text-[#22C55E] font-semibold">+25 XP</span>
              </span>
              <span className="text-[#22C55E] font-semibold">
                {Math.min(100, Math.round((beginnerCompletedCount / 30) * 100))}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#161920] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#22C55E] transition-all duration-300"
                style={{ width: `${Math.min(100, Math.round((beginnerCompletedCount / 30) * 100))}%` }}
              />
            </div>
          </div>
        )}

        {todaysWorkout && todaysWorkout.exercises.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-[#1F2937]">
            {todaysWorkout.exercises.slice(0, 3).map((ex, i) => (
              <button
                key={`${ex.id || ex.name}-${i}`}
                type="button"
                onClick={() => {
                  setHomePreviewExerciseId(null);
                  setHomeDetailState({ source: 'today', index: i });
                }}
                className="w-full flex items-center justify-between gap-2 text-xs py-1 px-1.5 -mx-1.5 rounded-lg hover:bg-white/5 active:scale-[0.99] transition-all text-left"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-4 h-4 rounded-md bg-[#121417] border border-[#1F2937] text-[10px] font-bold text-[#22C55E] flex items-center justify-center shrink-0 tabular-nums">
                    {i + 1}
                  </span>
                  <span className="text-white/95 font-medium leading-snug break-words">{ex.name}</span>
                </div>
                <span className="text-[11px] font-semibold text-[#A1A1AA] tabular-nums shrink-0">
                  {ex.sets} × {todayRepsOverrides[i] ?? ex.reps}
                </span>
              </button>
            ))}
            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-[#A1A1AA] tabular-nums">
                {todaysWorkout.exercises.length > 3
                  ? `+${todaysWorkout.exercises.length - 3} more exercises`
                  : `${todaysWorkout.exercises.length} exercises total`}
              </span>
              <button
                type="button"
                onClick={onGoToPlan}
                className="text-[11px] font-semibold text-[#22C55E] flex items-center gap-0.5 hover:underline"
              >
                <span>View full plan</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Activity Space: Side-by-Side Equal-Height Steps & Sleep Cards + My Custom Plan */}
      <div className="space-y-3">
        <div className="px-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-white">Activity</h2>
            <span
              className={`text-[11px] font-medium flex items-center gap-1 ${
                hcStatus.tone === 'connected'
                  ? 'text-[#22C55E]'
                  : hcStatus.tone === 'warning'
                    ? 'text-[#F97316]'
                    : 'text-[#A1A1AA]'
              }`}
            >
              <Watch className="w-3 h-3 shrink-0" />
              <span>{hcStatus.text}</span>
            </span>
          </div>
          {isStarterGoalAny && (
            <p className="text-[11px] font-medium text-[#22C55E]">
              Starter goal - improves after 3 days of data
            </p>
          )}
        </div>

        {showingSamplePreview && (
          <div className="rounded-2xl bg-[#F97316]/10 border border-[#F97316]/35 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-[#F97316] shrink-0" />
              <span className="text-xs font-semibold text-[#F97316]">
                Sample data - not your real activity
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSamplePreviewEnabled(false)}
              className="text-xs font-semibold text-white bg-[#161616] border border-[#222222] rounded-xl px-2.5 py-1 shrink-0"
            >
              Hide
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 items-stretch">
          {/* Left: STEPS Card */}
          <div className="h-full rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 flex flex-col justify-between gap-2">
            <button
              type="button"
              onClick={() => setDetailView('steps')}
              className="w-full text-left flex-1 flex flex-col justify-between active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#22C55E]">
                  <Footprints className="w-3.5 h-3.5" />
                  Steps
                </span>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA]" />
              </div>

              <div className="my-3 flex justify-center">
                <ProgressRing
                  size={84}
                  strokeWidth={7}
                  progress={hasStepsCardData ? displaySteps / Math.max(1, stepPlan.dailyStepGoal) : 0}
                  color="#22C55E"
                >
                  <span className="text-sm font-bold tabular-nums text-white">
                    {hasStepsCardData ? displaySteps.toLocaleString() : '—'}
                  </span>
                </ProgressRing>
              </div>

              {hasStepsCardData ? (
                <div className="space-y-0.5 tabular-nums">
                  <div className="text-xs font-semibold text-white">
                    {displayDistanceKm.toFixed(2)} km
                  </div>
                  <div className="text-[11px] text-[#A1A1AA]">
                    Goal {stepPlan.dailyStepGoal.toLocaleString()}
                  </div>
                </div>
              ) : (
                <div className="text-[11px] text-[#A1A1AA] tabular-nums text-center">
                  Goal {stepPlan.dailyStepGoal.toLocaleString()}
                </div>
              )}
            </button>

            {!hasStepsCardData && (
              <div className="space-y-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowWatchModal(true)}
                  className="w-full min-h-[34px] rounded-xl bg-[#22C55E] text-black font-bold text-[11px] flex items-center justify-center gap-1 active:scale-[0.98]"
                >
                  <Watch className="w-3 h-3" />
                  <span>Connect watch</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowManualStepsModal(true)}
                  className="w-full py-1 text-[11px] font-medium text-[#22C55E] hover:underline text-center"
                >
                  Add manually
                </button>
              </div>
            )}
          </div>

          {/* Right: SLEEP Card */}
          <div className="h-full rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 flex flex-col justify-between gap-2">
            <button
              type="button"
              onClick={() => setDetailView('sleep')}
              className="w-full text-left flex-1 flex flex-col justify-between active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#A855F7]">
                  <Moon className="w-3.5 h-3.5" />
                  Sleep
                </span>
                <ChevronRight className="w-4 h-4 text-[#A1A1AA]" />
              </div>

              <div className="my-3 flex justify-center">
                <ProgressRing
                  size={84}
                  strokeWidth={7}
                  progress={
                    hasSleepCardData ? displaySleepHours / Math.max(1, recommendedSleepHours) : 0
                  }
                  color="#A855F7"
                >
                  <span className="text-sm font-bold tabular-nums text-white">
                    {hasSleepCardData && displaySleepHours > 0
                      ? formatMinutesAsHourMin(Math.round(displaySleepHours * 60))
                      : '—'}
                  </span>
                </ProgressRing>
              </div>

              {hasSleepCardData ? (
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-[#22C55E]">{sleepQualityLabel}</div>
                  <div className="text-[11px] text-[#A1A1AA] tabular-nums">
                    Goal {recommendedSleepHours}h
                  </div>
                </div>
              ) : (
                <div className="text-[11px] text-[#A1A1AA] tabular-nums text-center">
                  Goal {recommendedSleepHours}h
                </div>
              )}
            </button>

            {!hasSleepCardData && (
              <div className="space-y-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowWatchModal(true)}
                  className="w-full min-h-[34px] rounded-xl bg-[#22C55E] text-black font-bold text-[11px] flex items-center justify-center gap-1 active:scale-[0.98]"
                >
                  <Watch className="w-3 h-3" />
                  <span>Connect watch</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowManualSleepModal(true)}
                  className="w-full py-1 text-[11px] font-medium text-[#A855F7] hover:underline text-center"
                >
                  Add manually
                </button>
              </div>
            )}
          </div>
        </div>

        {!hasAnyRealData && !showingSamplePreview && (
          <button
            type="button"
            onClick={() => setSamplePreviewEnabled(true)}
            className="w-full min-h-[40px] rounded-2xl bg-[#0D0D0D] border border-[#222222] text-xs font-medium text-[#A1A1AA] hover:text-white flex items-center justify-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>Preview with sample data</span>
          </button>
        )}

        <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center shrink-0">
              <Dumbbell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white">Today&apos;s workouts</div>
              <div className="text-[11px] text-[#A1A1AA] tabular-nums">
                {todaysCompletedWorkouts.count > 0
                  ? `${todaysCompletedWorkouts.count} completed · ${todaysCompletedWorkouts.totalSets} sets · ${todaysCompletedWorkouts.totalMinutes} min`
                  : 'No completed workouts logged today yet'}
              </div>
            </div>
          </div>
          {todaysCompletedWorkouts.count > 0 && (
            <div className="text-right shrink-0 flex items-center gap-1 text-xs font-bold tabular-nums text-[#F97316]">
              <Flame className="w-3.5 h-3.5" />
              <span>{todaysCompletedWorkouts.totalCalories} kcal</span>
            </div>
          )}
        </div>

        <CustomPlanSection
          items={customWorkouts}
          loading={customWorkoutsLoading}
          onSaveItem={onSaveCustomWorkout}
          onDeleteItem={onDeleteCustomWorkout}
          onReorderItem={onReorderCustomWorkout}
          onStartCustomPlan={onStartWorkout}
          splits={customSplits}
          onSaveSplit={onSaveCustomSplit}
          onDeleteSplit={onDeleteCustomSplit}
        />

        <p className="text-[11px] text-[#A1A1AA] px-1">
          Activity &amp; calorie numbers are estimates only, not medical advice.
        </p>
      </div>

      {/* Main Calories + Macros Card */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5">
        <div className="flex items-center justify-between gap-4">
          <ProgressRing
            size={132}
            strokeWidth={11}
            progress={totals.calories / Math.max(1, targets.calories)}
            color="#F97316"
          >
            <div className="text-[11px] text-[#A1A1AA]">Remaining</div>
            <div className="text-2xl font-bold tabular-nums text-white leading-tight mt-0.5">
              {remainingCalories}
            </div>
            <div className="text-[11px] text-[#F97316] font-medium">kcal</div>
          </ProgressRing>

          <div className="flex-1 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#A1A1AA]">Target</span>
              <span className="font-semibold tabular-nums text-white">{targets.calories} kcal</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#A1A1AA]">Eaten</span>
              <span className="font-semibold tabular-nums text-[#F97316]">
                {Math.round(totals.calories)} kcal
              </span>
            </div>
            <div className="h-[1px] bg-[#222222]" />
            <div className="grid grid-cols-3 gap-2 pt-0.5 text-center">
              <div className="flex flex-col items-center">
                <ProgressRing
                  size={48}
                  strokeWidth={5}
                  progress={totals.protein / Math.max(1, targets.proteinG)}
                  color="#22C55E"
                >
                  <span className="text-[10px] font-bold tabular-nums text-white">
                    {Math.round(totals.protein)}g
                  </span>
                </ProgressRing>
                <span className="text-[10px] text-[#A1A1AA] mt-1">
                  Prot / {targets.proteinG}g
                </span>
              </div>
              <div className="flex flex-col items-center">
                <ProgressRing
                  size={48}
                  strokeWidth={5}
                  progress={totals.carbs / Math.max(1, targets.carbsG)}
                  color="#38BDF8"
                >
                  <span className="text-[10px] font-bold tabular-nums text-white">
                    {Math.round(totals.carbs)}g
                  </span>
                </ProgressRing>
                <span className="text-[10px] text-[#A1A1AA] mt-1">
                  Carb / {targets.carbsG}g
                </span>
              </div>
              <div className="flex flex-col items-center">
                <ProgressRing
                  size={48}
                  strokeWidth={5}
                  progress={totals.fat / Math.max(1, targets.fatG)}
                  color="#A855F7"
                >
                  <span className="text-[10px] font-bold tabular-nums text-white">
                    {Math.round(totals.fat)}g
                  </span>
                </ProgressRing>
                <span className="text-[10px] text-[#A1A1AA] mt-1">
                  Fat / {targets.fatG}g
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Water Tracker Card */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center">
              <Droplets className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Water Intake</h3>
              <p className="text-xs text-[#A1A1AA] tabular-nums">
                {todayLog.waterGlasses} / {targetGlasses} glasses ({(todayLog.waterGlasses * 0.25).toFixed(2)}L of {targets.waterLitres}L)
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 h-2 w-full rounded-full bg-[#161616] overflow-hidden">
          <div
            className="h-full bg-[#38BDF8] rounded-full transition-all duration-300"
            style={{
              width: `${Math.min(100, Math.round((todayLog.waterGlasses / targetGlasses) * 100))}%`,
            }}
          />
        </div>

        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleWaterDelta(-1)}
            disabled={savingField === 'water' || todayLog.waterGlasses <= 0}
            className="min-h-[44px] min-w-[48px] rounded-2xl bg-[#161616] border border-[#222222] text-white flex items-center justify-center disabled:opacity-40 active:scale-95"
            aria-label="Remove one glass of water"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleWaterDelta(1)}
            disabled={savingField === 'water'}
            className="flex-1 min-h-[44px] rounded-2xl bg-[#38BDF8]/15 border border-[#38BDF8]/40 text-[#38BDF8] font-semibold text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
          >
            <Plus className="w-4 h-4" />
            <span>+1 Glass</span>
          </button>
        </div>
      </div>

      {/* Weight Log + Chart */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#A855F7]" />
            <h3 className="text-base font-bold text-white">Weight Log</h3>
          </div>
          <span className="text-xs text-[#A1A1AA] tabular-nums">
            Target: {formatWeight(profile.targetWeightKg, preferences.weightUnit)}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <input
            type="number"
            step="0.1"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            placeholder={`Today (${preferences.weightUnit})`}
            className="flex-1 min-h-[44px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-sm tabular-nums text-white focus:outline-none focus:border-[#A855F7]"
          />
          <button
            type="button"
            onClick={handleSaveWeight}
            disabled={savingField === 'weight'}
            className="min-h-[44px] px-4 rounded-xl bg-[#A855F7] text-black font-semibold text-xs active:scale-95"
          >
            Log weight
          </button>
        </div>

        <div className="mt-4 rounded-2xl bg-[#121212] border border-[#222222] p-3">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-36 overflow-visible"
            role="img"
            aria-label="Weight progress chart"
          >
            <line
              x1={padX}
              x2={chartWidth - padX}
              y1={targetY}
              y2={targetY}
              stroke="#22C55E"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <text
              x={chartWidth - padX}
              y={Math.max(12, targetY - 5)}
              textAnchor="end"
              fill="#22C55E"
              fontSize="10"
            >
              Goal {formatWeight(profile.targetWeightKg, preferences.weightUnit)}
            </text>

            {weightPoints.length > 1 && (
              <path
                d={linePath}
                fill="none"
                stroke="#A855F7"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {weightPoints.map((pt, i) => {
              const cx = getX(i, weightPoints.length);
              const cy = getY(pt.weightKg);
              return (
                <g key={`${pt.date}-${i}`}>
                  <circle cx={cx} cy={cy} r="4" fill="#A855F7" stroke="#000" strokeWidth="1.5" />
                </g>
              );
            })}
          </svg>
          <div className="flex items-center justify-between text-[11px] text-[#A1A1AA] px-1 tabular-nums">
            <span>{weightPoints[0]?.date.slice(5)}</span>
            <span>
              Latest:{' '}
              {formatWeight(
                weightPoints[weightPoints.length - 1]?.weightKg ?? profile.weightKg,
                preferences.weightUnit
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Weekly Summary Card */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-white">7-Day Summary</h3>
          {profile.goal === 'lose_weight' ? (
            <TrendingDown className="w-4 h-4 text-[#22C55E]" />
          ) : (
            <TrendingUp className="w-4 h-4 text-[#22C55E]" />
          )}
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
            <div className="text-[11px] text-[#A1A1AA]">Workouts</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-[#22C55E]">
              {weeklySummary.workoutsCompleted}
            </div>
            <div className="text-[11px] text-[#A1A1AA]">completed</div>
          </div>
          <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
            <div className="text-[11px] text-[#A1A1AA]">Avg Calories</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-[#F97316]">
              {weeklySummary.avgCalories || '—'}
            </div>
            <div className="text-[11px] text-[#A1A1AA]">kcal/day</div>
          </div>
          <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
            <div className="text-[11px] text-[#A1A1AA]">Avg Protein</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-white">
              {weeklySummary.avgProtein ? `${weeklySummary.avgProtein}g` : '—'}
            </div>
            <div className="text-[11px] text-[#A1A1AA]">per day</div>
          </div>
        </div>
      </div>

      {showWatchModal && (
        <HealthConnectRationaleModal
          onClose={() => setShowWatchModal(false)}
          onSyncCompleted={onSyncFromWatch}
        />
      )}

      {showManualStepsModal && (
        <ManualStepsModal
          initialSteps={realTodayStepsRecord?.steps ?? 0}
          onClose={() => setShowManualStepsModal(false)}
          onSave={async (steps) => {
            await onSaveManualActivity({ steps });
            flashSaved('Steps logged');
          }}
        />
      )}

      {showManualSleepModal && (
        <ManualSleepModal
          initialBedtime={realLatestSleepRecord?.bedtime ?? '23:15'}
          initialWakeTime={realLatestSleepRecord?.wakeTime ?? '06:45'}
          onClose={() => setShowManualSleepModal(false)}
          onSave={async (patch) => {
            await onSaveManualActivity(patch);
            flashSaved('Sleep logged');
          }}
        />
      )}

      {/* Unified Exercise Detail Modal for Home Master Plan & Comeback Mode */}
      {homePreviewExerciseId ? (() => {
        const previewCat = resolveClosestExercise(homePreviewExerciseId, homePreviewExerciseId);
        return (
          <ExerciseDetailModal
            title={previewCat.name}
            catalogId={previewCat.id}
            animationId={previewCat.id}
            description={previewCat.tip}
            onSelectExercise={(targetId) => setHomePreviewExerciseId(targetId)}
            onClose={() => setHomePreviewExerciseId(null)}
          />
        );
      })() : homeDetailState ? (() => {
        const isComeback = homeDetailState.source === 'comeback';
        const targetDay = isComeback ? COMEBACK_WORKOUT_DAY : todaysWorkout;
        if (!targetDay || targetDay.exercises.length === 0) return null;
        const safeIdx = Math.min(Math.max(0, homeDetailState.index), targetDay.exercises.length - 1);
        const ex = targetDay.exercises[safeIdx];
        const catalog = resolveClosestExercise(ex.id, ex.name, targetDay.focus);
        const animId = resolveExerciseAnimationId(ex.id, ex.name, targetDay.focus);
        const overrideReps = isComeback ? comebackRepsOverrides[safeIdx] : todayRepsOverrides[safeIdx];

        return (
          <ExerciseDetailModal
            title={ex.name}
            catalogId={catalog.id}
            animationId={animId}
            description={ex.formTip || catalog.tip}
            sets={ex.sets}
            reps={overrideReps ?? ex.reps}
            restSeconds={ex.restSeconds}
            currentIndex={safeIdx + 1}
            totalCount={targetDay.exercises.length}
            onPrev={
              safeIdx > 0
                ? () => setHomeDetailState({ source: homeDetailState.source, index: safeIdx - 1 })
                : undefined
            }
            onNext={
              safeIdx < targetDay.exercises.length - 1
                ? () => setHomeDetailState({ source: homeDetailState.source, index: safeIdx + 1 })
                : undefined
            }
            onUpdateTarget={(nextReps) => {
              if (isComeback) {
                setComebackRepsOverrides((prev) => ({ ...prev, [safeIdx]: nextReps }));
              } else {
                setTodayRepsOverrides((prev) => ({ ...prev, [safeIdx]: nextReps }));
              }
            }}
            onSelectExercise={(targetId) => {
              const foundIdx = targetDay.exercises.findIndex(
                (item) => resolveClosestExercise(item.id, item.name, targetDay.focus).id === targetId
              );
              if (foundIdx >= 0) {
                setHomeDetailState({ source: homeDetailState.source, index: foundIdx });
              } else {
                setHomePreviewExerciseId(targetId);
              }
            }}
            onClose={() => setHomeDetailState(null)}
          />
        );
      })() : null}
    </div>
  );
};
