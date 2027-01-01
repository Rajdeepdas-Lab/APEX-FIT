import { AchievementBadge, LevelInfo, PlanTrack, SoloProgressStats } from '../types/muscleDrive';

export const XP_REWARDS = {
  WORKOUT_COMPLETE: 20,
  BEGINNER_DAY_COMPLETE: 25,
  COMEBACK_COMPLETE: 30,
  WATER_GOAL: 5,
  TWO_MEALS_LOGGED: 5,
  GPS_RUN_PER_KM: 10,
  GPS_RUN_DAILY_CAP: 100,
} as const;

export const LEVELS: Array<{ level: number; title: string; minXp: number }> = [
  { level: 1, title: 'Rookie', minXp: 0 },
  { level: 2, title: 'Starter', minXp: 100 },
  { level: 3, title: 'Mover', minXp: 250 },
  { level: 4, title: 'Builder', minXp: 450 },
  { level: 5, title: 'Consistent', minXp: 700 },
  { level: 6, title: 'Focused', minXp: 1050 },
  { level: 7, title: 'Driven', minXp: 1450 },
  { level: 8, title: 'Dedicated', minXp: 1950 },
  { level: 9, title: 'Apex Solo', minXp: 2550 },
  { level: 10, title: 'Legend', minXp: 3200 },
];

export const ACHIEVEMENT_BADGES: AchievementBadge[] = [
  {
    id: 'first-rep',
    title: 'First Rep',
    description: 'Complete your first logged workout session.',
    category: 'workouts',
    iconName: 'Dumbbell',
    thresholdLabel: '1 workout',
  },
  {
    id: 'streak-3',
    title: '3-Day Spark',
    description: 'Train 3 days in a row without breaking rhythm.',
    category: 'consistency',
    iconName: 'Flame',
    thresholdLabel: '3-day streak',
  },
  {
    id: 'streak-7',
    title: '7-Day Rhythm',
    description: 'Build a full week of consistent sessions.',
    category: 'consistency',
    iconName: 'Flame',
    thresholdLabel: '7-day streak',
  },
  {
    id: 'streak-30',
    title: '30-Day Habit',
    description: 'Stay consistent for 30 straight days.',
    category: 'consistency',
    iconName: 'Crown',
    thresholdLabel: '30-day streak',
  },
  {
    id: 'workouts-10',
    title: '10 Sessions',
    description: 'Finish 10 total workouts at your own pace.',
    category: 'workouts',
    iconName: 'Award',
    thresholdLabel: '10 workouts',
  },
  {
    id: 'workouts-30',
    title: '30 Sessions',
    description: 'Reach 30 completed workouts privately.',
    category: 'workouts',
    iconName: 'Trophy',
    thresholdLabel: '30 workouts',
  },
  {
    id: 'pts-600',
    title: '600 XP Club',
    description: 'Earn 600 personal XP through daily habits.',
    category: 'consistency',
    iconName: 'Zap',
    thresholdLabel: '600 XP',
  },
  {
    id: 'run-1k',
    title: 'First 1 km',
    description: 'Track your first 1 km outdoor run or walk.',
    category: 'running',
    iconName: 'MapPin',
    thresholdLabel: '1 km logged',
  },
  {
    id: 'run-25k',
    title: '25 km Solo',
    description: 'Cover 25 cumulative kilometres outdoors.',
    category: 'running',
    iconName: 'Footprints',
    thresholdLabel: '25 km total',
  },
  {
    id: 'comeback-hero',
    title: 'Comeback Hero',
    description: 'Restart after missed days with a Comeback session.',
    category: 'comeback',
    iconName: 'RotateCcw',
    thresholdLabel: '1 comeback',
  },
  {
    id: 'planner',
    title: 'Split Architect',
    description: 'Create your own custom weekly workout split.',
    category: 'planning',
    iconName: 'Calendar',
    thresholdLabel: '1 split saved',
  },
  {
    id: 'day-30-grad',
    title: 'Day 30 Graduate',
    description: 'Complete the 30-Day Beginner Plan Graduation Test.',
    category: 'workouts',
    iconName: 'GraduationCap',
    thresholdLabel: 'Day 30 done',
  },
];

