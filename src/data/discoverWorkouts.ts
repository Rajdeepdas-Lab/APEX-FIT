import { PlanExercise, WorkoutDayPlan } from '../types';

export type DiscoverLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type BodyFocusId = 'chest' | 'arms' | 'legs' | 'abs';

export interface DiscoverWorkout {
  id: string;
  title: string;
  subtitle?: string;
  durationMinutes: number;
  level: DiscoverLevel;
  focus: BodyFocusId | 'full' | 'hiit' | 'stretch';
  coverImage: string;
  equipment?: boolean;
  tags?: string[];
  warmup: string[];
  exercises: PlanExercise[];
  cooldown: string[];
}

export interface BodyFocusCategory {
  id: BodyFocusId;
  label: string;
  bannerTitle: string;
  subtitle: string;
  bannerImage: string;
  workouts: DiscoverWorkout[];
}

export const DISCOVER_COVERS = {
  hero: '/discover/hero-chest-hiit.png',
  promo: '/discover/promo-stay-active.png',
  equipment: '/discover/equipment-banner.png',
  chest: '/discover/focus-chest.png',
  arms: '/discover/focus-arms.png',
  legs: '/discover/focus-legs.png',
  abs: '/discover/focus-abs.png',
} as const;

const DISCOVER_HISTORY_KEY = 'apex_fit_discover_history_v1';

// Helper to keep exercise definitions concise & guaranteed to use ONLY the 38 hosted MP4 IDs
const ex = (
  id: string,
  name: string,
  sets: number,
  reps: string,
  restSeconds: number,
  formTip: string
): PlanExercise => ({
  id,
  name,
  sets,
  reps,
  restSeconds,
  formTip,
});

// Shared real-video warm-ups & cool-downs mapped cleanly by matchWarmupCooldownAnimationId
const WU_UPPER = ['Arm circles (40 sec)', 'Jumping jack (30 sec)', 'Inchworm (30 sec)'];
const WU_LOWER = ['High knees (30 sec)', 'Butt kicks (30 sec)', 'Arm circles (30 sec)'];
const WU_CORE = ['Cat-cow stretch (40 sec)', 'Jumping jack (30 sec)', 'Plank shoulder taps (30 sec)'];
const WU_HIIT = ['Jumping jack (30 sec)', 'High knees (30 sec)', 'Arm circles (30 sec)'];
const WU_STRETCH = ['Arm circles (30 sec)', 'Cat-cow stretch (40 sec)'];

const CD_UPPER = ['Chest doorway stretch (30 sec)', 'Overhead tricep stretch (30 sec)', 'Shoulder stretch (30 sec)'];
const CD_LOWER = ['Quad stretch (30 sec)', 'Hamstring stretch (30 sec)', 'Hip flexor stretch (30 sec)'];
const CD_CORE = ['Cobra stretch (30 sec)', "Child's pose (40 sec)", 'Cat-cow stretch (30 sec)'];
const CD_FULL = ["Child's pose (30 sec)", 'Hamstring stretch (30 sec)', 'Shoulder stretch (30 sec)'];

// ---------------------------------------------------------------------------
// Shared reusable exercise block builders (strictly using the 38 real MP4 IDs)
// ---------------------------------------------------------------------------
function makeChestWorkout(
  id: string,
  title: string,
  durationMinutes: number,
  level: DiscoverLevel,
  opts?: { subtitle?: string; hiit?: boolean; coverImage?: string }
): DiscoverWorkout {
  const s = level === 'Advanced' ? 4 : level === 'Intermediate' ? 3 : 2;
  const r = level === 'Advanced' ? 25 : level === 'Intermediate' ? 35 : 40;
  const exercises: PlanExercise[] = opts?.hiit
    ? [
        ex('jumping-jack', 'Jumping Jacks', s, '40 sec', r, 'Light quick hops to elevate heart rate.'),
        ex('push-up', 'Push-Ups', s, level === 'Advanced' ? '18 reps' : '12 reps', r, 'Keep your body in one straight line.'),
        ex('burpees', 'Burpees', s, level === 'Beginner' ? '8 reps' : '12 reps', r, 'Soft landing and explosive reach.'),
        ex('diamond-push-up', 'Diamond Push-Ups', s, level === 'Beginner' ? '8 reps' : '12 reps', r, 'Hands close under chest, elbows tucked.'),
        ex('plank-shoulder-taps', 'Plank Shoulder Taps', s, '35 sec', r, 'Keep hips square as you tap.'),
        ex('pike-push-up', 'Pike Push-Ups', s, '10 reps', r, 'Hips high, lower crown between hands.'),
        ex('bench-dips', 'Bench Dips', s, '12 reps', r, 'Elbows point straight back.'),
      ]
    : [
        ex('push-up', 'Push-Ups', s, level === 'Advanced' ? '20 reps' : '12 reps', r, 'Lower chest gently near the floor.'),
        ex('diamond-push-up', 'Diamond Push-Ups', s, level === 'Beginner' ? '8 reps' : '14 reps', r, 'Focus on inner chest & triceps.'),
        ex('pike-push-up', 'Pike Push-Ups', s, '10 reps', r, 'Shift weight smoothly over shoulders.'),
        ex('bench-dips', 'Bench Dips', s, '12 reps', r, 'Keep shoulders down away from ears.'),
        ex('plank-shoulder-taps', 'Plank Shoulder Taps', s, '30 sec', r, 'Stabilize your core throughout.'),
      ];
  return {
    id,
    title,
    subtitle: opts?.subtitle,
    durationMinutes,
    level,
    focus: 'chest',
    coverImage: opts?.coverImage || DISCOVER_COVERS.chest,
    warmup: opts?.hiit ? WU_HIIT : WU_UPPER,
    exercises,
    cooldown: CD_UPPER,
  };
}

