import { Capacitor, registerPlugin } from '@capacitor/core';
import {
  ActivityDataSource,
  ActivityDayRecord,
  ActivityLevel,
  Gender,
  GoalType,
  SleepStageSegment,
  SleepStagesBreakdown,
} from '../types';
import { getTodayDateKey } from '../utils/calculations';

export const HEALTH_CONNECT_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata';

export interface HealthConnectAvailability {
  available: boolean;
  installed: boolean;
  hasPermission: boolean;
  reason?: string;
}

interface NativeHealthConnectSleepStage {
  stage: 'deep' | 'light' | 'rem' | 'awake';
  startMinute?: number;
  durationMinutes: number;
}

interface NativeHealthConnectPlugin {
  checkAvailability?: () => Promise<{ available: boolean; installed?: boolean; status?: string }>;
  checkPermissions?: () => Promise<{ steps?: boolean; sleep?: boolean }>;
  requestPermissions?: () => Promise<{ steps?: boolean; sleep?: boolean }>;
  openHealthConnectSettings?: () => Promise<void>;
  readTodaySteps?: (opts?: { date?: string }) => Promise<{ steps: number; syncedAt?: string }>;
  readLastSleepSession?: (opts?: { date?: string }) => Promise<{
    totalMinutes: number;
    bedtime?: string;
    wakeTime?: string;
    deepMinutes?: number;
    lightMinutes?: number;
    remMinutes?: number;
    awakeMinutes?: number;
    stages?: NativeHealthConnectSleepStage[];
    syncedAt?: string;
  } | null>;
}

const HealthConnectPlugin = registerPlugin<NativeHealthConnectPlugin>('HealthConnect');

export function calculateStrideCm(heightCm: number): number {
  const safeHeight = Math.min(230, Math.max(120, Number(heightCm) || 170));
  return safeHeight * 0.415;
}

export function calculateStepDistanceKm(steps: number, heightCm: number): number {
  const safeSteps = Math.max(0, Number(steps) || 0);
  const strideCm = calculateStrideCm(heightCm);
  return Math.round(((safeSteps * strideCm) / 100000) * 100) / 100;
}

export function calculateStepCalories(steps: number, weightKg: number): number {
  const safeSteps = Math.max(0, Number(steps) || 0);
  const safeWeight = Math.min(300, Math.max(30, Number(weightKg) || 70));
  return Math.round(safeSteps * safeWeight * 0.00057);
}

export function calculateEstimatedFatGrams(kcal: number): number {
  const safeKcal = Math.max(0, Number(kcal) || 0);
  return Math.round((safeKcal / 7.7) * 10) / 10;
}

export interface StepPlanCalculation {
  dailyStepGoal: number;
  fatBurnTargetKcal: number;
  sevenDayAvgSteps: number;
  targetDistanceKm: number;
  isStarterGoal: boolean;
  realDaysCount: number;
}

export function computeDeterministicStepPlan(params: {
  sevenDayAvgSteps: number;
  realDaysCount?: number;
  age: number;
  gender: Gender;
  weightKg: number;
  targetWeightKg: number;
  goal: GoalType;
  activityLevel: ActivityLevel;
  heightCm: number;
}): StepPlanCalculation {
  const baselineByActivity: Record<ActivityLevel, number> = {
    sedentary: 4500,
    lightly_active: 6000,
    moderately_active: 7800,
    very_active: 9500,
  };

  const realDaysCount = Math.max(0, Math.round(params.realDaysCount ?? 0));
  const isStarterGoal = realDaysCount < 3;
  // Never use <3 days or sample data to adjust goals; fall back to profile baseline until 3 real days exist.
  const avg = !isStarterGoal ? Math.max(0, Math.round(params.sevenDayAvgSteps || 0)) : 0;
  const startBase = avg > 0 ? avg : baselineByActivity[params.activityLevel] ?? 6000;

  let weeklyBump = 800;
  if (params.goal === 'lose_weight') weeklyBump = 1200;
  else if (params.goal === 'stay_fit') weeklyBump = 900;
  else if (params.goal === 'build_muscle') weeklyBump = 600;
  else if (params.goal === 'gain_weight') weeklyBump = 400;

  if (params.age >= 60) weeklyBump = Math.min(weeklyBump, 700);
  if (params.targetWeightKg < params.weightKg - 4) weeklyBump = Math.min(1500, weeklyBump + 250);

  // Never increase by more than +1,500/week from current 7-day average, and cap at 12,000
  const cappedBump = Math.min(1500, Math.max(300, weeklyBump));
  const rawGoal = Math.min(12000, Math.max(4000, Math.round((startBase + cappedBump) / 100) * 100));
  const dailyStepGoal = avg > 0 ? Math.min(12000, Math.min(avg + 1500, rawGoal)) : rawGoal;

  // Target fat-burning walking kcal aligned to the step goal and user weight
  const walkingKcalAtGoal = calculateStepCalories(dailyStepGoal, params.weightKg);
  const fatBurnMultiplier =
    params.goal === 'lose_weight'
      ? 1.0
      : params.goal === 'gain_weight'
        ? 0.75
        : 0.9;
  const fatBurnTargetKcal = Math.max(
    120,
    Math.round((walkingKcalAtGoal * fatBurnMultiplier) / 5) * 5
  );

  return {
    dailyStepGoal,
    fatBurnTargetKcal,
    sevenDayAvgSteps: avg,
    targetDistanceKm: calculateStepDistanceKm(dailyStepGoal, params.heightCm),
    isStarterGoal,
    realDaysCount,
  };
}

