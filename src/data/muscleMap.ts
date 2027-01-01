import { getExerciseById, resolveClosestExercise, VALID_EXERCISE_IDS } from './exerciseCatalog';

export const MUSCLE_IDS = [
  'chest',
  'front-shoulders',
  'side-shoulders',
  'rear-shoulders',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'obliques',
  'traps',
  'lats',
  'lower-back',
  'glutes',
  'quads',
  'hamstrings',
  'adductors',
  'calves',
] as const;

export type MuscleId = (typeof MUSCLE_IDS)[number];

export interface ExerciseMuscleMapping {
  primary: MuscleId[];
  secondary: MuscleId[];
}

export const MUSCLE_LABELS: Record<MuscleId, string> = {
  chest: 'Chest',
  'front-shoulders': 'Front shoulders',
  'side-shoulders': 'Side shoulders',
  'rear-shoulders': 'Rear shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  abs: 'Abs',
  obliques: 'Obliques',
  traps: 'Traps',
  lats: 'Lats',
  'lower-back': 'Lower back',
  glutes: 'Glutes',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  adductors: 'Adductors',
  calves: 'Calves',
};

export const EXERCISE_MUSCLE_MAP: Record<string, ExerciseMuscleMapping> = {
  'push-up': {
    primary: ['chest', 'triceps'],
    secondary: ['front-shoulders', 'abs'],
  },
  'bodyweight-squat': {
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'abs', 'calves'],
  },
  'goblet-squat': {
    primary: ['quads', 'glutes'],
    secondary: ['abs', 'front-shoulders', 'biceps'],
  },
  'jump-squat': {
    primary: ['quads', 'glutes', 'calves'],
    secondary: ['hamstrings', 'abs'],
  },
  lunge: {
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'calves', 'adductors'],
  },
  'step-up': {
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'calves'],
  },
  'glute-bridge': {
    primary: ['glutes', 'hamstrings'],
    secondary: ['lower-back', 'abs'],
  },
  'dumbbell-deadlift': {
    primary: ['hamstrings', 'glutes', 'lower-back'],
    secondary: ['traps', 'forearms', 'abs'],
  },
  'pull-up': {
    primary: ['lats', 'biceps'],
    secondary: ['rear-shoulders', 'traps', 'forearms', 'abs'],
  },
  'bent-over-row': {
    primary: ['lats', 'rear-shoulders', 'traps'],
    secondary: ['biceps', 'forearms', 'lower-back'],
  },
  'shoulder-press': {
    primary: ['front-shoulders', 'side-shoulders', 'triceps'],
    secondary: ['traps', 'abs'],
  },
  'dumbbell-front-raise': {
    primary: ['front-shoulders'],
    secondary: ['side-shoulders', 'traps'],
  },
  'dumbbell-curl': {
    primary: ['biceps'],
    secondary: ['forearms'],
  },
  'bench-dips': {
    primary: ['triceps', 'chest'],
    secondary: ['front-shoulders'],
  },
  'triceps-extension': {
    primary: ['triceps'],
    secondary: ['forearms'],
  },
  plank: {
    primary: ['abs'],
    secondary: ['obliques', 'lower-back', 'front-shoulders', 'glutes'],
  },
  crunch: {
    primary: ['abs'],
    secondary: ['obliques'],
  },
  'bicycle-crunch': {
    primary: ['abs', 'obliques'],
    secondary: ['quads'],
  },
  'sit-up': {
    primary: ['abs'],
    secondary: ['obliques', 'quads'],
  },
  'leg-raise': {
    primary: ['abs'],
    secondary: ['quads'],
  },
  'v-up': {
    primary: ['abs'],
    secondary: ['obliques', 'quads'],
  },
  'flutter-kicks': {
    primary: ['abs'],
    secondary: ['quads'],
  },
  'dead-bug': {
    primary: ['abs'],
    secondary: ['obliques', 'lower-back'],
  },
  'bird-dog': {
    primary: ['lower-back', 'glutes'],
    secondary: ['abs', 'rear-shoulders'],
  },
  superman: {
    primary: ['lower-back', 'glutes'],
    secondary: ['hamstrings', 'rear-shoulders'],
  },
  burpee: {
    primary: ['quads', 'chest', 'abs'],
    secondary: ['front-shoulders', 'triceps', 'glutes', 'calves'],
  },
  'mountain-climber': {
    primary: ['abs', 'front-shoulders'],
    secondary: ['quads', 'triceps'],
  },
  'jumping-jack': {
    primary: ['calves', 'side-shoulders'],
    secondary: ['quads', 'glutes'],
  },
  'high-knees': {
    primary: ['quads', 'calves'],
    secondary: ['abs'],
  },
  'run-in-place': {
    primary: ['quads', 'calves'],
    secondary: ['hamstrings', 'glutes'],
  },
  'standing-knee-raise': {
    primary: ['abs', 'quads'],
    secondary: ['glutes'],
  },
};