function makeArmsWorkout(
  id: string,
  title: string,
  durationMinutes: number,
  level: DiscoverLevel,
  opts?: { equipment?: boolean; noPushups?: boolean; triceps?: boolean; shoulders?: boolean; coverImage?: string }
): DiscoverWorkout {
  const s = level === 'Advanced' ? 4 : level === 'Intermediate' ? 3 : 2;
  const r = level === 'Advanced' ? 25 : level === 'Intermediate' ? 35 : 40;
  let exercises: PlanExercise[];

  if (opts?.noPushups) {
    exercises = [
      ex('arm-circles', 'Arm Circles', s, '45 sec', 20, 'Keep shoulders down and arms long.'),
      ex('bench-dips', 'Bench Dips', s, '14 reps', r, 'Lower with control until elbows hit 90 degrees.'),
      ex('plank', 'Forearm Plank', s, '40 sec', r, 'Squeeze glutes and brace your core.'),
      ex('side-plank', 'Side Plank', s, '30 sec each', r, 'Stack hips and press away from floor.'),
      ex('inchworm', 'Inchworm Walkout', s, '8 reps', r, 'Walk hands slowly past shoulders and back.'),
      ex('overhead-tricep-stretch', 'Overhead Tricep Stretch', 2, '30 sec', 15, 'Active triceps lengthening between rounds.'),
    ];
  } else if (opts?.triceps) {
    exercises = [
      ex('diamond-push-up', 'Diamond Push-Ups', s, '10 reps', r, 'Keep elbows tucked close to ribs.'),
      ex('bench-dips', 'Bench Dips', s, '14 reps', r, 'Drive through palms to lock out smoothly.'),
      ex('plank-shoulder-taps', 'Plank Shoulder Taps', s, '30 sec', r, 'Hold strong lockout on each supporting arm.'),
      ex('push-up', 'Push-Ups', s, '12 reps', r, 'Slow 2-second lowering phase.'),
    ];
  } else if (opts?.shoulders) {
    exercises = [
      ex('arm-circles', 'Arm Circles', s, '45 sec', 20, 'Wide controlled forward and reverse circles.'),
      ex('pike-push-up', 'Pike Push-Ups', s, level === 'Advanced' ? '14 reps' : '10 reps', r, 'Target front and side deltoids.'),
      ex('inchworm', 'Inchworm', s, '8 reps', r, 'Pause briefly at extended plank position.'),
      ex('plank-shoulder-taps', 'Plank Shoulder Taps', s, '40 sec', r, 'Brace shoulders steadily with zero hip sway.'),
      ex('side-plank', 'Side Plank', s, '30 sec each', r, 'Drive shoulder blade down and away.'),
      ex('push-up', 'Push-Ups', s, '12 reps', r, 'Full range pressing power.'),
    ];
  } else {
    exercises = [
      ex('arm-circles', 'Arm Circles', 2, '40 sec', 20, 'Prime shoulder stabilizers smoothly.'),
      ex('push-up', 'Push-Ups', s, '12 reps', r, 'Keep core tight from head to heels.'),
      ex('bench-dips', 'Bench Dips', s, '14 reps', r, 'Elbows tracking straight behind you.'),
      ex('pike-push-up', 'Pike Push-Ups', s, '10 reps', r, 'Press tall through the shoulders.'),
      ex('diamond-push-up', 'Diamond Push-Ups', s, '10 reps', r, 'Controlled tempo for triceps burn.'),
      ex('plank-shoulder-taps', 'Plank Shoulder Taps', s, '35 sec', r, 'Grip the floor firmly with fingers.'),
    ];
  }

  return {
    id,
    title,
    durationMinutes,
    level,
    focus: 'arms',
    equipment: opts?.equipment,
    coverImage: opts?.coverImage || (opts?.equipment ? DISCOVER_COVERS.equipment : DISCOVER_COVERS.arms),
    warmup: WU_UPPER,
    exercises,
    cooldown: CD_UPPER,
  };
}

function makeLegsWorkout(
  id: string,
  title: string,
  durationMinutes: number,
  level: DiscoverLevel,
  opts?: { noJumping?: boolean; glutes?: boolean; coverImage?: string }
): DiscoverWorkout {
  const s = level === 'Advanced' ? 4 : level === 'Intermediate' ? 3 : 2;
  const r = level === 'Advanced' ? 25 : level === 'Intermediate' ? 35 : 40;
  let exercises: PlanExercise[];

  if (opts?.noJumping) {
    exercises = [
      ex('squat', 'Bodyweight Squats', s, '16 reps', r, 'Sit hips back and keep chest tall.'),
      ex('sumo-squat', 'Sumo Squats', s, '14 reps', r, 'Wide stance, push knees out over toes.'),
      ex('lunges', 'Alternating Lunges', s, '12 reps', r, 'Lower back knee straight down gently.'),
      ex('lateral-lunge', 'Lateral Lunges', s, '12 reps', r, 'Shift weight smoothly over working heel.'),
      ex('glute-bridge', 'Glute Bridges', s, '16 reps', r, 'Squeeze glutes hard for 1 second at top.'),
      ex('wall-sit', 'Wall Sit', s, '40 sec', r, 'Press lower back flat against the wall.'),
      ex('calf-raises', 'Calf Raises', s, '20 reps', 20, 'Full pause at peak elevation.'),
    ];
  } else if (opts?.glutes) {
    exercises = [
      ex('glute-bridge', 'Glute Bridges', s, '18 reps', r, 'Drive through heels and tuck pelvis slightly.'),
      ex('sumo-squat', 'Sumo Squats', s, '15 reps', r, 'Squeeze glutes smoothly at the top.'),
      ex('lunges', 'Reverse Lunges', s, '12 reps', r, 'Lean slightly forward to engage glutes.'),
      ex('lateral-lunge', 'Lateral Lunges', s, '12 reps', r, 'Push hips back behind the ankle.'),
      ex('step-ups', 'Step-Ups', s, '12 reps', r, 'Press exclusively through your lead heel.'),
      ex('skaters', 'Skaters', s, '40 sec', r, 'Stick every lateral landing softly.'),
    ];
  } else {
    exercises = [
      ex('squat', 'Bodyweight Squats', s, level === 'Advanced' ? '22 reps' : '16 reps', r, 'Keep weight balanced mid-foot.'),
      ex('lunges', 'Lunges', s, '14 reps', r, 'Maintain tall upright posture.'),
      ex('step-ups', 'Step-Ups', s, '12 reps', r, 'Controlled step down each rep.'),
      ex('skaters', 'Skaters', s, '40 sec', r, 'Explode laterally across space.'),
      ex('wall-sit', 'Wall Sit', s, level === 'Advanced' ? '55 sec' : '40 sec', r, 'Thighs parallel to the ground.'),
      ex('calf-raises', 'Calf Raises', s, '20 reps', 20, 'Lower heels slowly for full stretch.'),
    ];
  }

  return {
    id,
    title,
    durationMinutes,
    level,
    focus: 'legs',
    coverImage: opts?.coverImage || DISCOVER_COVERS.legs,
    warmup: opts?.noJumping ? ['Arm circles (30 sec)', 'Hip flexor stretch (30 sec)'] : WU_LOWER,
    exercises,
    cooldown: CD_LOWER,
  };
}

