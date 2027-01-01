export const EXERCISE_VIDEO_BASE_URL =
  'https://cdn.jsdelivr.net/gh/Rajdeepdas-Lab/APEX-FIT@main/exercises/';

export const EXERCISE_VIDEO_IDS = new Set([
  'arm-circles', 'jumping-jack', 'inchworm', 'push-up', 'pike-push-up',
  'bench-dips', 'plank-shoulder-taps', 'burpees', 'mountain-climbers',
  'bicycle-crunches', 'squat', 'lunges', 'glute-bridge', 'calf-raises',
  'plank', 'high-knees', 'butt-kicks', 'wall-sit', 'side-plank',
  'russian-twist', 'leg-raises', 'flutter-kicks', 'superman', 'reverse-crunch',
  'diamond-push-up', 'sumo-squat', 'lateral-lunge', 'step-ups', 'skaters',
  'childs-pose', 'cobra-stretch', 'chest-doorway-stretch',
  'overhead-tricep-stretch', 'hamstring-stretch', 'quad-stretch',
  'shoulder-stretch', 'hip-flexor-stretch', 'cat-cow',
]);

export const EXERCISE_VIDEO_ID_ALIASES: Record<string, string> = {
  burpee: 'burpees',
  'mountain-climber': 'mountain-climbers',
  'bicycle-crunch': 'bicycle-crunches',
  'bodyweight-squat': 'squat',
  squats: 'squat',
  lunge: 'lunges',
  'step-up': 'step-ups',
  'leg-raise': 'leg-raises',
  'calf-raise': 'calf-raises',
  'butt-kick': 'butt-kicks',
  dip: 'bench-dips',
  dips: 'bench-dips',
  'tricep-dips': 'bench-dips',
  'forearm-plank': 'plank',
  'push-ups': 'push-up',
  pushup: 'push-up',
  'jumping-jacks': 'jumping-jack',
  'shoulder-taps': 'plank-shoulder-taps',
  inchworms: 'inchworm',
  'child-pose': 'childs-pose',
  "child's-pose": 'childs-pose',
  'cat-cow-stretch': 'cat-cow',
  'cross-body-shoulder-stretch': 'shoulder-stretch',
  // Closest hosted MP4 fallbacks for non-listed warm-up/cardio IDs
  'standing-knee-raise': 'high-knees',
  'run-in-place': 'high-knees',
  // Closest hosted MP4 aliases for remaining catalog exercise IDs
  'dumbbell-deadlift': 'sumo-squat',
  'dumbbell-front-raise': 'arm-circles',
  'dumbbell-curl': 'arm-circles',
  'shoulder-press': 'pike-push-up',
  'pull-up': 'superman',
  crunch: 'bicycle-crunches',
  'bent-over-row': 'superman',
  'triceps-extension': 'bench-dips',
  'goblet-squat': 'squat',
  'jump-squat': 'squat',
  'sit-up': 'reverse-crunch',
  'bird-dog': 'cat-cow',
  'dead-bug': 'flutter-kicks',
  'v-up': 'leg-raises',
};

export function normalizeExerciseVideoId(id?: string | null): string | null {
  if (!id) return null;
  const clean = id.trim().toLowerCase();
  if (!clean) return null;
  if (EXERCISE_VIDEO_IDS.has(clean)) return clean;
  return EXERCISE_VIDEO_ID_ALIASES[clean] ?? null;
}

export const EXERCISE_VIDEO_VERSION = '3';

export function getExerciseVideoUrl(id?: string | null): string | null {
  const canonical = normalizeExerciseVideoId(id);
  return canonical
    ? `${EXERCISE_VIDEO_BASE_URL}${canonical}.mp4?v=${EXERCISE_VIDEO_VERSION}`
    : null;
}