export function computeRecommendedSleepHours(age: number): number {
  if (age <= 17) return 8.5;
  if (age <= 25) return 8;
  if (age <= 64) return 7.5;
  return 7.5;
}

export function getSleepQualityLabel(hours: number, awakeMinutes = 0): string {
  if (hours <= 0) return 'Not logged';
  if (hours >= 7.2 && awakeMinutes <= 25) return 'Restorative';
  if (hours >= 6.5) return 'Good';
  if (hours >= 5.5) return 'Fair';
  return 'Low sleep';
}

export function buildSleepSegmentsFromDurations(params: {
  deep: number;
  light: number;
  rem: number;
  awake: number;
}): SleepStageSegment[] {
  const total = params.deep + params.light + params.rem + params.awake;
  if (total <= 0) return [];

  // Realistic 4-cycle night hypnogram ordering when raw minute sums don't include timestamps
  const cycles = Math.max(2, Math.min(5, Math.round(total / 90)));
  const deepChunk = Math.max(5, Math.round(params.deep / Math.max(1, cycles - 1)));
  const lightChunk = Math.max(10, Math.round(params.light / (cycles * 2)));
  const remChunk = Math.max(5, Math.round(params.rem / Math.max(1, cycles)));
  const awakeChunk = params.awake > 0 ? Math.max(3, Math.round(params.awake / Math.max(1, cycles - 2))) : 0;

  let remDeep = params.deep;
  let remLight = params.light;
  let remRem = params.rem;
  let remAwake = params.awake;
  let cursor = 0;
  const segments: SleepStageSegment[] = [];

  const pushStage = (stage: 'deep' | 'light' | 'rem' | 'awake', mins: number) => {
    if (mins <= 0) return;
    segments.push({ stage, startMinute: cursor, durationMinutes: mins });
    cursor += mins;
  };

  for (let c = 0; c < cycles; c++) {
    const l1 = Math.min(remLight, lightChunk);
    pushStage('light', l1);
    remLight -= l1;

    if (remDeep > 0) {
      const d = Math.min(remDeep, c < 2 ? Math.round(deepChunk * 1.2) : deepChunk);
      pushStage('deep', d);
      remDeep -= d;
    }

    const l2 = Math.min(remLight, lightChunk);
    pushStage('light', l2);
    remLight -= l2;

    if (remRem > 0) {
      const r = Math.min(remRem, c >= cycles - 2 ? Math.round(remRem / (cycles - c)) : remChunk);
      pushStage('rem', r);
      remRem -= r;
    }

    if (remAwake > 0 && c > 0 && c < cycles - 1) {
      const a = Math.min(remAwake, awakeChunk);
      pushStage('awake', a);
      remAwake -= a;
    }
  }

  if (remDeep > 0) pushStage('deep', remDeep);
  if (remLight > 0) pushStage('light', remLight);
  if (remRem > 0) pushStage('rem', remRem);
  if (remAwake > 0) pushStage('awake', remAwake);

  return segments;
}

export function buildStagesFromTotalHours(
  totalHours: number
): SleepStagesBreakdown | undefined {
  const totalMinutes = Math.round(totalHours * 60);
  if (totalMinutes <= 0) return undefined;
  const deep = Math.round(totalMinutes * 0.2);
  const rem = Math.round(totalMinutes * 0.22);
  const awake = Math.min(35, Math.max(5, Math.round(totalMinutes * 0.05)));
  const light = Math.max(0, totalMinutes - deep - rem - awake);
  return {
    deep,
    light,
    rem,
    awake,
    segments: buildSleepSegmentsFromDurations({ deep, light, rem, awake }),
  };
}