function makeAbsWorkout(
  id: string,
  title: string,
  durationMinutes: number,
  level: DiscoverLevel,
  opts?: { noCrunch?: boolean; fourMoves?: boolean; equipment?: boolean; hiit?: boolean; coverImage?: string }
): DiscoverWorkout {
  const s = level === 'Advanced' ? 4 : level === 'Intermediate' ? 3 : 2;
  const r = level === 'Advanced' ? 20 : level === 'Intermediate' ? 30 : 35;
  let exercises: PlanExercise[];

  if (opts?.fourMoves) {
    exercises = [
      ex('plank', 'Forearm Plank', 3, '45 sec', 25, 'Keep ribs down and hips perfectly level.'),
      ex('bicycle-crunches', 'Bicycle Crunches', 3, '40 sec', 25, 'Slow controlled twist toward opposite knee.'),
      ex('leg-raises', 'Leg Raises', 3, '14 reps', 25, 'Glue lower back into the mat.'),
      ex('russian-twist', 'Russian Twists', 3, '40 sec', 25, 'Rotate through your torso, not just arms.'),
    ];
  } else if (opts?.noCrunch) {
    exercises = [
      ex('plank', 'Forearm Plank', s, '45 sec', r, 'Press elbows gently down into the floor.'),
      ex('side-plank', 'Side Plank', s, '30 sec each', r, 'Lift waist high without sagging.'),
      ex('plank-shoulder-taps', 'Plank Shoulder Taps', s, '40 sec', r, 'Anti-rotation core stability.'),
      ex('mountain-climbers', 'Mountain Climbers', s, '40 sec', r, 'Drive knees straight beneath your chest.'),
      ex('flutter-kicks', 'Flutter Kicks', s, '35 sec', r, 'Small crisp kicks, neck relaxed.'),
      ex('superman', 'Superman', s, '30 sec', r, 'Strengthen lower back to balance core.'),
    ];
  } else if (opts?.hiit) {
    exercises = [
      ex('high-knees', 'High Knees', s, '40 sec', r, 'Pump arms fast and land lightly.'),
      ex('mountain-climbers', 'Mountain Climbers', s, '40 sec', r, 'Keep hips low in strong plank.'),
      ex('burpees', 'Burpees', s, level === 'Beginner' ? '8 reps' : '12 reps', r, 'Steady breathing between jumps.'),
      ex('bicycle-crunches', 'Bicycle Crunches', s, '40 sec', r, 'Rotate shoulders fully across.'),
      ex('russian-twist', 'Russian Twists', s, '40 sec', r, 'Keep chest proud and spine long.'),
      ex('leg-raises', 'Leg Raises', s, '14 reps', r, 'Lower heels slowly without arching.'),
      ex('plank', 'Forearm Plank', s, '45 sec', r, 'Steady nasal breaths to finish strong.'),
    ];
  } else {
    exercises = [
      ex('bicycle-crunches', 'Bicycle Crunches', s, '40 sec', r, 'Slow crisp oblique engagement.'),
      ex('reverse-crunch', 'Reverse Crunch', s, '14 reps', r, 'Curl hips off mat cleanly.'),
      ex('leg-raises', 'Leg Raises', s, '14 reps', r, 'Press lower back down firmly.'),
      ex('flutter-kicks', 'Flutter Kicks', s, '35 sec', r, 'Keep knees nearly straight.'),
      ex('russian-twist', 'Russian Twists', s, '40 sec', r, 'Controlled left-to-right rotation.'),
      ex('plank', 'Forearm Plank', s, '45 sec', r, 'Maintain one clean diagonal line.'),
      ex('side-plank', 'Side Plank', s, '30 sec each', r, 'Focus on steady breathing.'),
    ];
  }

  return {
    id,
    title,
    durationMinutes,
    level,
    focus: opts?.hiit ? 'hiit' : 'abs',
    equipment: opts?.equipment,
    coverImage: opts?.coverImage || (opts?.equipment ? DISCOVER_COVERS.equipment : DISCOVER_COVERS.abs),
    warmup: opts?.hiit ? WU_HIIT : WU_CORE,
    exercises,
    cooldown: CD_CORE,
  };
}

function makeStretchWorkout(
  id: string,
  title: string,
  durationMinutes: number,
  exercises: PlanExercise[],
  coverImage: string = DISCOVER_COVERS.promo
): DiscoverWorkout {
  return {
    id,
    title,
    durationMinutes,
    level: 'Beginner',
    focus: 'stretch',
    coverImage,
    warmup: WU_STRETCH,
    exercises,
    cooldown: CD_FULL,
  };
}

// ===========================================================================
// 1. FEATURED HERO BANNER
// ===========================================================================
export const FEATURED_HERO_WORKOUT: DiscoverWorkout = makeChestWorkout(
  'chest-fat-burner-hiit-beg',
  'Chest Fat Burner HIIT',
  17,
  'Beginner',
  {
    hiit: true,
    subtitle: 'Target chest fat and build upper-body strength with high-intensity training.',
    coverImage: DISCOVER_COVERS.hero,
  }
);

// ===========================================================================
// 2. FOUR DEDICATED BODY FOCUS SUB-PAGES (Exact lists & counts from spec)
// ===========================================================================
const CHEST_WORKOUTS: DiscoverWorkout[] = [
  makeChestWorkout('chest-killer-workout', 'Killer Chest Workout', 29, 'Advanced'),
  FEATURED_HERO_WORKOUT,
  makeChestWorkout('chest-fat-burner-hiit-int', 'Chest Fat Burner HIIT', 18, 'Intermediate', { hiit: true }),
  makeChestWorkout('chest-fat-burner-hiit-adv', 'Chest Fat Burner HIIT', 22, 'Advanced', { hiit: true }),
  makeChestWorkout('chest-quick-bigger', 'Quick Bigger Chest Building', 11, 'Intermediate'),
  makeChestWorkout('chest-beginner', 'Beginner Chest Workout', 7, 'Beginner'),
  makeChestWorkout('chest-killer-routine', 'Killer Chest Routine', 9, 'Intermediate'),
];