export function getMuscleMappingForExercise(exerciseId?: string): ExerciseMuscleMapping {
  if (exerciseId && EXERCISE_MUSCLE_MAP[exerciseId]) {
    return EXERCISE_MUSCLE_MAP[exerciseId];
  }
  return { primary: [], secondary: [] };
}

/* -------------------------------------------------------------------------- */
/* 15-Group Interactive Anatomical Guide Mapping                              */
/* -------------------------------------------------------------------------- */

export const GUIDE_MUSCLE_IDS = [
  'chest',
  'shoulders',
  'traps',
  'upper-back',
  'lats',
  'lower-back',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'obliques',
  'glutes',
  'quads',
  'hamstrings',
  'calves',
] as const;

export type GuideMuscleId = (typeof GUIDE_MUSCLE_IDS)[number];

export interface GuideExerciseMuscleMapping {
  label?: string;
  primary: GuideMuscleId[];
  secondary: GuideMuscleId[];
}

export const GUIDE_MUSCLE_LABELS: Record<GuideMuscleId, string> = {
  chest: 'Chest',
  shoulders: 'Shoulders',
  traps: 'Upper Traps',
  'upper-back': 'Upper & Mid Back',
  lats: 'Lats',
  'lower-back': 'Lower Back',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  abs: 'Abs',
  obliques: 'Obliques',
  glutes: 'Glutes',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
};

const GUIDE_MUSCLE_SET = new Set<string>(GUIDE_MUSCLE_IDS);

export function normalizeToGuideMuscleId(id?: string): GuideMuscleId | null {
  if (!id) return null;
  if (GUIDE_MUSCLE_SET.has(id)) return id as GuideMuscleId;
  if (id === 'front-shoulders' || id === 'side-shoulders' || id === 'rear-shoulders') {
    return 'shoulders';
  }
  if (id === 'adductors') {
    return 'quads';
  }
  return null;
}

