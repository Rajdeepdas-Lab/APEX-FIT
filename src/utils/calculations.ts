import {
  ActivityLevel,
  CalculatedTargets,
  Gender,
  GoalType,
  PaceType,
  UserProfileAnswers,
} from '../types';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
};

const GOAL_PROTEIN_G_PER_KG: Record<GoalType, number> = {
  lose_weight: 1.9,
  gain_weight: 1.8,
  build_muscle: 2.1,
  stay_fit: 1.6,
};

const SPEED_DEFICIT_KCAL: Record<PaceType, number> = {
  slow: 300,
  moderate: 500,
  fast: 700,
};

const SPEED_SURPLUS_KCAL: Record<PaceType, number> = {
  slow: 200,
  moderate: 350,
  fast: 500,
};

export function getBmiCategory(bmi: number): string {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

export function calculateMifflinStJeorBmr(
  weightKg: number,
  heightCm: number,
  age: number,
  gender: Gender
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  if (gender === 'male') return Math.round(base + 5);
  if (gender === 'female') return Math.round(base - 161);
  return Math.round(base - 78);
}

export function calculateTargets(profile: UserProfileAnswers): CalculatedTargets {
  const heightM = Math.max(1.2, profile.heightCm / 100);
  const bmi = Math.round((profile.weightKg / (heightM * heightM)) * 10) / 10;
  const bmiCategory = getBmiCategory(bmi);

  const bmr = calculateMifflinStJeorBmr(
    profile.weightKg,
    profile.heightCm,
    profile.age,
    profile.gender
  );

  const multiplier = ACTIVITY_MULTIPLIERS[profile.activityLevel] ?? 1.375;
  const tdee = Math.round(bmr * multiplier);

  const minFloor = profile.gender === 'male' ? 1500 : 1200;
  let calories = tdee;

  if (profile.goal === 'lose_weight') {
    calories = tdee - (SPEED_DEFICIT_KCAL[profile.speed] ?? 500);
  } else if (profile.goal === 'gain_weight') {
    calories = tdee + (SPEED_SURPLUS_KCAL[profile.speed] ?? 350);
  } else if (profile.goal === 'build_muscle') {
    const leanSurplus = profile.speed === 'fast' ? 350 : profile.speed === 'moderate' ? 250 : 150;
    calories = tdee + leanSurplus;
  }

  calories = Math.max(minFloor, Math.round(calories));

  const proteinFactor = GOAL_PROTEIN_G_PER_KG[profile.goal] ?? 1.8;
  let proteinG = Math.round(profile.weightKg * proteinFactor);
  // Keep protein within safe bounds so remaining calories cover essential fats & carbs
  const maxProteinG = Math.floor((calories * 0.4) / 4);
  proteinG = Math.min(proteinG, maxProteinG);

  const fatCalories = Math.round(calories * 0.27);
  const fatG = Math.max(35, Math.round(fatCalories / 9));

  const remainingForCarbs = Math.max(120, calories - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingForCarbs / 4);

  const extraActiveLitres =
    profile.activityLevel === 'very_active'
      ? 0.6
      : profile.activityLevel === 'moderately_active'
        ? 0.4
        : 0.2;
  const waterLitres = Math.min(
    4.5,
    Math.max(2.0, Math.round((profile.weightKg * 0.033 + extraActiveLitres) * 10) / 10)
  );

  let estimatedWeeks = 0;
  const weightDiff = Math.abs(profile.targetWeightKg - profile.weightKg);
  const dailyDelta = Math.abs(calories - tdee);
  if (weightDiff >= 0.5 && dailyDelta >= 100 && profile.goal !== 'stay_fit') {
    const totalKcalChange = weightDiff * 7700;
    estimatedWeeks = Math.max(1, Math.round(totalKcalChange / (dailyDelta * 7)));
  }

  return {
    bmi,
    bmiCategory,
    bmr,
    tdee,
    calories,
    proteinG,
    carbsG,
    fatG,
    waterLitres,
    estimatedWeeks,
  };
}

export function formatWeight(kg: number, unit: 'kg' | 'lb'): string {
  if (unit === 'lb') {
    return `${(kg * 2.20462).toFixed(1)} lb`;
  }
  return `${kg.toFixed(1)} kg`;
}

export function formatHeight(cm: number, unit: 'cm' | 'ft'): string {
  if (unit === 'ft') {
    const totalInches = Math.round(cm / 2.54);
    const feet = Math.floor(totalInches / 12);
    const inches = totalInches % 12;
    return `${feet}'${inches}"`;
  }
  return `${Math.round(cm)} cm`;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLastNDaysKeys(n: number): string[] {
  const keys: string[] = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    keys.push(`${y}-${m}-${day}`);
  }
  return keys;
}