const ARMS_WORKOUTS: DiscoverWorkout[] = [
  makeArmsWorkout('arms-no-pushups', 'Arm Workout (No Push-Ups!)', 19, 'Intermediate', { noPushups: true }),
  makeArmsWorkout('arms-10-min-shredded', '10 Min Shredded Arms', 11, 'Beginner'),
  makeArmsWorkout('arms-forearm-foundation', 'Forearm Foundation', 20, 'Beginner', { equipment: true }),
  makeArmsWorkout('arms-forearm-builder', 'Forearm Builder', 24, 'Intermediate', { equipment: true }),
  makeArmsWorkout('arms-forearm-mastery', 'Forearm Mastery', 26, 'Advanced', { equipment: true }),
  makeArmsWorkout('arms-wider-shoulders-beg', 'Build Wider Shoulders', 15, 'Beginner', { shoulders: true }),
  makeArmsWorkout('arms-wider-shoulders-int', 'Build Wider Shoulders', 17, 'Intermediate', { shoulders: true }),
  makeArmsWorkout('arms-wider-shoulders-adv', 'Build Wider Shoulders', 26, 'Advanced', { shoulders: true }),
  makeArmsWorkout('arms-easy-dumbbells', 'Easy Arm Workout with Dumbbells', 17, 'Beginner', { equipment: true }),
  makeArmsWorkout('arms-defined-dumbbells', 'Defined Arms with Dumbbells', 21, 'Intermediate', { equipment: true }),
  makeArmsWorkout('arms-strong-triceps', 'Build Strong Triceps', 7, 'Beginner', { triceps: true }),
  makeArmsWorkout('arms-beginner-routine', 'Beginner Arm Routine', 8, 'Beginner'),
  makeArmsWorkout('arms-building-circuit', 'Arm Building Circuit', 21, 'Intermediate'),
  makeArmsWorkout('arms-7-min-strong', '7 Min Strong Arms', 7, 'Beginner'),
  makeArmsWorkout('arms-sculpted', 'Sculpted Arms Workout', 9, 'Intermediate'),
];

const LEGS_WORKOUTS: DiscoverWorkout[] = [
  makeLegsWorkout('legs-lower-body-strength', 'Lower Body Strength', 22, 'Intermediate'),
  makeLegsWorkout('legs-no-jumping', 'Leg Workout (No Jumping!)', 13, 'Beginner', { noJumping: true }),
  makeLegsWorkout('legs-intense-power', 'Intense Leg Power Challenge', 21, 'Intermediate'),
  makeLegsWorkout('legs-butt-blaster', 'Butt Blaster Challenge', 21, 'Intermediate', { glutes: true }),
  makeLegsWorkout('legs-10-min-butt', '10 Min Butt Workout', 10, 'Beginner', { glutes: true }),
  makeLegsWorkout('legs-shred-quads', 'Shred Your Quads', 19, 'Intermediate'),
  makeLegsWorkout('legs-intense-transformation', 'Intense Leg Transformation', 31, 'Advanced'),
  makeLegsWorkout('legs-10-min', '10 Min Leg Workout', 10, 'Beginner'),
  makeLegsWorkout('legs-butt-lift-rounder', 'Butt Lift & Rounder Booty', 9, 'Beginner', { glutes: true }),
  makeLegsWorkout('legs-rounder-booty-shaping', 'Rounder Booty Shaping', 20, 'Intermediate', { glutes: true }),
  makeLegsWorkout('legs-strong-routine', 'Strong Legs Routine', 13, 'Beginner'),
  makeLegsWorkout('legs-shape-tighten-butt', 'Shape and Tighten Butt', 14, 'Beginner', { glutes: true }),
  makeLegsWorkout('legs-bubble-butt', 'Bubble Butt Workout', 12, 'Intermediate', { glutes: true }),
  makeLegsWorkout('legs-booty-shaping-lifting', 'Booty Shaping & Butt Lifting', 30, 'Advanced', { glutes: true }),
  makeLegsWorkout('legs-bigger-strong-quads', 'Bigger Strong Quads Leg Workout', 11, 'Beginner'),
];

const ABS_WORKOUTS: DiscoverWorkout[] = [
  makeAbsWorkout('abs-belly-hiit-beg', 'Belly Fat Burner HIIT Beginner', 20, 'Beginner', { hiit: true }),
  makeAbsWorkout('abs-vcut-beg', 'Ripped V-Cut Abs Sculpting', 16, 'Beginner'),
  makeAbsWorkout('abs-only-4-moves', 'Only 4 Moves for Abs', 11, 'Beginner', { fourMoves: true }),
  makeAbsWorkout('abs-belly-hiit-int', 'Belly Fat Burner HIIT Intermediate', 26, 'Intermediate', { hiit: true }),
  makeAbsWorkout('abs-belly-hiit-adv', 'Belly Fat Burner HIIT Advanced', 29, 'Advanced', { hiit: true }),
  makeAbsWorkout('abs-vcut-int', 'Ripped V-Cut Abs Sculpting', 22, 'Intermediate'),
  makeAbsWorkout('abs-vcut-adv', 'Ripped V-Cut Abs Sculpting', 27, 'Advanced'),
  makeAbsWorkout('abs-beginner-shred', 'Beginner Abs Shred', 17, 'Beginner'),
  makeAbsWorkout('abs-dumbbell-shaper', 'Dumbbell Abs Shaper', 22, 'Intermediate', { equipment: true }),
  makeAbsWorkout('abs-10-min', '10 Min Abs Workout', 9, 'Beginner'),
  makeAbsWorkout('abs-plank-challenge', 'Plank Challenge', 21, 'Intermediate', { noCrunch: true }),
  makeAbsWorkout('abs-killer-core-hiit-beg', 'Killer Core HIIT Beginner', 20, 'Beginner', { hiit: true }),
  makeAbsWorkout('abs-killer-core-hiit-int', 'Killer Core HIIT Intermediate', 33, 'Intermediate', { hiit: true }),
  makeAbsWorkout('abs-killer-core-hiit-adv', 'Killer Core HIIT Advanced', 49, 'Advanced', { hiit: true }),
];

