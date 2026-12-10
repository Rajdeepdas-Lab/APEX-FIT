import { getExerciseById } from '../data/exerciseCatalog';
import {
  CalculatedTargets,
  FitnessPlan,
  PlanExercise,
  UserProfileAnswers,
  WorkoutDayPlan,
} from '../types';

function makePlanExercise(
  id: string,
  sets: number,
  reps: string,
  restSeconds: number
): PlanExercise {
  const catalog = getExerciseById(id);
  return {
    id: catalog?.id || 'bodyweight-squat',
    name: catalog?.name || 'Bodyweight squat',
    sets,
    reps,
    restSeconds,
    formTip: catalog?.tip || 'Keep steady form through each repetition.',
  };
}

function buildMealSuggestions(profile: UserProfileAnswers, targets: CalculatedTargets) {
  const cal = targets.calories;
  const prot = targets.proteinG;

  if (profile.dietType === 'vegetarian') {
    return {
      breakfast: {
        title: 'Chire Doi & Roasted Chana',
        nameBn: 'চিঁড়ে দই ও ভাজা ছোলা',
        suggestion: 'Flattened rice with plain curd, banana, and a handful of roasted chana.',
        approxCalories: Math.round(cal * 0.24),
        approxProteinG: Math.round(prot * 0.2),
      },
      lunch: {
        title: 'Bhaat, Moong Dal & Chhanar Dalna',
        nameBn: 'ভাত, মুগ ডাল ও ছানার ডালনা',
        suggestion: 'Steamed rice with thick yellow moong dal, homemade chhana curry, and cucumber salad.',
        approxCalories: Math.round(cal * 0.36),
        approxProteinG: Math.round(prot * 0.36),
      },
      dinner: {
        title: 'Ruti, Soyabean Curry & Shukto',
        nameBn: 'রুটি, সয়াবিনের তরকারি ও শুক্তো',
        suggestion: 'Whole-wheat ruti with high-protein soyabean chunks curry and light mixed vegetables.',
        approxCalories: Math.round(cal * 0.28),
        approxProteinG: Math.round(prot * 0.32),
      },
      snacks: {
        title: 'Muri, Roasted Peanuts & Cha',
        nameBn: 'মুড়ি, ভাজা বাদাম ও চা',
        suggestion: 'Puffed rice with roasted peanuts, chopped onion, and sugar-free tea.',
        approxCalories: Math.round(cal * 0.12),
        approxProteinG: Math.round(prot * 0.12),
      },
    };
  }

  if (profile.dietType === 'eggetarian') {
    return {
      breakfast: {
        title: 'Ruti & 2 Boiled Eggs',
        nameBn: 'রুটি ও ২টো ডিম সেদ্ধ',
        suggestion: '2 whole-wheat ruti with 2 boiled eggs and a cup of warm milk or black tea.',
        approxCalories: Math.round(cal * 0.24),
        approxProteinG: Math.round(prot * 0.25),
      },
      lunch: {
        title: 'Bhaat, Masoor Dal & Dimer Jhol',
        nameBn: 'ভাত, মসুর ডাল ও ডিমের ঝোল',
        suggestion: 'Steamed rice, thick masoor dal, light egg curry, and steamed greens.',
        approxCalories: Math.round(cal * 0.36),
        approxProteinG: Math.round(prot * 0.34),
      },
      dinner: {
        title: 'Ruti, Paneer Bhurji & Dal',
        nameBn: 'রুটি, পনির ভুর্জি ও ডাল',
        suggestion: 'Whole-wheat ruti with low-oil paneer bhurji and light vegetable sabzi.',
        approxCalories: Math.round(cal * 0.28),
        approxProteinG: Math.round(prot * 0.29),
      },
      snacks: {
        title: 'Tok Doi & Chana',
        nameBn: 'টক দই ও ছোলা সেদ্ধ',
        suggestion: 'A bowl of plain curd with boiled chickpeas and roasted cumin.',
        approxCalories: Math.round(cal * 0.12),
        approxProteinG: Math.round(prot * 0.12),
      },
    };
  }

  return {
    breakfast: {
      title: 'Chire Doi & 2 Boiled Eggs',
      nameBn: 'চিঁড়ে দই ও ২টো ডিম সেদ্ধ',
      suggestion: 'Light flattened rice with curd alongside 2 boiled eggs for steady morning protein.',
      approxCalories: Math.round(cal * 0.24),
      approxProteinG: Math.round(prot * 0.24),
    },
    lunch: {
      title: 'Bhaat, Masoor Dal & Rui Macher Jhol',
      nameBn: 'ভাত, মসুর ডাল ও রুই মাছের ঝোল',
      suggestion: 'Controlled rice portion with thick masoor dal, light rohu fish curry, and salad.',
      approxCalories: Math.round(cal * 0.36),
      approxProteinG: Math.round(prot * 0.36),
    },
    dinner: {
      title: 'Ruti & Chicken Kosha (Low Oil)',
      nameBn: 'রুটি ও হালকা চিকেন কষা',
      suggestion: 'Whole-wheat ruti with lean home-cooked chicken and cucumber-tomato salad.',
      approxCalories: Math.round(cal * 0.28),
      approxProteinG: Math.round(prot * 0.3),
    },
    snacks: {
      title: 'Muri, Roasted Peanuts & Boiled Egg',
      nameBn: 'মুড়ি, বাদাম ও ডিম সেদ্ধ',
      suggestion: 'Crisp muri with a small portion of peanuts or 1 egg white in the evening.',
      approxCalories: Math.round(cal * 0.12),
      approxProteinG: Math.round(prot * 0.1),
    },
  };
}

