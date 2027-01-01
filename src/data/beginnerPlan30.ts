import { BeginnerPlanDay } from '../types/muscleDrive';
import { WorkoutDayPlan } from '../types';

function getWeekConfig(week: number): {
  sets: number;
  repRange: string;
  holdSec: string;
  restSeconds: number;
  estimatedMinutes: number;
} {
  if (week <= 1) {
    return { sets: 2, repRange: '8-10', holdSec: '20 sec', restSeconds: 60, estimatedMinutes: 18 };
  }
  if (week === 2) {
    return { sets: 3, repRange: '10-12', holdSec: '30 sec', restSeconds: 45, estimatedMinutes: 24 };
  }
  if (week === 3) {
    return { sets: 3, repRange: '12-15', holdSec: '35 sec', restSeconds: 45, estimatedMinutes: 27 };
  }
  return { sets: 4, repRange: '12-15', holdSec: '45 sec', restSeconds: 30, estimatedMinutes: 32 };
}

function buildDay(dayNumber: number): BeginnerPlanDay {
  const week = Math.min(4, Math.ceil(dayNumber / 7));
  const cfg = getWeekConfig(week);

  if (dayNumber === 30) {
    return {
      dayNumber: 30,
      week: 4,
      dayType: 'A',
      title: 'Graduation Test',
      focus: 'Full Body Milestone',
      estimatedMinutes: 28,
      isGraduationTest: true,
      warmup: ['Arm circles', 'Jumping jack', 'Inchworm'],
      exercises: [
        {
          id: 'push-up',
          name: 'Push-up',
          sets: 3,
          reps: '15',
          restSeconds: 45,
          formTip: 'Keep your body in one straight line and lower with control.',
        },
        {
          id: 'squat',
          name: 'Bodyweight Squat',
          sets: 3,
          reps: '20',
          restSeconds: 45,
          formTip: 'Sit hips back, chest tall, knees tracking over toes.',
        },
        {
          id: 'plank',
          name: 'Forearm Plank',
          sets: 3,
          reps: '45 sec',
          restSeconds: 45,
          formTip: 'Brace your core and keep hips level from head to heels.',
        },
        {
          id: 'mountain-climbers',
          name: 'Mountain Climbers',
          sets: 3,
          reps: '40 sec',
          restSeconds: 45,
          formTip: 'Keep shoulders over wrists and drive knees smoothly.',
        },
        {
          id: 'glute-bridge',
          name: 'Glute Bridge',
          sets: 3,
          reps: '15',
          restSeconds: 30,
          formTip: 'Drive through heels and squeeze glutes at the top.',
        },
        {
          id: 'burpees',
          name: 'Burpees',
          sets: 2,
          reps: '10',
          restSeconds: 60,
          formTip: 'Pace steadily and land softly on every jump.',
        },
      ],
      cooldown: ['Child\'s pose', 'Cobra stretch', 'Hamstring stretch'],
    };
  }

  const cycleIdx = (dayNumber - 1) % 4;
  const dayType: 'A' | 'B' | 'C' | 'D' = cycleIdx === 0 ? 'A' : cycleIdx === 1 ? 'B' : cycleIdx === 2 ? 'C' : 'D';

  if (dayType === 'A') {
    return {
      dayNumber,
      week,
      dayType,
      title: `Push & Core Foundation`,
      focus: 'Chest, Shoulders & Core',
      estimatedMinutes: cfg.estimatedMinutes,
      warmup: ['Arm circles', 'Jumping jack', 'Inchworm'],
      exercises: [
        {
          id: 'push-up',
          name: 'Push-up',
          sets: cfg.sets,
          reps: cfg.repRange,
          restSeconds: cfg.restSeconds,
          formTip: 'Straight body line, lower chest gently toward floor.',
        },
        {
          id: 'pike-push-up',
          name: 'Pike Push-up',
          sets: cfg.sets,
          reps: week <= 1 ? '6-8' : '8-10',
          restSeconds: cfg.restSeconds,
          formTip: 'Hips raised high in an inverted V, lower head diagonally.',
        },
        {
          id: 'bench-dips',
          name: 'Bench Dips',
          sets: cfg.sets,
          reps: cfg.repRange,
          restSeconds: cfg.restSeconds,
          formTip: 'Keep elbows pointing straight back and shoulders down.',
        },
        {
          id: 'plank-shoulder-taps',
          name: 'Plank Shoulder Taps',
          sets: cfg.sets,
          reps: cfg.holdSec,
          restSeconds: cfg.restSeconds,
          formTip: 'Keep hips steady with minimal sway as hands alternate.',
        },
        {
          id: 'plank',
          name: 'Forearm Plank',
          sets: cfg.sets,
          reps: cfg.holdSec,
          restSeconds: cfg.restSeconds,
          formTip: 'Breathe evenly and brace your abs.',
        },
      ],
      cooldown: ['Chest doorway stretch', 'Overhead tricep stretch', 'Shoulder stretch'],
    };
  }

  if (dayType === 'B') {
    return {
      dayNumber,
      week,
      dayType,
      title: 'Legs & Glutes Power',
      focus: 'Quads, Glutes & Calves',
      estimatedMinutes: cfg.estimatedMinutes,
      warmup: ['High knees', 'Butt kicks', 'Arm circles'],
      exercises: [
        {
          id: 'squat',
          name: 'Bodyweight Squat',
          sets: cfg.sets,
          reps: cfg.repRange,
          restSeconds: cfg.restSeconds,
          formTip: 'Chest lifted, sit back into heels.',
        },
        {
          id: 'lunges',
          name: 'Lunges',
          sets: cfg.sets,
          reps: week <= 1 ? '8 each' : '10 each',
          restSeconds: cfg.restSeconds,
          formTip: 'Front knee stacked over ankle, step tall.',
        },
        {
          id: 'glute-bridge',
          name: 'Glute Bridge',
          sets: cfg.sets,
          reps: cfg.repRange,
          restSeconds: cfg.restSeconds,
          formTip: 'Pause 1 second at the top squeezing glutes.',
        },
        {
          id: 'sumo-squat',
          name: 'Sumo Squat',
          sets: cfg.sets,
          reps: cfg.repRange,
          restSeconds: cfg.restSeconds,
          formTip: 'Wide stance with toes slightly turned outward.',
        },
        {
          id: 'calf-raises',
          name: 'Calf Raises',
          sets: cfg.sets,
          reps: week <= 1 ? '12' : '15',
          restSeconds: Math.max(30, cfg.restSeconds - 15),
          formTip: 'Rise tall onto balls of feet and lower slowly.',
        },
      ],
      cooldown: ['Quad stretch', 'Hamstring stretch', 'Hip flexor stretch'],
    };
  }

  if (dayType === 'C') {
    return {
      dayNumber,
      week,
      dayType,
      title: 'Cardio & Core Burn',
      focus: 'Stamina & Abs',
      estimatedMinutes: cfg.estimatedMinutes,
      warmup: ['Jumping jack', 'High knees', 'Arm circles'],
      exercises: [
        {
          id: 'mountain-climbers',
          name: 'Mountain Climbers',
          sets: cfg.sets,
          reps: cfg.holdSec,
          restSeconds: cfg.restSeconds,
          formTip: 'Keep hips low and drive knees steadily.',
        },
        {
          id: 'bicycle-crunches',
          name: 'Bicycle Crunches',
          sets: cfg.sets,
          reps: week <= 1 ? '10 each' : '12 each',
          restSeconds: cfg.restSeconds,
          formTip: 'Rotate torso slowly without pulling your neck.',
        },
        {
          id: 'russian-twist',
          name: 'Russian Twist',
          sets: cfg.sets,
          reps: cfg.holdSec,
          restSeconds: cfg.restSeconds,
          formTip: 'Lean slightly back with chest open as you rotate.',
        },
        {
          id: 'flutter-kicks',
          name: 'Flutter Kicks',
          sets: cfg.sets,
          reps: cfg.holdSec,
          restSeconds: cfg.restSeconds,
          formTip: 'Keep lower back pressed gently into the mat.',
        },
        {
          id: 'skaters',
          name: 'Skaters',
          sets: cfg.sets,
          reps: cfg.holdSec,
          restSeconds: cfg.restSeconds,
          formTip: 'Hop laterally with soft knees and steady balance.',
        },
      ],
      cooldown: ['Cobra stretch', 'Child\'s pose', 'Cat-cow'],
    };
  }

  // Day D: Recovery & Mobility Flow
  return {
    dayNumber,
    week,
    dayType: 'D',
    title: 'Active Recovery & Mobility',
    focus: 'Mobility & Gentle Core',
    estimatedMinutes: 14,
    warmup: ['Arm circles', 'Inchworm'],
    exercises: [
      {
        id: 'cat-cow',
        name: 'Cat-Cow',
        sets: 2,
        reps: '40 sec',
        restSeconds: 20,
        formTip: 'Inhale arch gently, exhale round spine smoothly.',
      },
      {
        id: 'superman',
        name: 'Superman',
        sets: 2,
        reps: '10',
        restSeconds: 30,
        formTip: 'Lift arms and legs softly, gaze toward floor.',
      },
      {
        id: 'hip-flexor-stretch',
        name: 'Hip Flexor Stretch',
        sets: 2,
        reps: '30 sec',
        restSeconds: 15,
        formTip: 'Gently press hips forward with an upright torso.',
      },
      {
        id: 'childs-pose',
        name: 'Child\'s Pose',
        sets: 2,
        reps: '45 sec',
        restSeconds: 15,
        formTip: 'Sink hips to heels and breathe deeply into your ribs.',
      },
    ],
    cooldown: ['Cobra stretch', 'Hamstring stretch', 'Shoulder stretch'],
  };
}