export const BODY_FOCUS_CATEGORIES: BodyFocusCategory[] = [
  {
    id: 'chest',
    label: 'Chest',
    bannerTitle: 'CHEST',
    subtitle: 'Target chest fat and build strong, defined pecs with focused bodyweight training.',
    bannerImage: DISCOVER_COVERS.chest,
    workouts: CHEST_WORKOUTS,
  },
  {
    id: 'arms',
    label: 'Arm & Shoulder',
    bannerTitle: 'ARM & SHOULDER',
    subtitle: 'Get stronger arms and wider shoulders with targeted workouts. Suitable for all fitness levels.',
    bannerImage: DISCOVER_COVERS.arms,
    workouts: ARMS_WORKOUTS,
  },
  {
    id: 'legs',
    label: 'Butt & Leg',
    bannerTitle: 'BUTT & LEG',
    subtitle: 'The best workouts for a stronger lower body. Gain muscle mass and increase strength.',
    bannerImage: DISCOVER_COVERS.legs,
    workouts: LEGS_WORKOUTS,
  },
  {
    id: 'abs',
    label: 'Six pack',
    bannerTitle: 'SIX PACK',
    subtitle: 'Combine abs workouts with HIIT to burn excess fat and build strong, defined abs.',
    bannerImage: DISCOVER_COVERS.abs,
    workouts: ABS_WORKOUTS,
  },
];

// ===========================================================================
// 3. EXTRA DISCOVER SECTION WORKOUTS
// ===========================================================================
const LOSE_FAT_NO_JUMPING: DiscoverWorkout = {
  id: 'hiit-lose-fat-no-jumping',
  title: 'Lose Fat (No Jumping!)',
  durationMinutes: 20,
  level: 'Intermediate',
  focus: 'hiit',
  coverImage: DISCOVER_COVERS.legs,
  warmup: ['Arm circles (30 sec)', 'Hip flexor stretch (30 sec)'],
  exercises: [
    ex('squat', 'Bodyweight Squats', 3, '16 reps', 30, 'Control both lowering and standing.'),
    ex('push-up', 'Push-Ups', 3, '12 reps', 30, 'Steady breathing on every rep.'),
    ex('mountain-climbers', 'Mountain Climbers', 3, '40 sec', 30, 'Quiet controlled knee drives.'),
    ex('lateral-lunge', 'Lateral Lunges', 3, '12 reps', 30, 'Smooth side-to-side hip hinge.'),
    ex('plank-shoulder-taps', 'Plank Shoulder Taps', 3, '40 sec', 30, 'Zero hip rock.'),
    ex('glute-bridge', 'Glute Bridges', 3, '16 reps', 30, 'Pause at top and squeeze.'),
  ],
  cooldown: CD_FULL,
};

const HIIT_INTERMEDIATE: DiscoverWorkout = {
  id: 'hiit-intermediate-19',
  title: 'HIIT Intermediate',
  durationMinutes: 19,
  level: 'Intermediate',
  focus: 'hiit',
  coverImage: DISCOVER_COVERS.hero,
  warmup: WU_HIIT,
  exercises: [
    ex('burpees', 'Burpees', 3, '12 reps', 30, 'Smooth pace, soft landings.'),
    ex('high-knees', 'High Knees', 3, '40 sec', 25, 'Drive knees cleanly to hip height.'),
    ex('skaters', 'Skaters', 3, '40 sec', 25, 'Athletic lateral bounds.'),
    ex('mountain-climbers', 'Mountain Climbers', 3, '40 sec', 25, 'Brisk knees under chest.'),
    ex('push-up', 'Push-Ups', 3, '12 reps', 30, 'Full chest range.'),
    ex('jumping-jack', 'Jumping Jacks', 3, '45 sec', 25, 'Keep shoulders loose.'),
  ],
  cooldown: CD_FULL,
};

const FAT_BURNING_HIIT_14: DiscoverWorkout = {
  id: 'hiit-fat-burning-14',
  title: 'Fat Burning HIIT',
  durationMinutes: 14,
  level: 'Intermediate',
  focus: 'hiit',
  coverImage: DISCOVER_COVERS.abs,
  warmup: WU_HIIT,
  exercises: [
    ex('jumping-jack', 'Jumping Jacks', 3, '40 sec', 20, 'Stay light on the balls of feet.'),
    ex('squat', 'Squats', 3, '15 reps', 20, 'Crisp steady tempo.'),
    ex('butt-kicks', 'Butt Kicks', 3, '40 sec', 20, 'Quick heels to glutes.'),
    ex('burpees', 'Burpees', 3, '10 reps', 25, 'Breathe steadily at the top.'),
    ex('mountain-climbers', 'Mountain Climbers', 3, '35 sec', 20, 'Hands directly below shoulders.'),
  ],
  cooldown: CD_FULL,
};

const FAST_6_MIN_TABATA: DiscoverWorkout = {
  id: 'fast-6-min-tabata',
  title: '6 Min Tabata',
  durationMinutes: 6,
  level: 'Intermediate',
  focus: 'hiit',
  coverImage: DISCOVER_COVERS.hero,
  warmup: ['Jumping jack (30 sec)'],
  exercises: [
    ex('high-knees', 'High Knees', 2, '20 sec', 10, 'Maximum crisp effort.'),
    ex('burpees', 'Burpees', 2, '20 sec', 10, 'Explosive rhythm.'),
    ex('mountain-climbers', 'Mountain Climbers', 2, '20 sec', 10, 'Fast steady knees.'),
    ex('squat', 'Speed Squats', 2, '20 sec', 10, 'Full depth quickly.'),
  ],
  cooldown: ["Child's pose (30 sec)", 'Hamstring stretch (30 sec)'],
};