export const GUIDE_MUSCLE_MAP: Record<string, GuideExerciseMuscleMapping> = {
  'arm-circles': {
    label: 'Arm Circles',
    primary: ['shoulders'],
    secondary: ['biceps', 'traps', 'upper-back'],
  },
  'jumping-jack': {
    label: 'Jumping Jacks',
    primary: ['calves', 'shoulders'],
    secondary: ['quads', 'glutes', 'abs'],
  },
  inchworm: {
    label: 'Inchworms',
    primary: ['abs', 'shoulders'],
    secondary: ['hamstrings', 'chest', 'triceps', 'lower-back'],
  },
  'push-up': {
    label: 'Standard Push-ups',
    primary: ['chest'],
    secondary: ['triceps', 'shoulders', 'abs'],
  },
  'pike-push-up': {
    label: 'Pike Push-ups',
    primary: ['shoulders'],
    secondary: ['triceps', 'chest', 'traps', 'abs'],
  },
  'bench-dips': {
    label: 'Tricep Dips',
    primary: ['triceps'],
    secondary: ['chest', 'shoulders'],
  },
  'plank-shoulder-taps': {
    label: 'Plank Shoulder Taps',
    primary: ['abs', 'obliques'],
    secondary: ['shoulders', 'triceps', 'chest'],
  },
  burpees: {
    label: 'Burpees',
    primary: ['quads', 'chest'],
    secondary: ['shoulders', 'triceps', 'glutes', 'calves', 'abs'],
  },
  'mountain-climbers': {
    label: 'Mountain Climbers',
    primary: ['abs'],
    secondary: ['shoulders', 'quads', 'obliques', 'chest'],
  },
  'bicycle-crunches': {
    label: 'Bicycle Crunches',
    primary: ['abs', 'obliques'],
    secondary: ['quads'],
  },
  squat: {
    label: 'Bodyweight Squats',
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'calves', 'lower-back', 'abs'],
  },
  lunges: {
    label: 'Lunges',
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'calves', 'abs'],
  },
  'glute-bridge': {
    label: 'Glute Bridge',
    primary: ['glutes'],
    secondary: ['hamstrings', 'lower-back', 'abs'],
  },
  'calf-raises': {
    label: 'Calf Raises',
    primary: ['calves'],
    secondary: [],
  },
  plank: {
    label: 'Forearm Plank',
    primary: ['abs'],
    secondary: ['obliques', 'shoulders', 'lower-back', 'glutes'],
  },
  'high-knees': {
    label: 'High Knees',
    primary: ['quads', 'calves'],
    secondary: ['abs', 'glutes', 'hamstrings'],
  },
  'butt-kicks': {
    label: 'Butt Kicks',
    primary: ['hamstrings', 'calves'],
    secondary: ['glutes', 'quads'],
  },
  'wall-sit': {
    label: 'Wall Sit',
    primary: ['quads'],
    secondary: ['glutes', 'calves', 'abs'],
  },
  'side-plank': {
    label: 'Side Plank',
    primary: ['obliques'],
    secondary: ['abs', 'shoulders', 'glutes', 'lower-back'],
  },
  'russian-twist': {
    label: 'Russian Twist',
    primary: ['obliques', 'abs'],
    secondary: ['lower-back'],
  },
  'leg-raises': {
    label: 'Leg Raises',
    primary: ['abs'],
    secondary: ['obliques', 'quads'],
  },
  'flutter-kicks': {
    label: 'Flutter Kicks',
    primary: ['abs'],
    secondary: ['quads', 'obliques'],
  },
  superman: {
    label: 'Superman',
    primary: ['lower-back'],
    secondary: ['glutes', 'hamstrings', 'upper-back', 'shoulders'],
  },
  'reverse-crunch': {
    label: 'Reverse Crunch',
    primary: ['abs'],
    secondary: ['obliques'],
  },
  'diamond-push-up': {
    label: 'Diamond Push-ups',
    primary: ['triceps', 'chest'],
    secondary: ['shoulders', 'abs'],
  },
  'sumo-squat': {
    label: 'Sumo Squat',
    primary: ['glutes', 'quads'],
    secondary: ['hamstrings', 'calves', 'lower-back'],
  },
  'lateral-lunge': {
    label: 'Lateral Lunge',
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'calves', 'abs'],
  },
  'step-ups': {
    label: 'Step Ups',
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'calves'],
  },
  skaters: {
    label: 'Skaters',
    primary: ['glutes', 'quads'],
    secondary: ['calves', 'hamstrings', 'obliques'],
  },
  'childs-pose': {
    label: "Child's Pose",
    primary: ['lower-back', 'lats'],
    secondary: ['shoulders', 'glutes', 'upper-back'],
  },
  'cobra-stretch': {
    label: 'Cobra Stretch',
    primary: ['abs', 'lower-back'],
    secondary: ['chest', 'shoulders'],
  },
  'chest-doorway-stretch': {
    label: 'Chest Doorway Stretch',
    primary: ['chest'],
    secondary: ['shoulders', 'biceps'],
  },
  'overhead-tricep-stretch': {
    label: 'Overhead Tricep Stretch',
    primary: ['triceps'],
    secondary: ['shoulders', 'lats'],
  },
  'hamstring-stretch': {
    label: 'Hamstring Stretch',
    primary: ['hamstrings'],
    secondary: ['lower-back', 'calves', 'glutes'],
  },
  'quad-stretch': {
    label: 'Quad Stretch',
    primary: ['quads'],
    secondary: ['glutes', 'calves'],
  },
  'shoulder-stretch': {
    label: 'Cross-Body Shoulder Stretch',
    primary: ['shoulders'],
    secondary: ['upper-back', 'traps', 'triceps'],
  },
  'hip-flexor-stretch': {
    label: 'Hip Flexor Stretch',
    primary: ['quads', 'glutes'],
    secondary: ['abs', 'lower-back', 'hamstrings'],
  },
  'cat-cow': {
    label: 'Cat-Cow Stretch',
    primary: ['lower-back', 'abs'],
    secondary: ['upper-back', 'shoulders', 'glutes'],
  },
};

