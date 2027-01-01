import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Flame,
  Footprints,
  Loader2,
  Moon,
  Plus,
  RefreshCw,
  Sparkles,
  Watch,
  X,
} from 'lucide-react';
import {
  ActivityCoachAdvice,
  ActivityDayRecord,
  SleepStageSegment,
  SleepStagesBreakdown,
  UserProfileAnswers,
} from '../types';
import { ProgressRing } from './ProgressRing';
import {
  buildSampleWeekActivity,
  buildStagesFromTotalHours,
  calculateBedWakeDurationHours,
  calculateEstimatedFatGrams,
  calculateStepCalories,
  calculateStepDistanceKm,
  calculateStrideCm,
  checkHealthConnectAvailability,
  computeDeterministicStepPlan,
  computeRecommendedSleepHours,
  formatMinutesAsHourMin,
  getHealthConnectStatusLine,
  getSleepQualityLabel,
  HealthConnectAvailability,
  openHealthConnectAppOrInstall,
  requestHealthConnectPermissions,
} from '../services/healthConnectService';
import { fetchActivityCoachAdvice } from '../services/apiService';
import { getTodayDateKey } from '../utils/calculations';

interface HealthConnectRationaleModalProps {
  onClose: () => void;
  onSyncCompleted: () => Promise<void>;
}