const FAST_3_EX_BELLY: DiscoverWorkout = {
  id: 'fast-3-exercises-belly',
  title: '3 Exercises Lose Belly Fat',
  durationMinutes: 9,
  level: 'Beginner',
  focus: 'abs',
  coverImage: DISCOVER_COVERS.abs,
  warmup: WU_CORE,
  exercises: [
    ex('mountain-climbers', 'Mountain Climbers', 3, '35 sec', 25, 'Keep hips low and steady.'),
    ex('bicycle-crunches', 'Bicycle Crunches', 3, '40 sec', 25, 'Smooth alternating oblique twists.'),
    ex('plank', 'Forearm Plank', 3, '40 sec', 25, 'Brace abs tight.'),
  ],
  cooldown: CD_CORE,
};

const FAST_BEFORE_WARMUP: DiscoverWorkout = makeStretchWorkout(
  'fast-before-workout-warmup',
  'Before Workout Warm-Up',
  5,
  [
    ex('arm-circles', 'Arm Circles', 1, '40 sec', 10, 'Open shoulders smoothly.'),
    ex('jumping-jack', 'Jumping Jacks', 1, '45 sec', 10, 'Raise core body temperature.'),
    ex('inchworm', 'Inchworm', 1, '40 sec', 10, 'Stretch hamstrings and activate core.'),
    ex('high-knees', 'High Knees', 1, '40 sec', 10, 'Wake up hip flexors.'),
    ex('squat', 'Bodyweight Squats', 1, '12 reps', 10, 'Lubricate knees and hips.'),
  ],
  DISCOVER_COVERS.promo
);

const FAST_12_MIN_CLASSIC: DiscoverWorkout = {
  id: 'fast-12-min-classic',
  title: '12 Min Classic',
  durationMinutes: 12,
  level: 'Beginner',
  focus: 'full',
  coverImage: DISCOVER_COVERS.promo,
  warmup: WU_HIIT,
  exercises: [
    ex('jumping-jack', 'Jumping Jacks', 2, '40 sec', 20, 'Classic rhythmic opener.'),
    ex('squat', 'Bodyweight Squats', 2, '15 reps', 25, 'Even weight across both feet.'),
    ex('push-up', 'Push-Ups', 2, '10 reps', 25, 'Keep core engaged.'),
    ex('lunges', 'Lunges', 2, '12 reps', 25, 'Step cleanly back.'),
    ex('plank', 'Forearm Plank', 2, '40 sec', 25, 'Breathe calmly.'),
    ex('glute-bridge', 'Glute Bridges', 2, '15 reps', 25, 'Hold at top.'),
  ],
  cooldown: CD_FULL,
};

const FAST_7_MIN_HIIT: DiscoverWorkout = {
  id: 'fast-7-min-hiit',
  title: '7 Min HIIT Fat Burning',
  durationMinutes: 8,
  level: 'Beginner',
  focus: 'hiit',
  coverImage: DISCOVER_COVERS.hero,
  warmup: ['Jumping jack (30 sec)', 'Arm circles (30 sec)'],
  exercises: [
    ex('high-knees', 'High Knees', 2, '35 sec', 20, 'Pump arms briskly.'),
    ex('squat', 'Squats', 2, '14 reps', 20, 'Drop smoothly below parallel.'),
    ex('push-up', 'Push-Ups', 2, '10 reps', 20, 'Clean chest press.'),
    ex('mountain-climbers', 'Mountain Climbers', 2, '35 sec', 20, 'Drive knees quickly.'),
    ex('butt-kicks', 'Butt Kicks', 2, '35 sec', 20, 'Light nimble hops.'),
  ],
  cooldown: CD_FULL,
};

const BEGINNER_PUSHUP_10: DiscoverWorkout = makeChestWorkout(
  'beg-pushup-10',
  'Beginner Push-Up',
  10,
  'Beginner',
  { coverImage: DISCOVER_COVERS.chest }
);

const BEGINNER_CORE_12: DiscoverWorkout = makeAbsWorkout(
  'beg-core-12',
  'Beginner Core Workout',
  12,
  'Beginner',
  { coverImage: DISCOVER_COVERS.abs }
);

const ABS_NO_CRUNCH_12: DiscoverWorkout = makeAbsWorkout(
  'beg-abs-no-crunch-12',
  'Abs Workout (No Crunch!)',
  12,
  'Beginner',
  { noCrunch: true, coverImage: DISCOVER_COVERS.abs }
);

const CHALLENGE_BRUTAL_LADDER: DiscoverWorkout = {
  id: 'challenge-brutal-ladder-hiit',
  title: 'Brutal Ladder HIIT',
  durationMinutes: 18,
  level: 'Advanced',
  focus: 'hiit',
  coverImage: DISCOVER_COVERS.hero,
  warmup: WU_HIIT,
  exercises: [
    ex('burpees', 'Burpees', 4, '12 reps', 25, 'Maintain steady ladder cadence.'),
    ex('push-up', 'Push-Ups', 4, '16 reps', 25, 'Crisp full lockout every rep.'),
    ex('mountain-climbers', 'Mountain Climbers', 4, '45 sec', 20, 'Fast driving knees.'),
    ex('skaters', 'Skaters', 4, '45 sec', 20, 'Dynamic side-to-side power.'),
    ex('russian-twist', 'Russian Twists', 4, '40 sec', 20, 'Control your torso rotation.'),
  ],
  cooldown: CD_FULL,
};

const CHALLENGE_BODY_CALORIE: DiscoverWorkout = {
  id: 'challenge-body-calorie-burner',
  title: 'Body Calorie Burner',
  durationMinutes: 15,
  level: 'Intermediate',
  focus: 'hiit',
  coverImage: DISCOVER_COVERS.legs,
  warmup: WU_HIIT,
  exercises: [
    ex('jumping-jack', 'Jumping Jacks', 3, '45 sec', 20, 'Steady cardio pace.'),
    ex('burpees', 'Burpees', 3, '10 reps', 25, 'Land softly with bent knees.'),
    ex('high-knees', 'High Knees', 3, '40 sec', 20, 'Keep chest tall.'),
    ex('squat', 'Bodyweight Squats', 3, '16 reps', 20, 'Full hip drive.'),
    ex('mountain-climbers', 'Mountain Climbers', 3, '40 sec', 20, 'Strong plank alignment.'),
  ],
  cooldown: CD_FULL,
};