export function createDefaultSoloProgress(): SoloProgressStats {
  return {
    xpTotal: 0,
    level: 1,
    workoutsCompleted: 0,
    currentStreakDays: 0,
    longestStreakDays: 0,
    totalRunKm: 0,
    comebacksCompleted: 0,
    unlockedBadgeIds: [],
    completedBeginnerDays: [],
    dailyXpDate: '',
    dailyWaterXpAwarded: false,
    dailyMealsXpAwarded: false,
    dailyRunXpAwarded: 0,
    avatarPresetId: 'photo',
    updatedAt: new Date().toISOString(),
  };
}

export function resolveActivePlanTrack(
  stats?: SoloProgressStats,
  experience?: string
): PlanTrack {
  if (stats?.activePlanTrack === 'beginner30' || stats?.activePlanTrack === 'standard') {
    return stats.activePlanTrack;
  }
  if ((stats?.completedBeginnerDays?.length ?? 0) > 0) {
    return 'beginner30';
  }
  if ((stats?.workoutsCompleted ?? 0) >= 3 && experience !== 'beginner') {
    return 'standard';
  }
  return experience === 'beginner' ? 'beginner30' : 'standard';
}

export function computeLevelFromXp(xpTotal: number): LevelInfo {
  const safeXp = Math.max(0, Math.round(xpTotal || 0));
  let current = LEVELS[0];
  let next: { level: number; title: string; minXp: number } | null = LEVELS[1];

  for (let i = 0; i < LEVELS.length; i++) {
    if (safeXp >= LEVELS[i].minXp) {
      current = LEVELS[i];
      next = LEVELS[i + 1] ?? null;
    }
  }

  if (!next) {
    return {
      level: current.level,
      title: current.title,
      minXp: current.minXp,
      maxXp: current.minXp,
      progressPct: 100,
      xpIntoLevel: safeXp - current.minXp,
      xpForNextLevel: 0,
    };
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const into = safeXp - current.minXp;
  return {
    level: current.level,
    title: current.title,
    minXp: current.minXp,
    maxXp: next.minXp,
    progressPct: Math.min(100, Math.max(0, Math.round((into / span) * 100))),
    xpIntoLevel: into,
    xpForNextLevel: next.minXp - safeXp,
  };
}

export function evaluateUnlockedBadges(
  stats: SoloProgressStats,
  extras?: { customSplitsCount?: number }
): string[] {
  const unlocked = new Set<string>(stats.unlockedBadgeIds || []);
  const bestStreak = Math.max(stats.currentStreakDays || 0, stats.longestStreakDays || 0);

  if (stats.workoutsCompleted >= 1) unlocked.add('first-rep');
  if (bestStreak >= 3) unlocked.add('streak-3');
  if (bestStreak >= 7) unlocked.add('streak-7');
  if (bestStreak >= 30) unlocked.add('streak-30');
  if (stats.workoutsCompleted >= 10) unlocked.add('workouts-10');
  if (stats.workoutsCompleted >= 30) unlocked.add('workouts-30');
  if (stats.xpTotal >= 600) unlocked.add('pts-600');
  if (stats.totalRunKm >= 1) unlocked.add('run-1k');
  if (stats.totalRunKm >= 25) unlocked.add('run-25k');
  if (stats.comebacksCompleted >= 1) unlocked.add('comeback-hero');
  if ((extras?.customSplitsCount || 0) >= 1) unlocked.add('planner');
  if ((stats.completedBeginnerDays || []).includes(30)) unlocked.add('day-30-grad');

  return Array.from(unlocked);
}

export function applySoloXpPatch(
  prev: SoloProgressStats,
  xpDelta: number,
  patch?: Partial<SoloProgressStats>,
  extras?: { customSplitsCount?: number }
): { next: SoloProgressStats; newlyUnlocked: AchievementBadge[] } {
  const prevSet = new Set(prev.unlockedBadgeIds || []);
  const xpTotal = Math.max(0, Math.round((prev.xpTotal || 0) + xpDelta));
  const levelInfo = computeLevelFromXp(xpTotal);

  const merged: SoloProgressStats = {
    ...prev,
    ...patch,
    xpTotal,
    level: levelInfo.level,
    updatedAt: new Date().toISOString(),
  };

  const unlockedBadgeIds = evaluateUnlockedBadges(merged, extras);
  merged.unlockedBadgeIds = unlockedBadgeIds;

  const newlyUnlocked = ACHIEVEMENT_BADGES.filter(
    (b) => unlockedBadgeIds.includes(b.id) && !prevSet.has(b.id)
  );

  return { next: merged, newlyUnlocked };
}
