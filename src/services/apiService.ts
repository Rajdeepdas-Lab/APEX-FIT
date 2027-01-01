import { auth } from '../firebase';
import { findWestBengalFoodMatch } from '../data/foods';
import { VALID_EXERCISE_IDS, resolveClosestExercise } from '../data/exerciseCatalog';
import {
  ActivityCoachAdvice,
  CalculatedTargets,
  CoachMessageRecord,
  DailyLog,
  FitnessPlan,
  ScannedFoodItem,
  UserProfileAnswers,
  WorkoutDayPlan,
} from '../types';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user || user.isAnonymous || !user.emailVerified) {
    throw new Error('Please sign in with Google to use AI features.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function generatePlanFromServer(
  profile: UserProfileAnswers,
  targets: CalculatedTargets
): Promise<Omit<FitnessPlan, 'ownerId' | 'generatedAt' | 'updatedAt'>> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/plan/generate', {
    method: 'POST',
    headers,
    body: JSON.stringify({ profile, targets }),
  });

  const data = await res.json();
  if (!res.ok || !data.plan) {
    throw new Error(data.error || 'Could not generate your fitness plan.');
  }

  const rawWorkouts = Array.isArray(data.plan.weeklyWorkouts)
    ? (data.plan.weeklyWorkouts as WorkoutDayPlan[])
    : [];

  const normalizedWorkouts: WorkoutDayPlan[] = rawWorkouts.map((day) => ({
    ...day,
    exercises: Array.isArray(day.exercises)
      ? day.exercises.map((ex) => {
          const valid = ex.id && VALID_EXERCISE_IDS.has(ex.id);
          if (valid) return ex;
          const resolved = resolveClosestExercise(ex.id, ex.name, day.focus);
          return {
            ...ex,
            id: resolved.id,
            name: ex.name || resolved.name,
            formTip: ex.formTip || resolved.tip,
          };
        })
      : [],
  }));

  return {
    targets,
    weeklyWorkouts: normalizedWorkouts,
    dailyMeals: data.plan.dailyMeals,
    tips: data.plan.tips,
  };
}

export interface FoodScanResponse {
  isFood: boolean;
  isBlurry: boolean;
  statusMessage: string;
  items: ScannedFoodItem[];
  mealComment: string;
}

export async function scanFoodPhoto(
  imageBase64: string,
  mimeType: string,
  targets: CalculatedTargets,
  consumedCalories: number
): Promise<FoodScanResponse> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/food/scan', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      imageBase64,
      mimeType,
      targets: { calories: targets.calories, proteinG: targets.proteinG },
      consumedCalories,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Could not analyze photo.');
  }

  const rawItems = Array.isArray(data.items) ? data.items : [];
  const mappedItems: ScannedFoodItem[] = rawItems.map((raw: {
    name: string;
    nameBn?: string;
    portionMultiplier: number;
    portionLabel: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fibre: number;
  }) => {
    const dbMatch = findWestBengalFoodMatch(raw.name || '');
    const mult = Math.max(0.25, Math.min(10, Number(raw.portionMultiplier) || 1));

    if (dbMatch) {
      return {
        detectedName: raw.name,
        portionMultiplier: mult,
        portionLabel: raw.portionLabel || dbMatch.servingNote,
        matchedDatabaseId: dbMatch.id,
        source: 'database',
        bengaliName: '',
        englishName: dbMatch.englishName,
        servingSize: dbMatch.servingSize,
        servingUnit: dbMatch.servingUnit,
        caloriesPerServing: dbMatch.calories,
        proteinPerServing: dbMatch.protein,
        carbsPerServing: dbMatch.carbs,
        fatPerServing: dbMatch.fat,
        fibrePerServing: dbMatch.fibre,
      };
    }

    // Normalize AI estimate to per-1x serving so editable portion multiplier scales smoothly
    return {
      detectedName: raw.name,
      portionMultiplier: mult,
      portionLabel: raw.portionLabel || '1 serving',
      source: 'ai_estimate',
      bengaliName: '',
      englishName: raw.name,
      servingSize: 100,
      servingUnit: 'g',
      caloriesPerServing: Math.round((Number(raw.calories) || 0) / mult),
      proteinPerServing: Math.round(((Number(raw.protein) || 0) / mult) * 10) / 10,
      carbsPerServing: Math.round(((Number(raw.carbs) || 0) / mult) * 10) / 10,
      fatPerServing: Math.round(((Number(raw.fat) || 0) / mult) * 10) / 10,
      fibrePerServing: Math.round(((Number(raw.fibre) || 0) / mult) * 10) / 10,
    };
  });

  return {
    isFood: Boolean(data.isFood),
    isBlurry: Boolean(data.isBlurry),
    statusMessage: String(data.statusMessage || ''),
    items: mappedItems,
    mealComment: String(data.mealComment || ''),
  };
}

export async function sendCoachMessage(
  message: string,
  history: CoachMessageRecord[],
  profile: UserProfileAnswers,
  targets: CalculatedTargets,
  todayLog: DailyLog,
  image?: { base64: string; mimeType: string }
): Promise<string> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/coach/chat', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      message,
      history: history.map((m) => ({ role: m.role, text: m.text })),
      profile,
      targets,
      todayLog,
      ...(image ? { imageBase64: image.base64, imageMimeType: image.mimeType } : {}),
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.reply) {
    throw new Error(data.error || 'AI Coach is unavailable right now.');
  }
  return data.reply as string;
}

export async function fetchActivityCoachAdvice(payload: {
  dailyStepGoal: number;
  fatBurnTargetKcal: number;
  sevenDayAvgSteps: number;
  todaySteps: number;
  sleepGoalHours: number;
  lastNightSleepHours: number;
  sevenDaySleepHours: number[];
  realDaysCount: number;
  isStarterGoal: boolean;
  age: number;
  goal: string;
}): Promise<ActivityCoachAdvice> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/activity/coach', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Could not load activity coach advice.');
  }
  return data as ActivityCoachAdvice;
}