export async function checkHealthConnectAvailability(): Promise<HealthConnectAvailability> {
  const platform = Capacitor.getPlatform();
  if (platform !== 'android' || !Capacitor.isNativePlatform()) {
    return {
      available: false,
      installed: false,
      hasPermission: false,
      reason:
        platform === 'ios'
          ? 'Health Connect is Android-only. On iPhone or browser preview, you can log steps & sleep manually or preview with sample data.'
          : 'Running in browser preview. Android APK connects directly to Google Health Connect, or you can log steps & sleep manually.',
    };
  }

  if (!Capacitor.isPluginAvailable('HealthConnect')) {
    return {
      available: false,
      installed: false,
      hasPermission: false,
      reason:
        'Health Connect native bridge is not registered in this build. Install Health Connect and rebuild with Capacitor Android to auto-sync your watch.',
    };
  }

  try {
    const avail = await HealthConnectPlugin.checkAvailability?.();
    if (!avail?.available) {
      return {
        available: false,
        installed: Boolean(avail?.installed),
        hasPermission: false,
        reason: 'Health Connect is not installed on this Android phone.',
      };
    }
    const perms = await HealthConnectPlugin.checkPermissions?.();
    return {
      available: true,
      installed: true,
      hasPermission: Boolean(perms?.steps && perms?.sleep),
    };
  } catch {
    return {
      available: false,
      installed: false,
      hasPermission: false,
      reason: 'Could not reach Health Connect on this device.',
    };
  }
}

export async function requestHealthConnectPermissions(): Promise<boolean> {
  if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('HealthConnect')) {
    return false;
  }
  try {
    const res = await HealthConnectPlugin.requestPermissions?.();
    return Boolean(res?.steps || res?.sleep);
  } catch {
    return false;
  }
}

export async function openHealthConnectAppOrInstall(): Promise<void> {
  if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('HealthConnect')) {
    try {
      await HealthConnectPlugin.openHealthConnectSettings?.();
      return;
    } catch {
      // Fallback to Play Store link
    }
  }
  if (typeof window !== 'undefined') {
    window.open(HEALTH_CONNECT_PLAY_STORE_URL, '_blank', 'noopener,noreferrer');
  }
}

export function buildSampleWeekActivity(params: {
  uid: string;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  age: number;
  gender: Gender;
  goal: GoalType;
  activityLevel: ActivityLevel;
  defaultSleepHours: number;
}): ActivityDayRecord[] {
  const days: ActivityDayRecord[] = [];
  const baseStepsByLevel: Record<ActivityLevel, number> = {
    sedentary: 4200,
    lightly_active: 5800,
    moderately_active: 7600,
    very_active: 9200,
  };
  const base = baseStepsByLevel[params.activityLevel] ?? 5800;
  const offsets = [-650, 420, 1100, -300, 850, 1300, 350];
  const sleepOffsets = [-0.4, 0.3, 0.6, -0.2, 0.1, 0.8, 0.2];

  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const idx = 6 - i;
    const steps = Math.max(1500, base + offsets[idx]);
    const sleepHrs = Math.max(5, Math.min(9.5, Number(((params.defaultSleepHours || 7.2) + sleepOffsets[idx]).toFixed(1))));
    const stages = buildStagesFromTotalHours(sleepHrs);

    days.push({
      ownerId: params.uid,
      date: dateKey,
      steps,
      distanceKm: calculateStepDistanceKm(steps, params.heightCm),
      caloriesBurned: calculateStepCalories(steps, params.weightKg),
      stepGoal: 8000,
      fatBurnTargetKcal: 220,
      sleepHours: sleepHrs,
      sleepQuality: getSleepQualityLabel(sleepHrs, stages?.awake ?? 15),
      bedtime: '23:15',
      wakeTime: '06:45',
      sleepStages: stages,
      source: 'sample',
      syncedAt: new Date().toISOString(),
    });
  }

  const avg = Math.round(days.reduce((s, d) => s + d.steps, 0) / days.length);
  const plan = computeDeterministicStepPlan({
    sevenDayAvgSteps: avg,
    age: params.age,
    gender: params.gender,
    weightKg: params.weightKg,
    targetWeightKg: params.targetWeightKg,
    goal: params.goal,
    activityLevel: params.activityLevel,
    heightCm: params.heightCm,
  });

  return days.map((d) => ({
    ...d,
    stepGoal: plan.dailyStepGoal,
    fatBurnTargetKcal: plan.fatBurnTargetKcal,
  }));
}

