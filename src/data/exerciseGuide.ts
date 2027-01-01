import { ExerciseCategory, getExerciseById } from './exerciseCatalog';

export interface MistakeFix {
  mistake: string;
  fix: string;
}

export interface ExerciseGuideEntry {
  id: string;
  how: string;
  mistakes: MistakeFix[];
  breathingTips?: string[];
}

const SLOWER_4S_EXERCISES = new Set<string>([
  'lunge',
  'dumbbell-deadlift',
  'dumbbell-curl',
  'shoulder-press',
  'bent-over-row',
  'triceps-extension',
  'bench-dips',
  'pull-up',
  'goblet-squat',
  'step-up',
  'glute-bridge',
  'dead-bug',
  'bird-dog',
  'superman',
  'leg-raise',
  'v-up',
  'sit-up',
  'crunch',
]);

const CUSTOM_SECONDS_PER_REP: Record<string, number> = {
  'jumping-jack': 1.5,
  'high-knees': 1,
  'run-in-place': 1,
  'mountain-climber': 1.5,
  'bicycle-crunch': 2,
  'flutter-kicks': 1.5,
  'standing-knee-raise': 2,
  burpee: 5,
};

export function getSecondsPerRep(exerciseId: string): number {
  if (CUSTOM_SECONDS_PER_REP[exerciseId] !== undefined) {
    return CUSTOM_SECONDS_PER_REP[exerciseId];
  }
  if (SLOWER_4S_EXERCISES.has(exerciseId)) {
    return 4;
  }
  return 3;
}

export function getExerciseMet(category: ExerciseCategory): number {
  switch (category) {
    case 'Cardio':
      return 8;
    case 'Core':
      return 3.5;
    case 'Upper':
    case 'Legs':
    case 'Full':
    default:
      return 4.5;
  }
}

export function parseTimedSetSeconds(repsText: string): number | null {
  const secMatch = repsText.match(/(\d+)\s*(?:s|sec|secs|second|seconds)\b/i);
  if (secMatch) {
    const val = parseInt(secMatch[1], 10);
    return val > 0 ? val : null;
  }
  const minMatch = repsText.match(/(\d+)\s*(?:m|min|mins|minute|minutes)\b/i);
  if (minMatch) {
    const val = parseInt(minMatch[1], 10) * 60;
    return val > 0 ? val : null;
  }
  return null;
}

export function parseRepCount(repsText: string): number {
  const rangeMatch = repsText.match(/(\d+)\s*[-–]\s*(\d+)/);
  let baseReps = 10;
  if (rangeMatch) {
    const low = parseInt(rangeMatch[1], 10);
    const high = parseInt(rangeMatch[2], 10);
    baseReps = Math.round((low + high) / 2);
  } else {
    const singleMatch = repsText.match(/(\d+)/);
    if (singleMatch) {
      baseReps = Math.max(1, parseInt(singleMatch[1], 10));
    }
  }
  if (/\b(?:each|per\s*(?:leg|side|arm))\b/i.test(repsText)) {
    baseReps *= 2;
  }
  return baseReps;
}

export function estimateSetDurationSeconds(
  exerciseId: string,
  repsText: string
): { seconds: number; isTimed: boolean } {
  const timed = parseTimedSetSeconds(repsText);
  if (timed !== null) {
    return { seconds: Math.max(5, timed), isTimed: true };
  }
  const repCount = parseRepCount(repsText);
  const secPerRep = getSecondsPerRep(exerciseId);
  return {
    seconds: Math.max(10, Math.round(repCount * secPerRep + 5)),
    isTimed: false,
  };
}