export const HealthConnectRationaleModal: React.FC<HealthConnectRationaleModalProps> = ({
  onClose,
  onSyncCompleted,
}) => {
  const [availability, setAvailability] = useState<HealthConnectAvailability | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    checkHealthConnectAvailability().then(setAvailability);
  }, []);

  const handleAllow = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const granted = await requestHealthConnectPermissions();
      if (granted) {
        await onSyncCompleted();
        onClose();
        return;
      }
      if (availability?.reason) {
        setStatusMsg(availability.reason);
      } else {
        setStatusMsg(
          'Health Connect permission was not granted yet. You can open Health Connect settings or add data manually.'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-[24px] bg-[#0D0D0D] border border-[#222222] p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="w-12 h-12 rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] flex items-center justify-center">
            <Watch className="w-6 h-6" />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center text-[#A1A1AA]"
            aria-label="Close Health Connect prompt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <h2 className="text-lg font-bold text-white">Sync Watch via Health Connect</h2>
          <p className="text-xs text-[#A1A1AA] mt-1.5 leading-relaxed">
            APEX FIT reads only your daily <strong className="text-white">Steps</strong> and{' '}
            <strong className="text-white">Sleep</strong> sessions from Google Health Connect so
            your activity rings and recovery tips stay up to date.
          </p>
        </div>

        <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3 text-xs text-[#A1A1AA] leading-relaxed">
          Make sure your watch app (Samsung Health, Fitbit, Garmin, Zepp) is syncing to Health
          Connect.
        </div>

        {statusMsg && (
          <div className="rounded-2xl bg-[#F97316]/10 border border-[#F97316]/30 p-3 text-xs text-[#F97316] leading-relaxed">
            {statusMsg}
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={handleAllow}
            disabled={busy}
            className="w-full min-h-[48px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Allow Health Connect Sync</span>
          </button>

          <button
            type="button"
            onClick={openHealthConnectAppOrInstall}
            className="w-full min-h-[44px] rounded-2xl bg-[#161616] border border-[#222222] text-xs font-semibold text-white flex items-center justify-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>Open or Install Health Connect</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[42px] rounded-2xl text-xs font-medium text-[#A1A1AA]"
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
};

export const ManualStepsModal: React.FC<{
  initialSteps?: number;
  onClose: () => void;
  onSave: (steps: number) => Promise<void>;
}> = ({ initialSteps = 0, onClose, onSave }) => {
  const [manualSteps, setManualSteps] = useState(initialSteps > 0 ? String(initialSteps) : '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.max(0, Math.min(150000, Math.round(Number(manualSteps) || 0)));
    setSaving(true);
    try {
      await onSave(parsed);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">Add Steps Manually</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <input
          type="number"
          min={1}
          max={150000}
          required
          autoFocus
          value={manualSteps}
          onChange={(e) => setManualSteps(e.target.value)}
          placeholder="Steps today (e.g. 7500)"
          className="w-full min-h-[50px] rounded-2xl bg-[#161616] border border-[#222222] px-4 text-base tabular-nums text-white focus:outline-none focus:border-[#22C55E]"
        />
        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[50px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Save Steps</span>
        </button>
      </form>
    </div>
  );
};

export const ManualSleepModal: React.FC<{
  initialBedtime?: string;
  initialWakeTime?: string;
  onClose: () => void;
  onSave: (patch: {
    sleepHours: number;
    bedtime: string;
    wakeTime: string;
    sleepStages?: SleepStagesBreakdown;
  }) => Promise<void>;
}> = ({ initialBedtime = '23:15', initialWakeTime = '06:45', onClose, onSave }) => {
  const [bedtimeInput, setBedtimeInput] = useState(initialBedtime);
  const [wakeTimeInput, setWakeTimeInput] = useState(initialWakeTime);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const hrs = calculateBedWakeDurationHours(bedtimeInput, wakeTimeInput);
      const estStages = buildStagesFromTotalHours(hrs);
      await onSave({
        sleepHours: hrs,
        bedtime: bedtimeInput,
        wakeTime: wakeTimeInput,
        sleepStages: estStages,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">Log Sleep Manually</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1.5">Bedtime</label>
            <input
              type="time"
              required
              value={bedtimeInput}
              onChange={(e) => setBedtimeInput(e.target.value)}
              className="w-full min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] px-3 text-sm tabular-nums text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1.5">Wake time</label>
            <input
              type="time"
              required
              value={wakeTimeInput}
              onChange={(e) => setWakeTimeInput(e.target.value)}
              className="w-full min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] px-3 text-sm tabular-nums text-white"
            />
          </div>
        </div>

        <div className="rounded-2xl bg-[#161616] border border-[#222222] px-4 py-3 flex items-center justify-between text-xs">
          <span className="text-[#A1A1AA]">Calculated sleep</span>
          <strong className="text-[#A855F7] tabular-nums">
            {calculateBedWakeDurationHours(bedtimeInput, wakeTimeInput)} hours
          </strong>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[50px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Save Sleep</span>
        </button>
      </form>
    </div>
  );
};

interface SharedActivityDetailProps {
  userId: string;
  profile: UserProfileAnswers;
  activityDays: ActivityDayRecord[];
  healthConnectStatus: HealthConnectAvailability;
  samplePreviewEnabled: boolean;
  onToggleSamplePreview: (enabled: boolean) => void;
  onBack: () => void;
  onSyncFromWatch: () => Promise<void>;
  onSaveManualActivity: (patch: {
    steps?: number;
    sleepHours?: number;
    bedtime?: string;
    wakeTime?: string;
    sleepStages?: SleepStagesBreakdown;
  }) => Promise<void>;
}

const SamplePreviewBanner: React.FC<{ onExit: () => void }> = ({ onExit }) => (
  <div className="rounded-2xl bg-[#F97316]/10 border border-[#F97316]/35 px-4 py-3 flex items-center justify-between gap-3">
    <div className="flex items-center gap-2.5 min-w-0">
      <AlertTriangle className="w-4 h-4 text-[#F97316] shrink-0" />
      <span className="text-xs font-semibold text-[#F97316]">
        Sample data - not your real activity
      </span>
    </div>
    <button
      type="button"
      onClick={onExit}
      className="text-xs font-semibold text-white bg-[#161616] border border-[#222222] rounded-xl px-2.5 py-1.5 shrink-0"
    >
      Hide
    </button>
  </div>
);

export const StepsDetailScreen: React.FC<SharedActivityDetailProps> = ({
  userId,
  profile,
  activityDays,
  healthConnectStatus,
  samplePreviewEnabled,
  onToggleSamplePreview,
  onBack,
  onSyncFromWatch,
  onSaveManualActivity,
}) => {
  const todayKey = getTodayDateKey();
  // Strictly exclude any sample record from real calculations and coach inputs
  const realDays = useMemo(
    () => activityDays.filter((d) => d.source === 'health_connect' || d.source === 'manual'),
    [activityDays]
  );
  const realStepDays = useMemo(
    () => realDays.filter((d) => d.source === 'health_connect' || d.steps > 0),
    [realDays]
  );
  const hasRealStepsData = realStepDays.length > 0;
  const showingSample = !hasRealStepsData && samplePreviewEnabled;

  // In-memory-only display sample when user explicitly taps "Preview with sample data"
  const samplePreviewDays = useMemo(() => {
    if (!showingSample) return [];
    return buildSampleWeekActivity({
      uid: userId,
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
    showingSample,
    userId,
    profile.heightCm,
    profile.weightKg,
    profile.targetWeightKg,
    profile.age,
    profile.gender,
    profile.goal,
    profile.activityLevel,
    profile.sleepHours,
  ]);

  const realLast7 = useMemo(() => realStepDays.slice(-7), [realStepDays]);
  const realTodayRecord = useMemo(
    () => realStepDays.find((d) => d.date === todayKey),
    [realStepDays, todayKey]
  );

  // Average & plan calculations ONLY ever use real/manual days (>= 3 days required)
  const realSevenDayAvgSteps = useMemo(() => {
    if (realLast7.length < 3) return 0;
    return Math.round(realLast7.reduce((s, d) => s + (d.steps || 0), 0) / realLast7.length);
  }, [realLast7]);

  const stepPlan = useMemo(
    () =>
      computeDeterministicStepPlan({
        sevenDayAvgSteps: realSevenDayAvgSteps,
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
      realSevenDayAvgSteps,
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

  // Display series: real days if they exist; otherwise in-memory sample only if user tapped Preview
  const displayDays = hasRealStepsData ? realLast7 : samplePreviewDays;
  const displayTodayRecord = hasRealStepsData
    ? realTodayRecord
    : samplePreviewDays[samplePreviewDays.length - 1];
  const displaySteps = displayTodayRecord?.steps ?? 0;
  const hasDisplayData = hasRealStepsData || showingSample;

  const distanceKm = calculateStepDistanceKm(displaySteps, profile.heightCm);
  const kmLeft = Math.max(0, Number((stepPlan.targetDistanceKm - distanceKm).toFixed(2)));
  const caloriesBurned = calculateStepCalories(displaySteps, profile.weightKg);
  const strideCm = Math.round(calculateStrideCm(profile.heightCm));
  const fatBurnProgressPct = Math.min(
    100,
    Math.round((caloriesBurned / Math.max(1, stepPlan.fatBurnTargetKcal)) * 100)
  );
  const fatBurnGoalReached = hasDisplayData && caloriesBurned >= stepPlan.fatBurnTargetKcal;
  const estimatedFatGrams = calculateEstimatedFatGrams(caloriesBurned);

  const [coachAdvice, setCoachAdvice] = useState<ActivityCoachAdvice | null>(null);
  const [coachLoading, setCoachLoading] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [showRationale, setShowRationale] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const loadCoach = async () => {
    setCoachLoading(true);
    try {
      const advice = await fetchActivityCoachAdvice({
        dailyStepGoal: stepPlan.dailyStepGoal,
        fatBurnTargetKcal: stepPlan.fatBurnTargetKcal,
        sevenDayAvgSteps: realSevenDayAvgSteps,
        todaySteps: realTodayRecord?.steps ?? 0,
        sleepGoalHours: computeRecommendedSleepHours(profile.age),
        lastNightSleepHours: realTodayRecord?.sleepHours ?? 0,
        sevenDaySleepHours: realLast7.map((d) => d.sleepHours || 0),
        realDaysCount: realStepDays.length,
        isStarterGoal: stepPlan.isStarterGoal,
        age: profile.age,
        goal: profile.goal,
      });
      setCoachAdvice(advice);
    } catch {
      setCoachAdvice({
        stepExplanation: stepPlan.isStarterGoal
          ? `Your starter goal of ${stepPlan.dailyStepGoal.toLocaleString()} steps (~${stepPlan.fatBurnTargetKcal} kcal walking target) is based on your profile. Once 3 days of real or manual activity are recorded, it adapts to your pace.`
          : `Your daily goal of ${stepPlan.dailyStepGoal.toLocaleString()} steps builds gently on your real ${realStepDays.length}-day average (${realSevenDayAvgSteps.toLocaleString()} steps) and stays safely under +1,500/week.`,
        sleepGoalHours: computeRecommendedSleepHours(profile.age),
        sleepTip: 'Keep a steady bedtime to support daily recovery.',
      });
    } finally {
      setCoachLoading(false);
    }
  };

  useEffect(() => {
    loadCoach();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepPlan.dailyStepGoal, stepPlan.fatBurnTargetKcal, realStepDays.length]);

  const handleSyncTap = async () => {
    if (!healthConnectStatus.available || !healthConnectStatus.hasPermission) {
      setShowRationale(true);
      return;
    }
    setSyncing(true);
    try {
      await onSyncFromWatch();
    } finally {
      setSyncing(false);
    }
  };

  const maxChartSteps = Math.max(
    stepPlan.dailyStepGoal,
    ...displayDays.map((d) => d.steps || 0),
    2000
  );

  const hcStatus = getHealthConnectStatusLine(healthConnectStatus, realTodayRecord?.syncedAt);

  return (
    <div className="space-y-4 pb-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D0D0D] border border-[#222222] flex items-center justify-center text-white active:scale-95"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-white">Steps &amp; Walking</h1>
            <p className="text-xs text-[#A1A1AA]">{hcStatus.text}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSyncTap}
          disabled={syncing}
          className="min-h-[40px] px-3 rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-[#22C55E] flex items-center gap-1.5 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>Connect watch</span>
        </button>
      </div>

      {showingSample && <SamplePreviewBanner onExit={() => onToggleSamplePreview(false)} />}

      {/* Hero Ring + Empty State or Real/Sample Preview */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5 flex flex-col items-center text-center space-y-4">
        <ProgressRing
          size={168}
          strokeWidth={13}
          progress={hasDisplayData ? displaySteps / Math.max(1, stepPlan.dailyStepGoal) : 0}
          color="#22C55E"
        >
          <Footprints className="w-5 h-5 text-[#22C55E] mb-1" />
          <div className="text-3xl font-bold tabular-nums text-white leading-none">
            {hasDisplayData ? displaySteps.toLocaleString() : '—'}
          </div>
          <div className="text-xs text-[#A1A1AA] tabular-nums mt-1">
            {hasDisplayData
              ? `of ${stepPlan.dailyStepGoal.toLocaleString()} goal`
              : `Goal ${stepPlan.dailyStepGoal.toLocaleString()}`}
          </div>
        </ProgressRing>

        {!hasDisplayData ? (
          <div className="w-full space-y-2.5 pt-1">
            <p className="text-xs text-[#A1A1AA]">
              No real step data recorded yet. Sync your watch or enter today&apos;s steps manually.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowRationale(true)}
                className="min-h-[44px] rounded-2xl bg-[#22C55E] text-black font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Watch className="w-3.5 h-3.5" />
                <span>Connect watch</span>
              </button>
              <button
                type="button"
                onClick={() => setShowManualModal(true)}
                className="min-h-[44px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-xs flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-[#22C55E]" />
                <span>Add manually</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => onToggleSamplePreview(true)}
              className="w-full min-h-[38px] text-xs font-medium text-[#A1A1AA] hover:text-white inline-flex items-center justify-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-[#22C55E]" />
              <span>Preview with sample data</span>
            </button>
          </div>
        ) : (
          <>
            <div className="w-full grid grid-cols-3 gap-2.5 text-center tabular-nums">
              <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
                <div className="text-[11px] text-[#A1A1AA]">Walked</div>
                <div className="text-base font-bold text-white mt-0.5">
                  {distanceKm.toFixed(2)} km
                </div>
              </div>
              <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
                <div className="text-[11px] text-[#A1A1AA]">To goal</div>
                <div className="text-base font-bold text-[#22C55E] mt-0.5">
                  {kmLeft.toFixed(2)} km
                </div>
              </div>
              <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
                <div className="text-[11px] text-[#A1A1AA]">Approx burn</div>
                <div className="text-base font-bold text-[#F97316] mt-0.5">
                  {caloriesBurned} kcal
                </div>
              </div>
            </div>

            <div className="text-[11px] text-[#A1A1AA] tabular-nums">
              Stride length ≈ {strideCm} cm ({profile.heightCm} cm × 0.415) · Approx burn = steps
              × {profile.weightKg}kg × 0.00057
            </div>
          </>
        )}
      </div>

      {/* Fat Burn Bar */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#F97316]" />
            <h2 className="text-sm font-bold text-white">Daily Fat Burn Target</h2>
          </div>
          <span className="text-xs font-bold tabular-nums text-[#F97316]">
            {hasDisplayData ? caloriesBurned : 0} / {stepPlan.fatBurnTargetKcal} kcal
          </span>
        </div>

        <div className="h-3 w-full rounded-full bg-[#161616] overflow-hidden border border-[#222222]">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${hasDisplayData ? fatBurnProgressPct : 0}%`,
              backgroundColor: fatBurnGoalReached ? '#22C55E' : '#F97316',
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-xs">
          {fatBurnGoalReached ? (
            <span className="font-semibold text-[#22C55E] flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              Fat burning goal reached
            </span>
          ) : (
            <span className="text-[#A1A1AA] tabular-nums">
              {Math.max(0, stepPlan.fatBurnTargetKcal - (hasDisplayData ? caloriesBurned : 0))}{' '}
              kcal left to daily limit
            </span>
          )}
          <span className="text-white font-semibold tabular-nums">
            ~{hasDisplayData ? estimatedFatGrams : 0}g fat{' '}
            <span className="text-[#A1A1AA] font-normal">(estimate)</span>
          </span>
        </div>
        <p className="text-[11px] text-[#A1A1AA]">
          Estimated fat burned = walking kcal / 7.7. Estimate only.
        </p>
      </div>

      {/* AI Coach Card (never uses sample data) */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#22C55E]" />
            <h2 className="text-sm font-bold text-white">AI Walking Coach</h2>
          </div>
          <button
            type="button"
            onClick={loadCoach}
            disabled={coachLoading}
            className="text-xs text-[#22C55E] font-semibold"
          >
            {coachLoading ? 'Updating...' : 'Refresh'}
          </button>
        </div>

        {stepPlan.isStarterGoal && (
          <div className="text-[11px] font-medium text-[#22C55E]">
            Starter goal - improves after 3 days of data
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
          <div className="rounded-xl bg-[#161616] border border-[#222222] px-3 py-2">
            <span className="text-[#A1A1AA]">Goal: </span>
            <strong className="text-white">{stepPlan.dailyStepGoal.toLocaleString()} steps</strong>
          </div>
          <div className="rounded-xl bg-[#161616] border border-[#222222] px-3 py-2">
            <span className="text-[#A1A1AA]">Fat Burn Limit: </span>
            <strong className="text-[#F97316]">{stepPlan.fatBurnTargetKcal} kcal</strong>
          </div>
        </div>

        {coachLoading ? (
          <div className="flex items-center gap-2 text-xs text-[#A1A1AA] py-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#22C55E]" />
            <span>Personalizing note...</span>
          </div>
        ) : (
          <p className="text-xs text-white/90 leading-relaxed">
            {coachAdvice?.stepExplanation}
          </p>
        )}
      </div>

      {/* 7-Day Steps Bar Chart */}
      {displayDays.length > 0 && (
        <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">
              {showingSample ? 'Sample 7-Day Preview' : 'Recent Real Step History'}
            </h2>
            {!showingSample && (
              <span className="text-xs text-[#A1A1AA] tabular-nums">
                {realStepDays.length >= 3
                  ? `Avg: ${realSevenDayAvgSteps.toLocaleString()} / day`
                  : `${realStepDays.length} of 3 days logged`}
              </span>
            )}
          </div>

          <div className="h-36 flex items-end justify-between gap-2 pt-4">
            {displayDays.map((day) => {
              const pct = Math.max(6, Math.round(((day.steps || 0) / maxChartSteps) * 100));
              const hitGoal = (day.steps || 0) >= stepPlan.dailyStepGoal;
              return (
                <div
                  key={day.date}
                  className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                >
                  <span className="text-[10px] tabular-nums text-[#A1A1AA]">
                    {day.steps >= 1000 ? `${(day.steps / 1000).toFixed(1)}k` : day.steps}
                  </span>
                  <div className="w-full max-w-[28px] flex-1 flex items-end bg-[#161616] rounded-t-lg overflow-hidden">
                    <div
                      className="w-full rounded-t-lg transition-all duration-300"
                      style={{
                        height: `${pct}%`,
                        backgroundColor: hitGoal ? '#22C55E' : '#3B82F6',
                      }}
                    />
                  </div>
                  <span className="text-[10px] tabular-nums text-[#A1A1AA]">
                    {day.date.slice(8)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Manual Steps CTA + Health Connect Status */}
      <button
        type="button"
        onClick={() => setShowManualModal(true)}
        className="w-full min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
      >
        <Plus className="w-4 h-4 text-[#22C55E]" />
        <span>Add steps manually</span>
      </button>

      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-white font-semibold">
            <Watch
              className={`w-4 h-4 ${
                hcStatus.tone === 'connected'
                  ? 'text-[#22C55E]'
                  : hcStatus.tone === 'warning'
                    ? 'text-[#F97316]'
                    : 'text-[#A1A1AA]'
              }`}
            />
            <span>{hcStatus.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowRationale(true)}
            className="text-[#22C55E] font-semibold shrink-0"
          >
            {healthConnectStatus.hasPermission ? 'Sync' : 'Connect watch'}
          </button>
        </div>

        <p className="text-[#A1A1AA] leading-relaxed">
          Make sure your watch app (Samsung Health, Fitbit, Garmin, Zepp) is syncing to Health
          Connect.
        </p>

        {!healthConnectStatus.installed && (
          <button
            type="button"
            onClick={openHealthConnectAppOrInstall}
            className="text-[#22C55E] font-semibold inline-flex items-center gap-1"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Get Health Connect on Google Play</span>
          </button>
        )}
      </div>

      <p className="text-center text-[11px] text-[#A1A1AA] px-2">
        Activity, walking calories, and fat burn numbers are estimates only, not medical advice.
      </p>

      {showManualModal && (
        <ManualStepsModal
          initialSteps={realTodayRecord?.steps ?? 0}
          onClose={() => setShowManualModal(false)}
          onSave={async (steps) => {
            await onSaveManualActivity({ steps });
          }}
        />
      )}

      {showRationale && (
        <HealthConnectRationaleModal
          onClose={() => setShowRationale(false)}
          onSyncCompleted={onSyncFromWatch}
        />
      )}
    </div>
  );
};

const STAGE_META: Record<
  'awake' | 'rem' | 'light' | 'deep',
  { label: string; color: string; rowIndex: number }
> = {
  awake: { label: 'Awake', color: '#F97316', rowIndex: 0 },
  rem: { label: 'REM', color: '#38BDF8', rowIndex: 1 },
  light: { label: 'Light', color: '#818CF8', rowIndex: 2 },
  deep: { label: 'Deep', color: '#22C55E', rowIndex: 3 },
};

const SleepHypnogram: React.FC<{
  stages: SleepStagesBreakdown;
  bedtime?: string;
  wakeTime?: string;
}> = ({ stages, bedtime = '23:15', wakeTime = '06:45' }) => {
  const segments: SleepStageSegment[] = useMemo(() => {
    if (stages.segments && stages.segments.length > 0) return stages.segments;
    return [
      { stage: 'light', startMinute: 0, durationMinutes: Math.max(10, stages.light) },
      {
        stage: 'deep',
        startMinute: Math.max(10, stages.light),
        durationMinutes: Math.max(10, stages.deep),
      },
      {
        stage: 'rem',
        startMinute: Math.max(20, stages.light + stages.deep),
        durationMinutes: Math.max(10, stages.rem),
      },
    ];
  }, [stages]);

  const totalMinutes = Math.max(
    60,
    segments.reduce((s, seg) => s + seg.durationMinutes, 0)
  );

  const width = 320;
  const height = 112;
  const leftPad = 42;
  const rightPad = 10;
  const topPad = 10;
  const rowHeight = 22;
  const plotW = width - leftPad - rightPad;

  return (
    <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-32"
        role="img"
        aria-label="Sleep stages hypnogram timeline"
      >
        {(['awake', 'rem', 'light', 'deep'] as const).map((key) => {
          const meta = STAGE_META[key];
          const y = topPad + meta.rowIndex * rowHeight;
          return (
            <g key={key}>
              <text x="0" y={y + 13} fill="#A1A1AA" fontSize="9.5" fontWeight="600">
                {meta.label}
              </text>
              <line
                x1={leftPad}
                x2={width - rightPad}
                y1={y + 9}
                y2={y + 9}
                stroke="#222222"
                strokeDasharray="2 3"
              />
            </g>
          );
        })}

        {(() => {
          let cursorMin = 0;
          return segments.map((seg, i) => {
            const x = leftPad + (cursorMin / totalMinutes) * plotW;
            const w = Math.max(4, (seg.durationMinutes / totalMinutes) * plotW);
            cursorMin += seg.durationMinutes;
            const meta = STAGE_META[seg.stage];
            const y = topPad + meta.rowIndex * rowHeight + 2;
            return (
              <rect
                key={`${seg.stage}-${i}`}
                x={x}
                y={y}
                width={w}
                height={14}
                rx={4}
                fill={meta.color}
                fillOpacity={0.9}
              />
            );
          });
        })()}
      </svg>

      <div className="flex items-center justify-between text-[11px] text-[#A1A1AA] tabular-nums pl-[42px] pr-2 mt-1">
        <span>Bed {bedtime}</span>
        <span>Wake {wakeTime}</span>
      </div>
    </div>
  );
};

export const SleepDetailScreen: React.FC<SharedActivityDetailProps> = ({
  userId,
  profile,
  activityDays,
  healthConnectStatus,
  samplePreviewEnabled,
  onToggleSamplePreview,
  onBack,
  onSyncFromWatch,
  onSaveManualActivity,
}) => {
  const todayKey = getTodayDateKey();
  // Strictly isolate real/manual days from any sample data
  const realDays = useMemo(
    () => activityDays.filter((d) => d.source === 'health_connect' || d.source === 'manual'),
    [activityDays]
  );
  const realSleepDays = useMemo(
    () => realDays.filter((d) => (d.sleepHours || 0) > 0),
    [realDays]
  );
  const hasRealSleepData = realSleepDays.length > 0;
  const showingSample = !hasRealSleepData && samplePreviewEnabled;
  const isStarterGoal = realSleepDays.length < 3;

  // In-memory-only preview dataset when user explicitly asks for sample preview
  const samplePreviewDays = useMemo(() => {
    if (!showingSample) return [];
    return buildSampleWeekActivity({
      uid: userId,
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
    showingSample,
    userId,
    profile.heightCm,
    profile.weightKg,
    profile.targetWeightKg,
    profile.age,
    profile.gender,
    profile.goal,
    profile.activityLevel,
    profile.sleepHours,
  ]);

  const realLast7 = useMemo(() => realSleepDays.slice(-7), [realSleepDays]);
  const realTodayRecord = useMemo(
    () =>
      realSleepDays.find((d) => d.date === todayKey) ||
      realSleepDays[realSleepDays.length - 1],
    [realSleepDays, todayKey]
  );

  const recommendedHours = useMemo(() => computeRecommendedSleepHours(profile.age), [profile.age]);

  const displayDays = hasRealSleepData ? realLast7 : samplePreviewDays;
  const displayRecord = hasRealSleepData
    ? realTodayRecord
    : samplePreviewDays[samplePreviewDays.length - 1];
  const hasDisplayData = hasRealSleepData || showingSample;

  const displaySleepHours = hasDisplayData ? displayRecord?.sleepHours ?? 0 : 0;
  const totalMinutes = Math.round(displaySleepHours * 60);
  const stages: SleepStagesBreakdown | undefined = useMemo(() => {
    if (!hasDisplayData || displaySleepHours <= 0) return undefined;
    return (
      displayRecord?.sleepStages ??
      buildStagesFromTotalHours(displaySleepHours)
    );
  }, [hasDisplayData, displayRecord?.sleepStages, displaySleepHours]);

  const stageSum = stages ? Math.max(1, stages.deep + stages.light + stages.rem + stages.awake) : 1;
  const quality = hasDisplayData
    ? displayRecord?.sleepQuality || getSleepQualityLabel(displaySleepHours, stages?.awake ?? 0)
    : 'Not logged';

  const [coachAdvice, setCoachAdvice] = useState<ActivityCoachAdvice | null>(null);
  const [coachLoading, setCoachLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [showRationale, setShowRationale] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);

  const loadCoach = async () => {
    setCoachLoading(true);
    try {
      const realStepDays = realDays.filter((d) => d.source === 'health_connect' || d.steps > 0);
      const realAvgSteps =
        realStepDays.length >= 3
          ? Math.round(
              realStepDays.slice(-7).reduce((s, d) => s + (d.steps || 0), 0) /
                Math.min(7, realStepDays.length)
            )
          : 0;
      const stepPlan = computeDeterministicStepPlan({
        sevenDayAvgSteps: realAvgSteps,
        realDaysCount: realStepDays.length,
        age: profile.age,
        gender: profile.gender,
        weightKg: profile.weightKg,
        targetWeightKg: profile.targetWeightKg,
        goal: profile.goal,
        activityLevel: profile.activityLevel,
        heightCm: profile.heightCm,
      });
      const advice = await fetchActivityCoachAdvice({
        dailyStepGoal: stepPlan.dailyStepGoal,
        fatBurnTargetKcal: stepPlan.fatBurnTargetKcal,
        sevenDayAvgSteps: realAvgSteps,
        todaySteps: realTodayRecord?.steps ?? 0,
        sleepGoalHours: recommendedHours,
        lastNightSleepHours: realTodayRecord?.sleepHours ?? 0,
        sevenDaySleepHours: realLast7.map((d) => d.sleepHours || 0),
        realDaysCount: realSleepDays.length,
        isStarterGoal,
        age: profile.age,
        goal: profile.goal,
      });
      setCoachAdvice(advice);
    } catch {
      setCoachAdvice({
        stepExplanation: 'Keep building steady daily steps.',
        sleepGoalHours: recommendedHours,
        sleepTip: isStarterGoal
          ? `Your starter goal of ${recommendedHours}h tonight is based on your age. Sync your watch or log 3 nights for personalized sleep coaching.`
          : `Aim for ${recommendedHours}h tonight by keeping screens off 30 minutes before bed.`,
      });
    } finally {
      setCoachLoading(false);
    }
  };

  useEffect(() => {
    loadCoach();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recommendedHours, realSleepDays.length]);

  const handleSyncTap = async () => {
    if (!healthConnectStatus.available || !healthConnectStatus.hasPermission) {
      setShowRationale(true);
      return;
    }
    setSyncing(true);
    try {
      await onSyncFromWatch();
    } finally {
      setSyncing(false);
    }
  };

  const hcStatus = getHealthConnectStatusLine(healthConnectStatus, realTodayRecord?.syncedAt);

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D0D0D] border border-[#222222] flex items-center justify-center text-white active:scale-95"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-white">Sleep &amp; Recovery</h1>
            <p className="text-xs text-[#A1A1AA]">{hcStatus.text}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSyncTap}
          disabled={syncing}
          className="min-h-[40px] px-3 rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-[#22C55E] flex items-center gap-1.5 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>Connect watch</span>
        </button>
      </div>

      {showingSample && <SamplePreviewBanner onExit={() => onToggleSamplePreview(false)} />}

      {/* Total Sleep Card */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <ProgressRing
            size={112}
            strokeWidth={10}
            progress={hasDisplayData ? displaySleepHours / Math.max(1, recommendedHours) : 0}
            color="#A855F7"
          >
            <Moon className="w-4 h-4 text-[#A855F7] mb-0.5" />
            <div className="text-lg font-bold tabular-nums text-white leading-tight">
              {hasDisplayData && totalMinutes > 0 ? formatMinutesAsHourMin(totalMinutes) : '—'}
            </div>
          </ProgressRing>

          <div className="flex-1 space-y-2 tabular-nums">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#A1A1AA]">Quality</span>
              <span
                className={`font-bold ${hasDisplayData ? 'text-[#22C55E]' : 'text-[#A1A1AA]'}`}
              >
                {quality}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#A1A1AA]">Bedtime</span>
              <span className="font-semibold text-white">
                {hasDisplayData ? displayRecord?.bedtime || '—' : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#A1A1AA]">Wake time</span>
              <span className="font-semibold text-white">
                {hasDisplayData ? displayRecord?.wakeTime || '—' : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#A1A1AA]">Target</span>
              <span className="font-semibold text-[#A855F7]">{recommendedHours}h / night</span>
            </div>
          </div>
        </div>

        {!hasDisplayData && (
          <div className="space-y-2.5 pt-1 border-t border-[#222222]">
            <p className="text-xs text-[#A1A1AA] text-center">
              No real sleep session logged yet. Connect your watch or add bedtime &amp; wake time
              manually.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowRationale(true)}
                className="min-h-[44px] rounded-2xl bg-[#22C55E] text-black font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Watch className="w-3.5 h-3.5" />
                <span>Connect watch</span>
              </button>
              <button
                type="button"
                onClick={() => setShowManualModal(true)}
                className="min-h-[44px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-xs flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-[#A855F7]" />
                <span>Add manually</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => onToggleSamplePreview(true)}
              className="w-full min-h-[38px] text-xs font-medium text-[#A1A1AA] hover:text-white inline-flex items-center justify-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-[#A855F7]" />
              <span>Preview with sample data</span>
            </button>
          </div>
        )}
      </div>

      {/* Hypnogram + Sleep Stage Breakdown (only shown when real or explicitly previewed data exists) */}
      {stages && (
        <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-3.5">
          <h2 className="text-sm font-bold text-white">Sleep Stage Breakdown</h2>

          <SleepHypnogram
            stages={stages}
            bedtime={displayRecord?.bedtime || '23:15'}
            wakeTime={displayRecord?.wakeTime || '06:45'}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
            {(
              [
                ['deep', stages.deep],
                ['light', stages.light],
                ['rem', stages.rem],
                ['awake', stages.awake],
              ] as const
            ).map(([key, mins]) => {
              const meta = STAGE_META[key];
              const pct = Math.round((mins / stageSum) * 100);
              return (
                <div
                  key={key}
                  className="rounded-2xl bg-[#161616] border border-[#222222] p-3 space-y-1"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full inline-block"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="text-[11px] font-semibold text-[#A1A1AA]">{meta.label}</span>
                  </div>
                  <div className="text-sm font-bold text-white">{formatMinutesAsHourMin(mins)}</div>
                  <div className="text-[11px] font-semibold" style={{ color: meta.color }}>
                    {pct}%
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* AI Sleep Coach Card */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#A855F7]" />
            <h2 className="text-sm font-bold text-white">AI Sleep Coach</h2>
          </div>
          <span className="text-xs font-semibold text-[#A855F7] tabular-nums">
            Goal: {coachAdvice?.sleepGoalHours ?? recommendedHours} hrs
          </span>
        </div>

        {isStarterGoal && (
          <div className="text-[11px] font-medium text-[#A855F7]">
            Starter goal - improves after 3 days of data
          </div>
        )}

        {coachLoading ? (
          <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#A855F7]" />
            <span>Personalizing sleep goal...</span>
          </div>
        ) : (
          <p className="text-xs text-white/90 leading-relaxed">{coachAdvice?.sleepTip}</p>
        )}
      </div>

      {/* 7-Day Sleep Bar Chart */}
      {displayDays.length > 0 && (
        <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">
              {showingSample ? 'Sample 7-Day Sleep Preview' : 'Recent Sleep History'}
            </h2>
            <span className="text-xs text-[#A1A1AA] tabular-nums">Goal: {recommendedHours}h</span>
          </div>

          <div className="h-36 flex items-end justify-between gap-2 pt-4">
            {displayDays.map((day) => {
              const hrs = day.sleepHours || 0;
              const pct = Math.max(8, Math.min(100, Math.round((hrs / 10) * 100)));
              const hitGoal = hrs >= recommendedHours;
              return (
                <div
                  key={day.date}
                  className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                >
                  <span className="text-[10px] tabular-nums text-[#A1A1AA]">
                    {hrs > 0 ? `${hrs.toFixed(1)}h` : '—'}
                  </span>
                  <div className="w-full max-w-[28px] flex-1 flex items-end bg-[#161616] rounded-t-lg overflow-hidden">
                    <div
                      className="w-full rounded-t-lg transition-all duration-300"
                      style={{
                        height: `${pct}%`,
                        backgroundColor: hitGoal ? '#22C55E' : '#A855F7',
                      }}
                    />
                  </div>
                  <span className="text-[10px] tabular-nums text-[#A1A1AA]">
                    {day.date.slice(8)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Log Sleep Manually */}
      <button
        type="button"
        onClick={() => setShowManualModal(true)}
        className="w-full min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
      >
        <Clock className="w-4 h-4 text-[#A855F7]" />
        <span>Log sleep manually</span>
      </button>

      {/* Health Connect Status */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-white font-semibold">
            <Watch
              className={`w-4 h-4 ${
                hcStatus.tone === 'connected'
                  ? 'text-[#22C55E]'
                  : hcStatus.tone === 'warning'
                    ? 'text-[#F97316]'
                    : 'text-[#A1A1AA]'
              }`}
            />
            <span>{hcStatus.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowRationale(true)}
            className="text-[#22C55E] font-semibold shrink-0"
          >
            {healthConnectStatus.hasPermission ? 'Sync' : 'Connect watch'}
          </button>
        </div>
        <p className="text-[#A1A1AA] leading-relaxed">
          Make sure your watch app (Samsung Health, Fitbit, Garmin, Zepp) is syncing to Health
          Connect.
        </p>
      </div>

      <p className="text-center text-[11px] text-[#A1A1AA] px-2">
        Sleep stages and recovery insights are estimates only, not medical advice.
      </p>

      {showManualModal && (
        <ManualSleepModal
          initialBedtime={realTodayRecord?.bedtime || '23:15'}
          initialWakeTime={realTodayRecord?.wakeTime || '06:45'}
          onClose={() => setShowManualModal(false)}
          onSave={async (patch) => {
            await onSaveManualActivity(patch);
          }}
        />
      )}

      {showRationale && (
        <HealthConnectRationaleModal
          onClose={() => setShowRationale(false)}
          onSyncCompleted={onSyncFromWatch}
        />
      )}
    </div>
  );
};