export async function syncTodayFromHealthConnect(params: {
  uid: string;
  heightCm: number;
  weightKg: number;
  stepGoal: number;
  fatBurnTargetKcal: number;
}): Promise<{
  synced: boolean;
  source: ActivityDataSource;
  steps?: number;
  sleepHours?: number;
  bedtime?: string;
  wakeTime?: string;
  sleepStages?: SleepStagesBreakdown;
  syncedAt: string;
}> {
  const dateKey = getTodayDateKey();
  const nowIso = new Date().toISOString();

  if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('HealthConnect')) {
    try {
      const perms = await HealthConnectPlugin.checkPermissions?.();
      if (perms?.steps || perms?.sleep) {
        const [stepsRes, sleepRes] = await Promise.all([
          perms.steps ? HealthConnectPlugin.readTodaySteps?.({ date: dateKey }) : Promise.resolve(undefined),
          perms.sleep ? HealthConnectPlugin.readLastSleepSession?.({ date: dateKey }) : Promise.resolve(null),
        ]);

        let sleepHours: number | undefined;
        let sleepStages: SleepStagesBreakdown | undefined;

        if (sleepRes && sleepRes.totalMinutes > 0) {
          sleepHours = Math.round((sleepRes.totalMinutes / 60) * 10) / 10;
          const deep = Math.round(sleepRes.deepMinutes ?? sleepRes.totalMinutes * 0.2);
          const rem = Math.round(sleepRes.remMinutes ?? sleepRes.totalMinutes * 0.22);
          const awake = Math.round(sleepRes.awakeMinutes ?? sleepRes.totalMinutes * 0.05);
          const light = Math.max(0, Math.round(sleepRes.lightMinutes ?? sleepRes.totalMinutes - deep - rem - awake));
          const segments: SleepStageSegment[] =
            Array.isArray(sleepRes.stages) && sleepRes.stages.length > 0
              ? sleepRes.stages.map((s, idx) => ({
                  stage: s.stage,
                  startMinute: typeof s.startMinute === 'number' ? s.startMinute : idx * 20,
                  durationMinutes: s.durationMinutes,
                }))
              : buildSleepSegmentsFromDurations({ deep, light, rem, awake });

          sleepStages = { deep, light, rem, awake, segments };
        }

        return {
          synced: true,
          source: 'health_connect',
          steps: typeof stepsRes?.steps === 'number' ? Math.round(stepsRes.steps) : undefined,
          sleepHours,
          bedtime: sleepRes?.bedtime,
          wakeTime: sleepRes?.wakeTime,
          sleepStages,
          syncedAt: sleepRes?.syncedAt || stepsRes?.syncedAt || nowIso,
        };
      }
    } catch {
      // Fallback cleanly below
    }
  }

  return {
    synced: false,
    source: 'sample',
    syncedAt: nowIso,
  };
}

export function formatMinutesAsHourMin(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(m / 60);
  const mins = m % 60;
  if (hrs <= 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatRelativeSyncTime(iso?: string): string {
  if (!iso) return '0 min ago';
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs * 60} min ago`;
}

export function getHealthConnectStatusLine(
  status: HealthConnectAvailability,
  lastSyncedAt?: string
): { text: string; tone: 'connected' | 'warning' | 'muted' } {
  if (status.available && status.hasPermission) {
    return {
      text: `Connected to Health Connect - last synced ${formatRelativeSyncTime(lastSyncedAt)}`,
      tone: 'connected',
    };
  }
  if (status.available && !status.hasPermission) {
    return {
      text: 'Permission needed',
      tone: 'warning',
    };
  }
  return {
    text: 'Not connected',
    tone: 'muted',
  };
}

export function calculateBedWakeDurationHours(bedtime: string, wakeTime: string): number {
  const [bh, bm] = bedtime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  if (Number.isNaN(bh) || Number.isNaN(bm) || Number.isNaN(wh) || Number.isNaN(wm)) {
    return 7;
  }
  let bedTotal = bh * 60 + bm;
  let wakeTotal = wh * 60 + wm;
  if (wakeTotal <= bedTotal) wakeTotal += 24 * 60;
  const diffMins = Math.max(30, Math.min(16 * 60, wakeTotal - bedTotal));
  return Math.round((diffMins / 60) * 10) / 10;
}