const CHALLENGE_BURN_100: DiscoverWorkout = {
  id: 'challenge-burn-100-calories',
  title: 'Burn 100 Calories',
  durationMinutes: 10,
  level: 'Beginner',
  focus: 'hiit',
  coverImage: DISCOVER_COVERS.promo,
  warmup: ['Jumping jack (30 sec)', 'Arm circles (30 sec)'],
  exercises: [
    ex('high-knees', 'High Knees', 2, '40 sec', 20, 'Light steady bounce.'),
    ex('squat', 'Squats', 2, '15 reps', 20, 'Sit back smoothly.'),
    ex('butt-kicks', 'Butt Kicks', 2, '40 sec', 20, 'Relax shoulders.'),
    ex('skaters', 'Skaters', 2, '40 sec', 20, 'Soft controlled landings.'),
    ex('jumping-jack', 'Jumping Jacks', 2, '45 sec', 20, 'Finish strong!'),
  ],
  cooldown: CD_FULL,
};

// Stretch collection (6)
const STRETCH_WORKOUTS: DiscoverWorkout[] = [
  makeStretchWorkout('stretch-full-body', 'Full Body Stretching', 10, [
    ex('chest-doorway-stretch', 'Chest Doorway Stretch', 1, '40 sec', 10, 'Open chest softly.'),
    ex('shoulder-stretch', 'Cross-Body Shoulder Stretch', 1, '40 sec', 10, 'Keep shoulder dropped.'),
    ex('hamstring-stretch', 'Hamstring Stretch', 1, '45 sec', 10, 'Long neutral spine.'),
    ex('quad-stretch', 'Standing Quad Stretch', 1, '40 sec', 10, 'Keep knees side by side.'),
    ex('hip-flexor-stretch', 'Hip Flexor Stretch', 1, '40 sec', 10, 'Ease hips gently forward.'),
    ex('childs-pose', "Child's Pose", 1, '50 sec', 10, 'Deep slow belly breaths.'),
  ], DISCOVER_COVERS.promo),
  makeStretchWorkout('stretch-morning-warmup', 'Morning Warm-Up', 6, [
    ex('cat-cow', 'Cat-Cow Stretch', 1, '45 sec', 10, 'Move smoothly with breath.'),
    ex('arm-circles', 'Arm Circles', 1, '40 sec', 10, 'Big easy circles.'),
    ex('inchworm', 'Inchworm', 1, '40 sec', 10, 'Wake up posterior chain.'),
    ex('hip-flexor-stretch', 'Hip Flexor Stretch', 1, '35 sec', 10, 'Gentle morning opener.'),
    ex('cobra-stretch', 'Cobra Stretch', 1, '35 sec', 10, 'Lift chest gently.'),
  ], DISCOVER_COVERS.chest),
  makeStretchWorkout('stretch-neck-shoulder', 'Neck & Shoulder Tension Relief', 8, [
    ex('arm-circles', 'Arm Circles', 1, '40 sec', 10, 'Release upper trap stiffness.'),
    ex('shoulder-stretch', 'Cross-Body Shoulder Stretch', 2, '35 sec', 10, 'Hold softly without bouncing.'),
    ex('overhead-tricep-stretch', 'Overhead Tricep Stretch', 2, '30 sec', 10, 'Keep ribs tucked.'),
    ex('chest-doorway-stretch', 'Chest Doorway Stretch', 2, '35 sec', 10, 'Undo desk posture.'),
    ex('childs-pose', "Child's Pose", 1, '45 sec', 10, 'Let upper back melt down.'),
  ], DISCOVER_COVERS.arms),
  makeStretchWorkout('stretch-shoulder-relief', 'Shoulder Tension Relief', 7, [
    ex('shoulder-stretch', 'Cross-Body Shoulder Stretch', 2, '35 sec', 10, 'Slow steady exhale.'),
    ex('chest-doorway-stretch', 'Chest Doorway Stretch', 2, '35 sec', 10, 'Relax neck and jaw.'),
    ex('overhead-tricep-stretch', 'Overhead Tricep Stretch', 1, '35 sec', 10, 'Gentle elbow draw.'),
    ex('cat-cow', 'Cat-Cow Stretch', 1, '45 sec', 10, 'Mobilize upper spine.'),
  ], DISCOVER_COVERS.arms),
  makeStretchWorkout('stretch-sleepy-time', 'Sleepy Time Stretching', 10, [
    ex('cat-cow', 'Cat-Cow Stretch', 1, '50 sec', 10, 'Unwind spine slowly.'),
    ex('childs-pose', "Child's Pose", 2, '45 sec', 10, 'Calm nervous system.'),
    ex('cobra-stretch', 'Cobra Stretch', 1, '40 sec', 10, 'Easy soft inhale.'),
    ex('hamstring-stretch', 'Hamstring Stretch', 1, '45 sec', 10, 'Release leg tightness.'),
    ex('hip-flexor-stretch', 'Hip Flexor Stretch', 1, '45 sec', 10, 'Let hips sink heavy.'),
  ], DISCOVER_COVERS.promo),
  makeStretchWorkout('stretch-knee-mobility', 'Knee-Friendly Mobility', 8, [
    ex('hip-flexor-stretch', 'Hip Flexor Stretch', 2, '35 sec', 10, 'Take pressure off front of knee.'),
    ex('hamstring-stretch', 'Hamstring Stretch', 2, '35 sec', 10, 'Keep a slight soft bend.'),
    ex('quad-stretch', 'Standing Quad Stretch', 2, '35 sec', 10, 'Gentle steady hold.'),
    ex('glute-bridge', 'Glute Bridges', 1, '12 reps', 15, 'Activate knee-stabilizing glutes.'),
    ex('calf-raises', 'Slow Calf Raises', 1, '15 reps', 15, 'Support ankle mobility.'),
  ], DISCOVER_COVERS.legs),
];

// ===========================================================================
// 4. DISCOVER FEED SECTIONS (Exact order & counts from spec)
// ===========================================================================
export const DISCOVER_PICKS_FOR_YOU: DiscoverWorkout[] = [
  ABS_WORKOUTS[0],          // Belly Fat Burner HIIT Beginner (20 min)
  LOSE_FAT_NO_JUMPING,      // Lose Fat (No Jumping!) (20 min)
  FEATURED_HERO_WORKOUT,    // Chest Fat Burner HIIT (17 min)
  ABS_WORKOUTS[11],         // Killer Core HIIT Beginner (20 min)
  ABS_WORKOUTS[1],          // Ripped V-Cut Abs Sculpting (16 min)
  ARMS_WORKOUTS[6],         // Build Wider Shoulders (17 min · Intermediate)
  HIIT_INTERMEDIATE,        // HIIT Intermediate (19 min)
  FAT_BURNING_HIIT_14,      // Fat Burning HIIT (14 min)
];