export const BEGINNER_PLAN_30: BeginnerPlanDay[] = Array.from({ length: 30 }, (_, idx) =>
  buildDay(idx + 1)
);

export function getNextBeginnerDay(completedDays?: number[]): BeginnerPlanDay {
  const completedSet = new Set(completedDays || []);
  for (const d of BEGINNER_PLAN_30) {
    if (!completedSet.has(d.dayNumber)) return d;
  }
  return BEGINNER_PLAN_30[BEGINNER_PLAN_30.length - 1];
}

export function beginnerDayToWorkoutDayPlan(day: BeginnerPlanDay): WorkoutDayPlan {
  return {
    dayNumber: day.dayNumber,
    title: day.title,
    focus: day.focus,
    warmup: day.warmup,
    exercises: day.exercises,
    cooldown: day.cooldown,
  };
}

export const COMEBACK_WORKOUT_DAY: WorkoutDayPlan = {
  dayNumber: 99,
  title: 'Comeback Restart · 10-Min Flow',
  focus: 'Gentle Full-Body Restart',
  warmup: ['Arm circles'],
  exercises: [
    {
      id: 'jumping-jack',
      name: 'Jumping Jack',
      sets: 2,
      reps: '30 sec',
      restSeconds: 30,
      formTip: 'Easy light pace to wake up circulation.',
    },
    {
      id: 'squat',
      name: 'Bodyweight Squat',
      sets: 2,
      reps: '10',
      restSeconds: 30,
      formTip: 'Smooth tempo, stop comfortably above parallel if stiff.',
    },
    {
      id: 'push-up',
      name: 'Push-up',
      sets: 2,
      reps: '8',
      restSeconds: 30,
      formTip: 'Knees down is completely fine for a clean restart.',
    },
    {
      id: 'plank',
      name: 'Forearm Plank',
      sets: 2,
      reps: '25 sec',
      restSeconds: 30,
      formTip: 'Steady breathing, rebuild your core rhythm.',
    },
  ],
  cooldown: ['Child\'s pose', 'Cat-cow'],
};