export const EXERCISE_GUIDES: Record<string, ExerciseGuideEntry> = {
  'push-up': {
    id: 'push-up',
    how: 'Hands under your shoulders, body in one long line. Lower your chest slowly, then press up.',
    mistakes: [
      { mistake: 'hips sagging', fix: 'tighten your tummy and squeeze your glutes' },
      {
        mistake: 'elbows flaring wide',
        fix: 'keep them about forty-five degrees from your body',
      },
    ],
  },
  'bodyweight-squat': {
    id: 'bodyweight-squat',
    how: 'Feet shoulder-width apart. Sit your hips back and down, chest up, and push through your heels.',
    mistakes: [
      { mistake: 'knees caving in', fix: 'gently push your knees out over your toes' },
      { mistake: 'heels lifting', fix: 'shift your weight back into your heels' },
    ],
  },
  lunge: {
    id: 'lunge',
    how: 'Step forward and lower until both knees bend about ninety degrees. Then push back up.',
    mistakes: [
      { mistake: 'front knee past the toes', fix: 'take a slightly longer step' },
      { mistake: 'leaning forward', fix: 'keep your chest tall' },
    ],
  },
  'dumbbell-deadlift': {
    id: 'dumbbell-deadlift',
    how: 'Soft knees, push your hips back, back flat. Slide the weights down your legs and stand tall.',
    mistakes: [
      { mistake: 'rounded back', fix: 'look slightly ahead and keep your chest proud' },
      { mistake: 'weights drifting forward', fix: 'keep them close to your legs' },
    ],
  },
  'jumping-jack': {
    id: 'jumping-jack',
    how: 'Jump your feet apart as your arms rise overhead, then come back together.',
    mistakes: [
      { mistake: 'stiff landing', fix: 'land softly on the balls of your feet' },
      { mistake: 'rushing', fix: 'find a steady rhythm' },
    ],
  },
  'run-in-place': {
    id: 'run-in-place',
    how: 'Quick, light steps with relaxed arms.',
    mistakes: [
      { mistake: 'heavy landing', fix: 'step more lightly' },
      { mistake: 'hunching', fix: 'stand tall' },
    ],
  },
  'high-knees': {
    id: 'high-knees',
    how: 'Lift your knees to hip height and stay tall.',
    mistakes: [
      { mistake: 'leaning back', fix: 'lean very slightly forward' },
      { mistake: 'knees too low', fix: 'lift them higher, slower is fine' },
    ],
  },
  'dumbbell-curl': {
    id: 'dumbbell-curl',
    how: 'Elbows by your sides, curl up, then lower slowly.',
    mistakes: [
      { mistake: 'swinging', fix: 'slow down or use a lighter weight' },
      { mistake: 'elbows drifting forward', fix: 'keep them close to your ribs' },
    ],
  },
  'shoulder-press': {
    id: 'shoulder-press',
    how: 'Weights at your shoulders, press overhead, then lower with control.',
    mistakes: [
      { mistake: 'arching your back', fix: 'tighten your tummy' },
      { mistake: 'weight too heavy', fix: 'choose a lighter weight' },
    ],
  },
  'dumbbell-front-raise': {
    id: 'dumbbell-front-raise',
    how: 'Lift the weights forward to shoulder height, then lower slowly.',
    mistakes: [
      { mistake: 'swinging', fix: 'slow down' },
      { mistake: 'shrugging', fix: 'relax your shoulders down' },
    ],
  },
  'triceps-extension': {
    id: 'triceps-extension',
    how: 'Weight behind your head, elbows near your ears, then straighten your arms.',
    mistakes: [
      { mistake: 'elbows flaring', fix: 'draw them in toward your head' },
      { mistake: 'arching your back', fix: 'brace your core' },
    ],
  },
  'bent-over-row': {
    id: 'bent-over-row',
    how: 'Hinge forward with a flat back and pull your elbows toward your hips.',
    mistakes: [
      { mistake: 'rounded back', fix: 'lift your chest' },
      { mistake: 'pulling only with your arms', fix: 'squeeze your shoulder blades together' },
    ],
  },
  'bench-dips': {
    id: 'bench-dips',
    how: 'Hands on the bench, lower until your elbows reach about ninety degrees, then press up.',
    mistakes: [
      { mistake: 'shoulders rolling forward', fix: 'keep your chest open' },
      { mistake: 'hips far from the bench', fix: 'stay close to it' },
    ],
  },
  'pull-up': {
    id: 'pull-up',
    how: 'Hang with straight arms and pull your chest toward the bar.',
    mistakes: [
      { mistake: 'swinging', fix: 'keep your legs still and tighten your core' },
      { mistake: 'half reps', fix: 'lower all the way down' },
    ],
  },
  plank: {
    id: 'plank',
    how: 'Forearms down, body in a straight line, tummy tight.',
    mistakes: [
      { mistake: 'hips sagging', fix: 'squeeze your glutes' },
      { mistake: 'hips too high', fix: 'lower until your body is straight' },
    ],
  },
  crunch: {
    id: 'crunch',
    how: 'Knees bent, curl your shoulders up using your abs.',
    mistakes: [
      { mistake: 'pulling your neck', fix: 'keep your hands light and your chin off your chest' },
      { mistake: 'using momentum', fix: 'slow down' },
    ],
  },
  'sit-up': {
    id: 'sit-up',
    how: 'Curl up smoothly to sitting, then lower slowly.',
    mistakes: [
      { mistake: 'yanking your neck', fix: 'cross your arms over your chest' },
      { mistake: 'bouncing off the floor', fix: 'control the way down' },
    ],
  },
  'bicycle-crunch': {
    id: 'bicycle-crunch',
    how: 'Bring each elbow toward the opposite knee, slowly.',
    mistakes: [
      { mistake: 'pulling your neck', fix: 'keep your hands light and rotate from your ribs' },
      { mistake: 'going too fast', fix: 'slow down' },
    ],
  },
  'leg-raise': {
    id: 'leg-raise',
    how: 'Press your lower back down, lift your legs, then lower slowly.',
    mistakes: [
      { mistake: 'back arching', fix: 'bend your knees a little' },
      { mistake: 'dropping your legs', fix: 'lower them slowly' },
    ],
  },
  'v-up': {
    id: 'v-up',
    how: 'Lift your legs and chest together into a V, then lower with control.',
    mistakes: [
      { mistake: 'swinging', fix: 'move slowly' },
      { mistake: 'neck jerking', fix: 'keep your gaze on your knees' },
    ],
  },
  'flutter-kicks': {
    id: 'flutter-kicks',
    how: 'Small alternating kicks with your lower back pressed down.',
    mistakes: [
      { mistake: 'back arching', fix: 'lower your legs a little less' },
      { mistake: 'holding your breath', fix: 'breathe steadily' },
    ],
  },
  'dead-bug': {
    id: 'dead-bug',
    how: 'Lower the opposite arm and leg slowly with your back flat.',
    mistakes: [
      { mistake: 'back arching', fix: 'move a smaller distance' },
      { mistake: 'going too fast', fix: 'slow down' },
    ],
  },
  'bird-dog': {
    id: 'bird-dog',
    how: 'On hands and knees, reach the opposite arm and leg and keep your hips level.',
    mistakes: [
      { mistake: 'hips twisting', fix: 'reach a little less far' },
      { mistake: 'arching your back', fix: 'tighten your tummy' },
    ],
  },
  superman: {
    id: 'superman',
    how: 'Lie face down, lift your arms and legs a little, hold, then lower.',
    mistakes: [
      { mistake: 'lifting too high', fix: 'lift just a few centimetres' },
      { mistake: 'neck strain', fix: 'look at the floor' },
    ],
  },
  'glute-bridge': {
    id: 'glute-bridge',
    how: 'Press your heels down and lift your hips until your shoulders, hips and knees line up.',
    mistakes: [
      { mistake: 'over-arching', fix: 'tighten your tummy' },
      { mistake: 'not squeezing', fix: 'squeeze your glutes at the top' },
    ],
  },
  'goblet-squat': {
    id: 'goblet-squat',
    how: 'Hold the weight at your chest and sit down between your hips, elbows inside your knees.',
    mistakes: [
      { mistake: 'leaning forward', fix: 'lift your chest' },
      { mistake: 'heels lifting', fix: 'sit back into your heels' },
    ],
  },
  'jump-squat': {
    id: 'jump-squat',
    how: 'Squat down, jump up, and land softly back into the squat.',
    mistakes: [
      { mistake: 'stiff landing', fix: 'bend your knees as you land' },
      { mistake: 'knees caving in', fix: 'push them gently out' },
    ],
  },
  'step-up': {
    id: 'step-up',
    how: 'Place your whole foot on the step, push through the heel, stand tall, then step down slowly.',
    mistakes: [
      { mistake: 'pushing off the back foot', fix: 'drive through your front heel' },
      { mistake: 'leaning forward', fix: 'stay tall' },
    ],
  },
  'standing-knee-raise': {
    id: 'standing-knee-raise',
    how: 'Stand tall, lift one knee to hip height, then switch.',
    mistakes: [
      { mistake: 'leaning back', fix: 'tighten your tummy' },
      { mistake: 'swinging', fix: 'lift slowly' },
    ],
  },
  'mountain-climber': {
    id: 'mountain-climber',
    how: 'From a plank, bring your knees toward your chest one at a time.',
    mistakes: [
      { mistake: 'hips bouncing up', fix: 'keep them level with your shoulders' },
      { mistake: 'going too fast', fix: 'slow down' },
    ],
  },
  burpee: {
    id: 'burpee',
    how: 'Squat down, hands on the floor, jump back to a plank, jump forward, then jump up.',
    mistakes: [
      { mistake: 'sagging back', fix: 'tighten your tummy in the plank' },
      { mistake: 'landing hard', fix: 'land softly' },
    ],
  },
  'arm-circles': {
    id: 'arm-circles',
    how: 'Stand tall with your arms straight out to the sides. Draw smooth, controlled circles forward, then reverse direction.',
    mistakes: [
      { mistake: 'shrugging shoulders', fix: 'keep your shoulders relaxed and down away from your ears' },
      { mistake: 'swinging too fast', fix: 'slow down and keep circles smooth and even' },
    ],
    breathingTips: [
      'Take slow, steady breaths in through your nose and out through your mouth.',
      'Do not hold your breath—let your ribcage stay relaxed as your arms move.',
    ],
  },
  'pike-push-up': {
    id: 'pike-push-up',
    how: 'Start in a high inverted-V position with hips lifted and hands slightly wider than shoulders. Bend your elbows to dip the crown of your head toward the floor between your hands, then press back up.',
    mistakes: [
      { mistake: 'flaring elbows wide', fix: 'keep elbows angled back slightly to protect your shoulders' },
      { mistake: 'dropping hips flat', fix: 'keep hips high so the load stays on your shoulders' },
    ],
    breathingTips: [
      'Inhale as you lower your head toward the floor, then exhale firmly as you press back up.',
      'Keep your jaw loose and never hold your breath at the bottom of the rep.',
    ],
  },
  'plank-shoulder-taps': {
    id: 'plank-shoulder-taps',
    how: 'Hold a straight high-plank position with hands under shoulders and feet slightly wider than hip-width. Lift one hand to tap the opposite shoulder while keeping your hips completely still, then switch.',
    mistakes: [
      { mistake: 'hips swaying side to side', fix: 'widen your feet and brace your abs and glutes tightly' },
      { mistake: 'rushing the taps', fix: 'pause briefly on each hand lift for clean core control' },
    ],
    breathingTips: [
      'Exhale softly as each hand lifts to tap the opposite shoulder, and inhale as it returns.',
      'Avoid holding your breath—steady breathing keeps your core braced without tension.',
    ],
  },
  inchworm: {
    id: 'inchworm',
    how: 'Stand tall, hinge forward to touch the floor with your hands, and walk them out into a strong high plank. Pause briefly, then walk your hands back toward your feet and stand tall.',
    mistakes: [
      { mistake: 'hips sagging in the plank', fix: 'brace your core tightly as your hands walk out' },
      { mistake: 'rushing the walk back', fix: 'take small, steady hand steps to feel the hamstring stretch' },
    ],
    breathingTips: [
      'Inhale while standing and hinging down, then exhale steadily as you walk out to the plank.',
      'Do not hold your breath during the plank pause—keep an easy rhythm.',
    ],
  },
  'chest-doorway-stretch': {
    id: 'chest-doorway-stretch',
    how: 'Stand in a doorway with elbows bent at 90 degrees against the frame. Gently step one foot forward and lean your chest through until you feel a comfortable stretch across your chest and front shoulders.',
    mistakes: [
      { mistake: 'arching your lower back', fix: 'keep your ribs tucked and core lightly braced' },
      { mistake: 'forcing the stretch too deep', fix: 'ease in gently—stop at mild tension, never pain' },
    ],
    breathingTips: [
      'Inhale slowly to expand your chest, then exhale and let your shoulders relax downward.',
      'Hold steady breaths without shrugging your neck or clenching your jaw.',
    ],
  },
  'childs-pose': {
    id: 'childs-pose',
    how: 'Kneel with big toes touching and knees comfortably wide. Sit your hips back toward your heels and walk your hands straight forward along the floor, letting your forehead rest softly down.',
    mistakes: [
      { mistake: 'holding tension in your shoulders', fix: 'let your elbows and chest soften toward the floor' },
      { mistake: 'rushing back up', fix: 'breathe slowly for several full breaths to unwind' },
    ],
    breathingTips: [
      'Take deep nasal breaths into the sides and back of your ribcage.',
      'Exhale slowly through your nose or mouth to release tension in your lower back.',
    ],
  },
  'overhead-tricep-stretch': {
    id: 'overhead-tricep-stretch',
    how: 'Raise one arm straight overhead and bend the elbow so your hand reaches behind your neck. Gently use your opposite hand to guide the raised elbow slightly inward while keeping your head tall.',
    mistakes: [
      { mistake: 'poking your chin forward', fix: 'keep your neck upright and gaze straight ahead' },
      { mistake: 'arching your ribs outward', fix: 'brace your core lightly and keep your spine tall' },
    ],
    breathingTips: [
      'Inhale tall, then exhale smoothly as you ease deeper into the stretch.',
      'Keep your shoulders dropped away from your ears throughout the hold.',
    ],
  },
  'cobra-stretch': {
    id: 'cobra-stretch',
    how: 'Lie face down with palms planted beneath your shoulders and legs relaxed behind you. Press gently into your palms to lift your chest upward while keeping your hips grounded on the floor.',
    mistakes: [
      { mistake: 'shrugging shoulders toward ears', fix: 'draw your shoulder blades down and back' },
      { mistake: 'locking elbows painfully', fix: 'keep a soft bend in the elbows if your back feels tight' },
    ],
    breathingTips: [
      'Inhale gently as your chest lifts, and exhale slowly to relax your abs and lower back.',
      'Keep steady, unhurried breaths while holding the stretch.',
    ],
  },
  'hamstring-stretch': {
    id: 'hamstring-stretch',
    how: 'Sit tall with both legs extended forward and toes gently pointed up. Hinge from your hips with a flat back and reach smoothly toward your shins or toes until you feel gentle length behind your thighs.',
    mistakes: [
      { mistake: 'rounding your upper back aggressively', fix: 'lead with your chest instead of pulling your nose to your knees' },
      { mistake: 'bouncing forward', fix: 'hold a calm, steady position and let breath deepen the stretch' },
    ],
    breathingTips: [
      'Inhale to lengthen your spine tall, then exhale gently as you fold slightly closer to your toes.',
      'Relax your face and neck so your hamstrings can let go smoothly.',
    ],
  },
  'quad-stretch': {
    id: 'quad-stretch',
    how: 'Stand tall on one leg (use a wall for light balance if needed). Bend your opposite knee, hold your ankle gently, and draw your heel toward your glutes while keeping both knees close together.',
    mistakes: [
      { mistake: 'leaning forward at the waist', fix: 'stand upright and gently tuck your hips forward' },
      { mistake: 'letting the bent knee flare out wide', fix: 'keep your thighs aligned parallel to each other' },
    ],
    breathingTips: [
      'Breathe slowly and steadily to keep your balance calm and effortless.',
      'Exhale softly as you guide your heel closer without yanking.',
    ],
  },
  'shoulder-stretch': {
    id: 'shoulder-stretch',
    how: 'Stand tall and bring one straight arm horizontally across your chest. Hook your opposite forearm lightly near the elbow and draw the arm close until you feel a comfortable stretch across your shoulder.',
    mistakes: [
      { mistake: 'shrugging the stretched shoulder up', fix: 'keep your shoulder blade pressed gently down' },
      { mistake: 'pulling directly on the elbow joint', fix: 'hook your forearm slightly above or below the elbow' },
    ],
    breathingTips: [
      'Take slow, even breaths to release upper-body tightness.',
      'Exhale gently to soften the tension across your upper back and shoulder.',
    ],
  },
  'hip-flexor-stretch': {
    id: 'hip-flexor-stretch',
    how: 'Step into a comfortable half-kneeling lunge with your back knee resting on the floor. Rest your hands lightly on your front knee and gently glide your hips forward while keeping your torso tall.',
    mistakes: [
      { mistake: 'arching your lower back', fix: 'gently tuck your tailbone under before shifting forward' },
      { mistake: 'leaning your chest over the front thigh', fix: 'stay upright to target the front of the back hip' },
    ],
    breathingTips: [
      'Inhale tall through the crown of your head, then exhale softly as your hips glide forward.',
      'Keep your jaw and shoulders relaxed as the front of your hip opens up.',
    ],
  },
  'cat-cow': {
    id: 'cat-cow',
    how: 'Start on hands and knees with wrists under shoulders and knees under hips. Slowly round your spine upward while tucking your chin (Cat), then smoothly dip your belly and lift your chest and gaze (Cow).',
    mistakes: [
      { mistake: 'moving too quickly', fix: 'move slowly one section of your spine at a time' },
      { mistake: 'cranking your neck upward', fix: 'keep your gaze slightly forward instead of straining your neck' },
    ],
    breathingTips: [
      'Inhale smoothly as you arch your chest forward into Cow, and exhale as you round up into Cat.',
      'Let your breath set a calm, unhurried rhythm.',
    ],
  },
};

