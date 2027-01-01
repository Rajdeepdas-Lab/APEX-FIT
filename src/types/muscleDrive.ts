export interface GpsRunPoint {
  lat: number;
  lng: number;
  t: number; // unix ms
}

export interface GpsRunRecord {
  id: string;
  ownerId: string;
  startedAt: string; // ISO
  endedAt: string; // ISO
  durationSec: number;
  distanceKm: number;
  avgPaceSecPerKm: number;
  estimatedCalories: number;
  route: GpsRunPoint[]; // downsampled <= 300 points
}

export type PlanTrack = 'beginner30' | 'standard';

export interface SoloProgressStats {
  xpTotal: number;
  level: number;
  workoutsCompleted: number;
  currentStreakDays: number;
  longestStreakDays: number;
  totalRunKm: number;
  comebacksCompleted: number;
  unlockedBadgeIds: string[];
  completedBeginnerDays: number[];
  activePlanTrack?: PlanTrack;
  dailyXpDate?: string;
  dailyWaterXpAwarded?: boolean;
  dailyMealsXpAwarded?: boolean;
  dailyRunXpAwarded?: number;
  avatarPresetId?: AvatarPresetId;
  updatedAt: string;
}

export interface PrivateTransformationPhoto {
  id: string;
  label: 'day1' | 'current' | string;
  takenAt: string; // ISO
  localDataUrl: string; // strictly local IndexedDB/localStorage only
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  category: 'consistency' | 'workouts' | 'running' | 'planning' | 'comeback';
  iconName: string;
  thresholdLabel: string;
}

export interface CustomSplitExercise {
  exerciseId: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
}

export interface CustomWorkoutSplit {
  id: string;
  ownerId: string;
  name: string; // e.g., Push, Pull, Legs, Rest
  weekdays: number[]; // 0 = Sun .. 6 = Sat
  isRestDay?: boolean;
  exercises: CustomSplitExercise[];
  createdAt?: string;
  updatedAt: string;
}

export type AlarmToneId = 'beep' | 'chime' | 'pulse' | 'custom';

export type AvatarPresetId =
  | 'photo'
  | 'apex-emerald'
  | 'slate-runner'
  | 'iron-hex'
  | 'pulse-wave'
  | 'summit-peak'
  | 'core-ring'
  | 'bolt-fit'
  | 'zen-flow';

export interface BeginnerPlanDay {
  dayNumber: number;
  week: number;
  dayType: 'A' | 'B' | 'C' | 'D';
  title: string;
  focus: string;
  estimatedMinutes: number;
  isGraduationTest?: boolean;
  warmup: string[];
  exercises: Array<{
    id: string;
    name: string;
    sets: number;
    reps: string;
    restSeconds: number;
    formTip: string;
  }>;
  cooldown: string[];
}

export interface ComebackStatus {
  active: boolean;
  missedDaysInLast7: number;
  daysSinceLastWorkout: number | null;
  reason: string;
}

export interface LevelInfo {
  level: number;
  title: string;
  minXp: number;
  maxXp: number;
  progressPct: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
}
