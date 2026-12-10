import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Droplets,
  Footprints,
  Heart,
  HelpCircle,
  Loader2,
  Minus,
  Moon,
  Play,
  Plus,
  Scale,
  TrendingDown,
  TrendingUp,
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
import { formatWeight, getTodayDateKey } from '../utils/calculations';
import { ProgressRing } from './ProgressRing';
import { resolveClosestExercise } from '../data/exerciseCatalog';
import { ExerciseGif } from './ExerciseGif';
import {
  calculateStepDistanceKm,
  computeDeterministicStepPlan,
  computeRecommendedSleepHours,
  formatMinutesAsHourMin,
  getSleepQualityLabel,
  HealthConnectAvailability,
} from '../services/healthConnectService';
import { StepsDetailScreen, SleepDetailScreen } from './ActivityDetailScreens';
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
}) => {
  const { profile, targets, preferences } = userDoc;
  const [detailView, setDetailView] = useState<'overview' | 'steps' | 'sleep'>('overview');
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
  const todayActivity = useMemo(
    () =>
      activityDays.find((d) => d.date === todayKey) ||
      activityDays[activityDays.length - 1],
    [activityDays, todayKey]
  );

  const last7Activity = useMemo(() => activityDays.slice(-7), [activityDays]);
  const sevenDayAvgSteps = useMemo(() => {
    if (last7Activity.length === 0) return 0;
    return Math.round(
      last7Activity.reduce((s, d) => s + (d.steps || 0), 0) / last7Activity.length
    );
  }, [last7Activity]);

  const stepPlan = useMemo(
    () =>
      computeDeterministicStepPlan({
        sevenDayAvgSteps,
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
      profile.age,
      profile.gender,
      profile.weightKg,
      profile.targetWeightKg,
      profile.goal,
      profile.activityLevel,
      profile.heightCm,
    ]
  );

  const todaySteps = todayActivity?.steps ?? todayLog.steps ?? 0;
  const todayDistanceKm = calculateStepDistanceKm(todaySteps, profile.heightCm);
  const todaySleepHours = todayActivity?.sleepHours ?? todayLog.sleepHours ?? profile.sleepHours ?? 0;
  const recommendedSleepHours = computeRecommendedSleepHours(profile.age);
  const sleepQualityLabel =
    todayActivity?.sleepQuality ||
    getSleepQualityLabel(todaySleepHours, todayActivity?.sleepStages?.awake ?? 15);

  const showDay7Card = useMemo(() => {
    if (userDoc.day7CheckInCompletedAt || userDoc.day7CheckInDismissedAt) return false;
    const createdMs = getCreatedAtMillis(userDoc.createdAt);
    if (!createdMs) return false;
    const ageDays = (Date.now() - createdMs) / (1000 * 60 * 60 * 24);
    return ageDays >= 7;
  }, [userDoc.createdAt, userDoc.day7CheckInCompletedAt, userDoc.day7CheckInDismissedAt]);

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

  const todaysWorkout: WorkoutDayPlan | null = useMemo(() => {
    if (!plan || !plan.weeklyWorkouts || plan.weeklyWorkouts.length === 0) return null;
    const idx = workoutHistory.length % plan.weeklyWorkouts.length;
    return plan.weeklyWorkouts[idx];
  }, [plan, workoutHistory.length]);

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
        profile={profile}
        activityDays={activityDays}
        healthConnectStatus={healthConnectStatus}
        onBack={() => setDetailView('overview')}
        onSyncFromWatch={onSyncFromWatch}
        onSaveManualActivity={onSaveManualActivity}
      />
    );
  }

  if (detailView === 'sleep') {
    return (
      <SleepDetailScreen
        profile={profile}
        activityDays={activityDays}
        healthConnectStatus={healthConnectStatus}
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

  const isSampleActivity = !healthConnectStatus.hasPermission && todayActivity?.source === 'sample';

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

      {/* Day 7 Feedback Check-In Card (shown 7+ days after onboarding) */}
      {showDay7Card && (
        <Day7CheckInCard
          userId={userDoc.uid}
          onCompleted={onDay7Completed}
          onDismiss={onDay7Dismiss}
        />
      )}

      {/* Activity Space: Side-by-Side Equal-Height Steps & Sleep Cards + My Custom Plan */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-base font-bold text-white">Activity</h2>
          {isSampleActivity && (
            <span className="text-[11px] text-[#A1A1AA]">Sample data</span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 items-stretch">
          {/* Left: STEPS Card */}
          <button
            type="button"
            onClick={() => setDetailView('steps')}
            className="h-full rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 flex flex-col justify-between text-left active:scale-[0.98] transition-transform"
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
                progress={todaySteps / Math.max(1, stepPlan.dailyStepGoal)}
                color="#22C55E"
              >
                <span className="text-sm font-bold tabular-nums text-white">
                  {todaySteps.toLocaleString()}
                </span>
              </ProgressRing>
            </div>

            <div className="space-y-0.5 tabular-nums">
              <div className="text-xs font-semibold text-white">
                {todayDistanceKm.toFixed(2)} km
              </div>
              <div className="text-[11px] text-[#A1A1AA]">
                Goal {stepPlan.dailyStepGoal.toLocaleString()}
              </div>
            </div>
          </button>

          {/* Right: SLEEP Card */}
          <button
            type="button"
            onClick={() => setDetailView('sleep')}
            className="h-full rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 flex flex-col justify-between text-left active:scale-[0.98] transition-transform"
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
                progress={todaySleepHours / Math.max(1, recommendedSleepHours)}
                color="#A855F7"
              >
                <span className="text-sm font-bold tabular-nums text-white">
                  {todaySleepHours > 0
                    ? formatMinutesAsHourMin(Math.round(todaySleepHours * 60))
                    : '—'}
                </span>
              </ProgressRing>
            </div>

            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-[#22C55E]">{sleepQualityLabel}</div>
              <div className="text-[11px] text-[#A1A1AA] tabular-nums">
                Goal {recommendedSleepHours}h
              </div>
            </div>
          </button>
        </div>

        <CustomPlanSection
          items={customWorkouts}
          loading={customWorkoutsLoading}
          onSaveItem={onSaveCustomWorkout}
          onDeleteItem={onDeleteCustomWorkout}
          onReorderItem={onReorderCustomWorkout}
          onStartCustomPlan={onStartWorkout}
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

      {/* Today's Workout Card */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-[#22C55E]">Today&apos;s Workout</div>
            {todaysWorkout ? (
              <>
                <h2 className="text-lg font-bold text-white mt-0.5">{todaysWorkout.title}</h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Day {todaysWorkout.dayNumber} · {todaysWorkout.exercises.length} exercises ·{' '}
                  {profile.workoutDurationMinutes} min
                </p>
              </>
            ) : (
              <>
                <h2 className="text-base font-bold text-white mt-0.5">No workout plan loaded</h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Generate your weekly workout plan in the Workout tab.
                </p>
              </>
            )}
          </div>
          {todaysWorkout?.exercises?.[0] && (
            <div className="w-16 shrink-0 rounded-xl overflow-hidden border border-[#222222]">
              <ExerciseGif
                id={
                  resolveClosestExercise(
                    todaysWorkout.exercises[0].id,
                    todaysWorkout.exercises[0].name,
                    todaysWorkout.focus
                  ).id
                }
              />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => (todaysWorkout ? onStartWorkout(todaysWorkout) : onGoToPlan())}
          className="mt-4 w-full min-h-[48px] rounded-2xl bg-[#22C55E] text-black font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
        >
          <Play className="w-4 h-4 fill-black" />
          <span>{todaysWorkout ? 'Start workout' : 'Open Workout Plan'}</span>
        </button>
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
    </div>
  );
};