export function getExerciseGuide(exerciseId: string): ExerciseGuideEntry {
  return (
    EXERCISE_GUIDES[exerciseId] ?? {
      id: exerciseId,
      how: 'Move gently with steady breathing and controlled form.',
      mistakes: [
        { mistake: 'rushing', fix: 'slow down and control each movement' },
        { mistake: 'holding your breath', fix: 'breathe out as you push' },
      ],
    }
  );
}

export function getBreathingCueForExercise(exerciseId: string): string {
  const ex = getExerciseById(exerciseId);
  if (ex?.category === 'Core') {
    return 'Nice and easy. Breathe steadily and keep your core gently braced.';
  }
  if (ex?.category === 'Cardio') {
    return 'Gently now. Keep an easy, steady breath with every step.';
  }
  return 'Breathe out as you push, and breathe in smoothly as you lower.';
}

export function getBreathingTipsForExercise(exerciseId: string): string[] {
  const guide = EXERCISE_GUIDES[exerciseId];
  if (guide?.breathingTips && guide.breathingTips.length >= 2) {
    return guide.breathingTips.slice(0, 2);
  }
  const ex = getExerciseById(exerciseId);
  if (ex?.category === 'Core') {
    return [
      'Exhale gently as you engage or lift, and inhale smoothly as you return with control.',
      'Do not hold your breath—steady breathing keeps your core braced safely.',
    ];
  }
  if (ex?.category === 'Cardio') {
    return [
      'Keep a light, rhythmic breath—inhale through your nose and exhale steadily on the beat.',
      'Avoid holding your breath so your heart rate stays controlled and smooth.',
    ];
  }
  return [
    'Inhale on the lowering phase and exhale smoothly as you push or stand back up.',
    'Do not hold your breath—keep your shoulders and jaw relaxed through every rep.',
  ];
}
