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