export const STAY_ACTIVE_COLLECTION: DiscoverWorkout[] = [
  FAST_12_MIN_CLASSIC,
  STRETCH_WORKOUTS[0],      // Full Body Stretching
  LOSE_FAT_NO_JUMPING,
  STRETCH_WORKOUTS[1],      // Morning Warm-Up
  BEGINNER_CORE_12,
];

export const DISCOVER_FOR_BEGINNERS: DiscoverWorkout[] = [
  ABS_WORKOUTS[2],          // Only 4 Moves for Abs (11 min)
  LEGS_WORKOUTS[1],         // Leg Workout (No Jumping!) (13 min)
  ARMS_WORKOUTS[0],         // Arm Workout (No Push-Ups!) (19 min · Intermediate)
  ABS_NO_CRUNCH_12,         // Abs Workout (No Crunch!) (12 min)
  ARMS_WORKOUTS[5],         // Build Wider Shoulders (15 min · Beginner)
  BEGINNER_PUSHUP_10,       // Beginner Push-Up (10 min)
  BEGINNER_CORE_12,         // Beginner Core Workout (12 min)
];

export const DISCOVER_FAST_WORKOUTS: DiscoverWorkout[] = [
  FAST_6_MIN_TABATA,        // 6 Min Tabata (6 min)
  FAST_3_EX_BELLY,          // 3 Exercises Lose Belly Fat (9 min)
  FAST_BEFORE_WARMUP,       // Before Workout Warm-Up (5 min)
  FAST_12_MIN_CLASSIC,      // 12 Min Classic (12 min)
  FAST_7_MIN_HIIT,          // 7 Min HIIT Fat Burning (8 min)
  ABS_WORKOUTS[9],          // 10 Min Abs Workout (9 min)
];

export const DISCOVER_CHALLENGES: DiscoverWorkout[] = [
  ABS_WORKOUTS[10],         // Plank Challenge (21 min)
  CHEST_WORKOUTS[0],        // Killer Chest Workout (29 min)
  ABS_WORKOUTS[13],         // Killer Core HIIT Advanced (49 min)
  CHALLENGE_BRUTAL_LADDER,  // Brutal Ladder HIIT (18 min)
  ARMS_WORKOUTS[7],         // Build Wider Shoulders (26 min · Advanced)
  ABS_WORKOUTS[4],          // Belly Fat Burner HIIT Advanced (29 min)
  CHALLENGE_BODY_CALORIE,   // Body Calorie Burner (15 min)
  CHALLENGE_BURN_100,       // Burn 100 Calories (10 min)
];

export const DISCOVER_EQUIPMENT_WORKOUTS: DiscoverWorkout[] = [
  ARMS_WORKOUTS[8],         // Easy Arm Workout with Dumbbells
  ARMS_WORKOUTS[9],         // Defined Arms with Dumbbells
  ARMS_WORKOUTS[2],         // Forearm Foundation
  ARMS_WORKOUTS[3],         // Forearm Builder
  ARMS_WORKOUTS[4],         // Forearm Mastery
  ABS_WORKOUTS[8],          // Dumbbell Abs Shaper
];

export const DISCOVER_STRETCH_WORKOUTS: DiscoverWorkout[] = STRETCH_WORKOUTS;

// Deduplicated master index of every Discover + Body Focus workout for live Search & History
const dedupedMap = new Map<string, DiscoverWorkout>();
[
  FEATURED_HERO_WORKOUT,
  ...DISCOVER_PICKS_FOR_YOU,
  ...STAY_ACTIVE_COLLECTION,
  ...DISCOVER_FOR_BEGINNERS,
  ...DISCOVER_FAST_WORKOUTS,
  ...DISCOVER_CHALLENGES,
  ...DISCOVER_EQUIPMENT_WORKOUTS,
  ...DISCOVER_STRETCH_WORKOUTS,
  ...CHEST_WORKOUTS,
  ...ARMS_WORKOUTS,
  ...LEGS_WORKOUTS,
  ...ABS_WORKOUTS,
].forEach((w) => {
  if (!dedupedMap.has(w.id)) {
    dedupedMap.set(w.id, w);
  }
});

export const ALL_DISCOVER_WORKOUTS: DiscoverWorkout[] = Array.from(dedupedMap.values());

export function getDiscoverWorkoutById(id: string): DiscoverWorkout | undefined {
  return dedupedMap.get(id);
}

export function discoverWorkoutToDayPlan(workout: DiscoverWorkout): WorkoutDayPlan {
  return {
    dayNumber: 0,
    title: workout.title,
    focus: workout.focus === 'arms'
      ? 'Arm & Shoulder'
      : workout.focus === 'legs'
        ? 'Butt & Leg'
        : workout.focus === 'abs'
          ? 'Six Pack Core'
          : workout.focus === 'chest'
            ? 'Chest'
            : workout.focus === 'stretch'
              ? 'Mobility & Stretch'
              : workout.focus === 'hiit'
                ? 'HIIT Cardio'
                : 'Full Body',
    warmup: workout.warmup,
    exercises: workout.exercises.map((item) => ({ ...item })),
    cooldown: workout.cooldown,
  };
}

// ---------------------------------------------------------------------------
// localStorage History (recently opened Discover workouts)
// ---------------------------------------------------------------------------
export function getDiscoverHistoryIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DISCOVER_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && dedupedMap.has(id));
  } catch {
    return [];
  }
}

export function recordDiscoverHistory(workoutId: string): string[] {
  if (typeof window === 'undefined' || !dedupedMap.has(workoutId)) return getDiscoverHistoryIds();
  const prev = getDiscoverHistoryIds().filter((id) => id !== workoutId);
  const next = [workoutId, ...prev].slice(0, 20);
  try {
    window.localStorage.setItem(DISCOVER_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function clearDiscoverHistory(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DISCOVER_HISTORY_KEY);
  } catch {
    // ignore storage errors
  }
}