export function buildLocalBetaPlan(
  profile: UserProfileAnswers,
  targets: CalculatedTargets
): Omit<FitnessPlan, 'ownerId' | 'generatedAt' | 'updatedAt'> {
  const hasDumbbells =
    profile.equipment.includes('dumbbells') ||
    profile.equipment.includes('full_gym') ||
    profile.workoutPlace === 'gym';
  const hasPullupBar =
    profile.equipment.includes('pull_up_bar') ||
    profile.equipment.includes('full_gym') ||
    profile.workoutPlace === 'gym';

  const setsBase = profile.experience === 'beginner' ? 3 : 4;
  const restBase = profile.goal === 'lose_weight' ? 40 : 60;

  const templates: WorkoutDayPlan[] = [
    {
      dayNumber: 1,
      title: 'Upper Body Push & Pull',
      focus: 'Chest, shoulders, arms & back',
      warmup: ['Arm circles for 30 sec', 'Jumping jacks for 45 sec', 'Shoulder rolls x 12'],
      exercises: [
        makePlanExercise('push-up', setsBase, '10-15', restBase),
        makePlanExercise(hasDumbbells ? 'bent-over-row' : 'superman', setsBase, '12', restBase),
        makePlanExercise(hasDumbbells ? 'shoulder-press' : 'bench-dips', setsBase, '10-12', restBase),
        makePlanExercise(hasDumbbells ? 'dumbbell-curl' : 'triceps-extension', setsBase, '12', 45),
        makePlanExercise('plank', 3, '35 sec', 40),
      ],
      cooldown: ['Chest doorway stretch 30 sec', 'Deep nasal breathing 60 sec'],
    },
    {
      dayNumber: 2,
      title: 'Lower Body Strength',
      focus: 'Quads, glutes & hamstrings',
      warmup: ['Standing knee raises x 20', 'Bodyweight half squats x 12', 'Hip circles 30 sec'],
      exercises: [
        makePlanExercise(hasDumbbells ? 'goblet-squat' : 'bodyweight-squat', setsBase, '12-15', restBase),
        makePlanExercise('lunge', setsBase, '10 each leg', restBase),
        makePlanExercise(hasDumbbells ? 'dumbbell-deadlift' : 'glute-bridge', setsBase, '12-15', restBase),
        makePlanExercise('step-up', 3, '12 each leg', 45),
        makePlanExercise('leg-raise', 3, '12', 40),
      ],
      cooldown: ['Quad stretch 30 sec each side', 'Hamstring reach stretch 30 sec'],
    },
    {
      dayNumber: 3,
      title: 'Core & Conditioning',
      focus: 'Cardio endurance & deep core',
      warmup: ['Run in place 45 sec', 'Jumping jacks 30 sec'],
      exercises: [
        makePlanExercise('jumping-jack', 3, '40 sec', 30),
        makePlanExercise('mountain-climber', 3, '30 sec', 35),
        makePlanExercise('bicycle-crunch', 3, '16', 35),
        makePlanExercise('dead-bug', 3, '12', 35),
        makePlanExercise('bird-dog', 3, '10 each side', 30),
      ],
      cooldown: ['Child pose stretch 45 sec', 'Slow walking cool-down 2 min'],
    },
    {
      dayNumber: 4,
      title: 'Full Body Power',
      focus: 'Compound strength & stamina',
      warmup: ['High knees 30 sec', 'Push-up to plank hold 30 sec'],
      exercises: [
        makePlanExercise('burpee', 3, '8-10', 50),
        makePlanExercise(hasPullupBar ? 'pull-up' : 'push-up', setsBase, '8-12', restBase),
        makePlanExercise('jump-squat', 3, '10-12', 45),
        makePlanExercise(hasDumbbells ? 'dumbbell-front-raise' : 'bench-dips', 3, '12', 45),
        makePlanExercise('flutter-kicks', 3, '30 sec', 35),
      ],
      cooldown: ['Shoulder cross-body stretch 30 sec', 'Deep breathing 60 sec'],
    },
    {
      dayNumber: 5,
      title: 'Upper Tone & Posture',
      focus: 'Back, shoulders & core stability',
      warmup: ['Run in place 45 sec', 'Standing knee raise x 16'],
      exercises: [
        makePlanExercise(hasDumbbells ? 'bent-over-row' : 'superman', setsBase, '12', restBase),
        makePlanExercise('push-up', setsBase, '10-14', restBase),
        makePlanExercise(hasDumbbells ? 'triceps-extension' : 'bench-dips', 3, '12', 45),
        makePlanExercise('crunch', 3, '15', 35),
        makePlanExercise('plank', 3, '40 sec', 40),
      ],
      cooldown: ['Upper back stretch 30 sec', 'Seated torso twist 30 sec'],
    },
    {
      dayNumber: 6,
      title: 'Active Cardio & Lower Burn',
      focus: 'Fat burn, legs & core',
      warmup: ['Jumping jacks 45 sec', 'Bodyweight squats x 10'],
      exercises: [
        makePlanExercise('high-knees', 3, '35 sec', 35),
        makePlanExercise('bodyweight-squat', setsBase, '15', 45),
        makePlanExercise('glute-bridge', 3, '15', 40),
        makePlanExercise('sit-up', 3, '12', 40),
        makePlanExercise('v-up', 3, '10', 45),
      ],
      cooldown: ['Calf stretch 30 sec each leg', 'Slow deep breathing 60 sec'],
    },
  ];

  const daysRequested = Math.max(1, Math.min(6, Number(profile.workoutDaysPerWeek) || 4));
  const weeklyWorkouts = templates.slice(0, daysRequested);

  return {
    targets,
    weeklyWorkouts,
    dailyMeals: buildMealSuggestions(profile, targets),
    tips: [
      `Aim for ${targets.calories} kcal and ${targets.proteinG}g protein daily to support your goal steadily.`,
      `Drink at least ${targets.waterLitres}L of water across the day, starting with one glass after waking up.`,
      'Focus on clean, controlled form during every exercise instead of rushing reps.',
      'Pair rice or ruti portions with a clear protein source like dal, eggs, fish, chicken, or chhana.',
      'Protect 7 to 8 hours of sleep so your muscles recover and energy stays high.',
    ],
  };
}