const GUIDE_ID_ALIASES: Record<string, string> = {
  burpee: 'burpees',
  'mountain-climber': 'mountain-climbers',
  'bicycle-crunch': 'bicycle-crunches',
  'bodyweight-squat': 'squat',
  squats: 'squat',
  lunge: 'lunges',
  'step-up': 'step-ups',
  'leg-raise': 'leg-raises',
  dip: 'bench-dips',
  dips: 'bench-dips',
  'tricep-dips': 'bench-dips',
  'forearm-plank': 'plank',
  'push-ups': 'push-up',
  pushup: 'push-up',
  'jumping-jacks': 'jumping-jack',
  'shoulder-taps': 'plank-shoulder-taps',
  inchworms: 'inchworm',
};

function dedupeGuideIds(ids: GuideMuscleId[]): GuideMuscleId[] {
  const seen = new Set<GuideMuscleId>();
  const out: GuideMuscleId[] = [];
  for (const id of ids) {
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

export function getGuideMuscleMapping(exerciseId?: string): {
  primary: GuideMuscleId[];
  secondary: GuideMuscleId[];
} {
  if (!exerciseId) {
    return { primary: [], secondary: [] };
  }

  const key = exerciseId.toLowerCase().trim();
  const guideKey = GUIDE_MUSCLE_MAP[key] ? key : GUIDE_ID_ALIASES[key];
  if (guideKey && GUIDE_MUSCLE_MAP[guideKey]) {
    const entry = GUIDE_MUSCLE_MAP[guideKey];
    return {
      primary: [...entry.primary],
      secondary: [...entry.secondary],
    };
  }

  // Fallback: normalize existing 17-ID EXERCISE_MUSCLE_MAP into the 15 guide groups
  const fallbackKey = EXERCISE_MUSCLE_MAP[key]
    ? key
    : resolveClosestExercise(key, key).id;
  const legacy = EXERCISE_MUSCLE_MAP[fallbackKey];
  if (!legacy) {
    return { primary: [], secondary: [] };
  }

  const primary = dedupeGuideIds(
    legacy.primary
      .map((m) => normalizeToGuideMuscleId(m))
      .filter((m): m is GuideMuscleId => m !== null)
  );
  const primarySet = new Set<GuideMuscleId>(primary);
  const secondary = dedupeGuideIds(
    legacy.secondary
      .map((m) => normalizeToGuideMuscleId(m))
      .filter((m): m is GuideMuscleId => m !== null && !primarySet.has(m))
  );

  return { primary, secondary };
}

export function getExercisesForMuscle(
  muscle: GuideMuscleId,
  limit = 4
): { id: string; name: string }[] {
  const primaryMatches: { id: string; name: string }[] = [];
  const secondaryMatches: { id: string; name: string }[] = [];
  const seen = new Set<string>();

  for (const catalogId of VALID_EXERCISE_IDS) {
    const mapping = getGuideMuscleMapping(catalogId);
    const catalogItem = getExerciseById(catalogId);
    if (!catalogItem || seen.has(catalogId)) continue;

    if (mapping.primary.includes(muscle)) {
      primaryMatches.push({ id: catalogId, name: catalogItem.name });
      seen.add(catalogId);
    } else if (mapping.secondary.includes(muscle)) {
      secondaryMatches.push({ id: catalogId, name: catalogItem.name });
      seen.add(catalogId);
    }
  }

  return [...primaryMatches, ...secondaryMatches].slice(0, limit);
}

