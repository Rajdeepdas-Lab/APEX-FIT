export type ExerciseCategory = 'Upper' | 'Legs' | 'Core' | 'Cardio' | 'Full';

export interface ExerciseCatalogItem {
  id: string;
  name: string;
  category: ExerciseCategory;
  muscles: string;
  tip: string;
}

export const EXERCISE_CATEGORY_FILTERS = ['All', 'Upper', 'Legs', 'Core', 'Cardio', 'Full'] as const;
export type ExerciseCategoryFilter = (typeof EXERCISE_CATEGORY_FILTERS)[number];

export const EXERCISE_CATALOG: ExerciseCatalogItem[] = [
  {
    id: 'dumbbell-deadlift',
    name: 'Dumbbell deadlift',
    category: 'Legs',
    muscles: 'Hamstrings, glutes, back',
    tip: 'Push hips back, keep the back flat.',
  },
  {
    id: 'burpee',
    name: 'Burpee',
    category: 'Full',
    muscles: 'Full body',
    tip: 'Move fast, land softly on the jump.',
  },
  {
    id: 'mountain-climber',
    name: 'Mountain climber',
    category: 'Cardio',
    muscles: 'Core, shoulders, legs',
    tip: 'Hips low, drive the knees quickly.',
  },
  {
    id: 'push-up',
    name: 'Push-up',
    category: 'Upper',
    muscles: 'Chest, triceps, core',
    tip: 'Keep your body in one straight line.',
  },
  {
    id: 'high-knees',
    name: 'High knees',
    category: 'Cardio',
    muscles: 'Legs, heart',
    tip: 'Lift the knees to hip height.',
  },
  {
    id: 'jumping-jack',
    name: 'Jumping jack',
    category: 'Cardio',
    muscles: 'Full body',
    tip: 'Land softly and keep a steady rhythm.',
  },
  {
    id: 'run-in-place',
    name: 'Run in place',
    category: 'Cardio',
    muscles: 'Legs, heart',
    tip: 'Quick light steps, swing your arms.',
  },
  {
    id: 'dumbbell-front-raise',
    name: 'Dumbbell front raise',
    category: 'Upper',
    muscles: 'Front shoulders',
    tip: 'Lift to shoulder height, no swinging.',
  },
  {
    id: 'dumbbell-curl',
    name: 'Dumbbell curl',
    category: 'Upper',
    muscles: 'Biceps',
    tip: 'Elbows stay still beside your ribs.',
  },
  {
    id: 'shoulder-press',
    name: 'Shoulder press',
    category: 'Upper',
    muscles: 'Shoulders, triceps',
    tip: 'Press up without arching your back.',
  },
  {
    id: 'bench-dips',
    name: 'Bench dips',
    category: 'Upper',
    muscles: 'Triceps, chest',
    tip: 'Elbows point back, shoulders stay down.',
  },
  {
    id: 'pull-up',
    name: 'Pull-up',
    category: 'Upper',
    muscles: 'Back, biceps',
    tip: 'Pull your chest toward the bar.',
  },
  {
    id: 'bodyweight-squat',
    name: 'Bodyweight squat',
    category: 'Legs',
    muscles: 'Quads, glutes',
    tip: 'Sit back, chest up, knees over toes.',
  },
  {
    id: 'lunge',
    name: 'Lunge',
    category: 'Legs',
    muscles: 'Quads, glutes, balance',
    tip: 'Drop straight down, front knee over ankle.',
  },
  {
    id: 'step-up',
    name: 'Step-up',
    category: 'Legs',
    muscles: 'Quads, glutes',
    tip: 'Drive through the heel of the top foot.',
  },
  {
    id: 'glute-bridge',
    name: 'Glute bridge',
    category: 'Legs',
    muscles: 'Glutes, hamstrings',
    tip: 'Squeeze at the top, ribs down.',
  },
  {
    id: 'plank',
    name: 'Plank',
    category: 'Core',
    muscles: 'Core, shoulders',
    tip: 'Hips level, breathe steadily.',
  },
  {
    id: 'crunch',
    name: 'Crunch',
    category: 'Core',
    muscles: 'Abs',
    tip: 'Lift the shoulders, do not pull your neck.',
  },
  {
    id: 'bicycle-crunch',
    name: 'Bicycle crunch',
    category: 'Core',
    muscles: 'Abs, obliques',
    tip: 'Slow turns, elbow toward the opposite knee.',
  },
  {
    id: 'bent-over-row',
    name: 'Bent-over row',
    category: 'Upper',
    muscles: 'Back, biceps',
    tip: 'Hinge forward, pull elbows to your hips.',
  },
  {
    id: 'triceps-extension',
    name: 'Triceps extension',
    category: 'Upper',
    muscles: 'Triceps',
    tip: 'Keep your elbows close to your ears.',
  },
  {
    id: 'goblet-squat',
    name: 'Goblet squat',
    category: 'Legs',
    muscles: 'Quads, glutes, core',
    tip: 'Hold the weight at your chest and sit down.',
  },
  {
    id: 'jump-squat',
    name: 'Jump squat',
    category: 'Legs',
    muscles: 'Quads, glutes, power',
    tip: 'Squat, jump up and land softly.',
  },
  {
    id: 'standing-knee-raise',
    name: 'Standing knee raise',
    category: 'Cardio',
    muscles: 'Hip flexors, core',
    tip: 'Stand tall and lift the knee to hip height.',
  },
  {
    id: 'sit-up',
    name: 'Sit-up',
    category: 'Core',
    muscles: 'Abs',
    tip: 'Curl up smoothly, do not yank your neck.',
  },
  {
    id: 'superman',
    name: 'Superman',
    category: 'Core',
    muscles: 'Lower back, glutes',
    tip: 'Lift arms and legs together, look at the floor.',
  },
  {
    id: 'flutter-kicks',
    name: 'Flutter kicks',
    category: 'Core',
    muscles: 'Lower abs, hip flexors',
    tip: 'Small fast kicks, lower back flat.',
  },
  {
    id: 'bird-dog',
    name: 'Bird dog',
    category: 'Core',
    muscles: 'Core, back, balance',
    tip: 'Reach opposite arm and leg, hips level.',
  },
  {
    id: 'dead-bug',
    name: 'Dead bug',
    category: 'Core',
    muscles: 'Deep core',
    tip: 'Lower back stays pressed into the floor.',
  },
  {
    id: 'leg-raise',
    name: 'Leg raise',
    category: 'Core',
    muscles: 'Lower abs',
    tip: 'Press your lower back into the floor.',
  },
  {
    id: 'v-up',
    name: 'V-up',
    category: 'Core',
    muscles: 'Abs, hip flexors',
    tip: 'Reach hands to toes at the top.',
  },
];

export const VALID_EXERCISE_IDS = new Set<string>(EXERCISE_CATALOG.map((ex) => ex.id));

const EXERCISE_BY_ID = new Map<string, ExerciseCatalogItem>(
  EXERCISE_CATALOG.map((ex) => [ex.id, ex])
);

const ALIAS_MAP: Record<string, string> = {
  squat: 'bodyweight-squat',
  squats: 'bodyweight-squat',
  'air-squat': 'bodyweight-squat',
  pushup: 'push-up',
  pushups: 'push-up',
  'push-ups': 'push-up',
  pullup: 'pull-up',
  pullups: 'pull-up',
  'pull-ups': 'pull-up',
  'chin-up': 'pull-up',
  dips: 'bench-dips',
  dip: 'bench-dips',
  'tricep-dips': 'bench-dips',
  lunges: 'lunge',
  'walking-lunge': 'lunge',
  'reverse-lunge': 'lunge',
  'split-squat': 'lunge',
  deadlift: 'dumbbell-deadlift',
  rdl: 'dumbbell-deadlift',
  'romanian-deadlift': 'dumbbell-deadlift',
  curl: 'dumbbell-curl',
  'bicep-curl': 'dumbbell-curl',
  'bicep-curls': 'dumbbell-curl',
  'hammer-curl': 'dumbbell-curl',
  'overhead-press': 'shoulder-press',
  'dumbbell-shoulder-press': 'shoulder-press',
  'front-raise': 'dumbbell-front-raise',
  'lateral-raise': 'dumbbell-front-raise',
  'dumbbell-row': 'bent-over-row',
  'barbell-row': 'bent-over-row',
  row: 'bent-over-row',
  'tricep-extension': 'triceps-extension',
  'overhead-triceps-extension': 'triceps-extension',
  'glute-bridges': 'glute-bridge',
  'hip-thrust': 'glute-bridge',
  'step-ups': 'step-up',
  'jump-squats': 'jump-squat',
  burpees: 'burpee',
  'mountain-climbers': 'mountain-climber',
  'jumping-jacks': 'jumping-jack',
  'high-knee': 'high-knees',
  'knee-raise': 'standing-knee-raise',
  jogging: 'run-in-place',
  crunches: 'crunch',
  situps: 'sit-up',
  'sit-ups': 'sit-up',
  'bicycle-crunches': 'bicycle-crunch',
  'leg-raises': 'leg-raise',
  vups: 'v-up',
  'v-ups': 'v-up',
  planks: 'plank',
  'forearm-plank': 'plank',
};

function normalizeToken(value?: string): string {
  return (value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function inferCategory(text: string, hintCategory?: string): ExerciseCategory {
  const catNorm = (hintCategory || '').toLowerCase();
  if (catNorm.includes('upper') || catNorm.includes('push') || catNorm.includes('pull') || catNorm.includes('arm') || catNorm.includes('chest') || catNorm.includes('back') || catNorm.includes('shoulder')) {
    return 'Upper';
  }
  if (catNorm.includes('leg') || catNorm.includes('lower') || catNorm.includes('glute') || catNorm.includes('quad')) {
    return 'Legs';
  }
  if (catNorm.includes('core') || catNorm.includes('ab')) {
    return 'Core';
  }
  if (catNorm.includes('cardio') || catNorm.includes('hiit') || catNorm.includes('conditioning')) {
    return 'Cardio';
  }
  if (catNorm.includes('full')) {
    return 'Full';
  }

  const hay = `${text} ${hintCategory || ''}`.toLowerCase();
  if (/(chest|bench|push|press|shoulder|arm|bicep|tricep|row|pull|lat|upper|curl|dip|raise)/.test(hay)) {
    return 'Upper';
  }
  if (/(squat|lunge|leg|glute|hamstring|quad|calf|deadlift|step|bridge|hip)/.test(hay)) {
    return 'Legs';
  }
  if (/(core|ab|oblique|plank|crunch|sit-up|situp|superman|flutter|bird|bug|v-up|leg raise)/.test(hay)) {
    return 'Core';
  }
  if (/(cardio|run|jog|sprint|jump|jack|climber|knee|hiit)/.test(hay)) {
    return 'Cardio';
  }
  if (/(full|burpee|conditioning|circuit)/.test(hay)) {
    return 'Full';
  }

  return 'Full';
}

function wordSimilarityScore(a: string, b: string): number {
  const tokensA = new Set(normalizeToken(a).split('-').filter(Boolean));
  const tokensB = new Set(normalizeToken(b).split('-').filter(Boolean));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let overlap = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) {
      overlap += 3;
      continue;
    }
    for (const u of tokensB) {
      if (u.includes(t) || t.includes(u)) {
        overlap += 1;
        break;
      }
    }
  }
  return overlap;
}

export function getExerciseById(id?: string): ExerciseCatalogItem | undefined {
  if (!id) return undefined;
  return EXERCISE_BY_ID.get(normalizeToken(id));
}

export function resolveClosestExercise(
  candidateId?: string,
  candidateName?: string,
  candidateCategory?: string
): ExerciseCatalogItem {
  const normId = normalizeToken(candidateId);
  if (normId && EXERCISE_BY_ID.has(normId)) {
    return EXERCISE_BY_ID.get(normId)!;
  }

  const normName = normalizeToken(candidateName);
  if (normName && EXERCISE_BY_ID.has(normName)) {
    return EXERCISE_BY_ID.get(normName)!;
  }

  if (normId && ALIAS_MAP[normId]) {
    return EXERCISE_BY_ID.get(ALIAS_MAP[normId])!;
  }
  if (normName && ALIAS_MAP[normName]) {
    return EXERCISE_BY_ID.get(ALIAS_MAP[normName])!;
  }

  // Exact/substring name match across catalog
  const queryText = `${candidateId || ''} ${candidateName || ''}`.trim();
  const targetCategory = inferCategory(queryText, candidateCategory);
  const sameCategoryPool = EXERCISE_CATALOG.filter((ex) => ex.category === targetCategory);
  const pool = sameCategoryPool.length > 0 ? sameCategoryPool : EXERCISE_CATALOG;

  let best: ExerciseCatalogItem = pool[0];
  let bestScore = -1;

  for (const item of pool) {
    const score =
      wordSimilarityScore(queryText, `${item.id} ${item.name} ${item.muscles}`) * 2 +
      (normName && normalizeToken(item.name).includes(normName) ? 4 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  // Fallback sensible default per category if zero lexical overlap
  if (bestScore <= 0) {
    const defaultsByCategory: Record<ExerciseCategory, string> = {
      Upper: 'push-up',
      Legs: 'bodyweight-squat',
      Core: 'plank',
      Cardio: 'jumping-jack',
      Full: 'burpee',
    };
    return EXERCISE_BY_ID.get(defaultsByCategory[targetCategory]) ?? EXERCISE_CATALOG[0];
  }

  return best;
}

/**
 * Matches free-text exercise names (including warm-up/cool-down descriptions) to
 * exact animation IDs — supporting dedicated animation poses that don't alter the
 * 31-item Firestore/catalog schema (VALID_EXERCISE_IDS).
 */
export function matchWarmupCooldownAnimationId(text: string): string | null {
  const lower = (text || '').toLowerCase();
  if (!lower.trim()) return null;

  // Dedicated high-clarity stretch / cool-down animations first
  if (/(doorway|chest\s*stretch|pec\s*stretch|open\s*chest)/.test(lower)) return 'chest-doorway-stretch';
  if (/(child'?s?\s*pose|child\s*pose|resting\s*pose)/.test(lower)) return 'childs-pose';
  if (/(overhead\s*tricep|triceps?\s*stretch)/.test(lower)) return 'overhead-tricep-stretch';
  if (/(cobra|seal\s*stretch|upward\s*dog|abdominal\s*stretch|ab\s*stretch)/.test(lower)) return 'cobra-stretch';
  if (/(hamstring|toe\s*touch|forward\s*fold|pike\s*stretch|sit\s*and\s*reach|seated\s*fold|calf\s*stretch)/.test(lower)) return 'hamstring-stretch';
  if (/(quad.*stretch|standing\s*quad|thigh\s*stretch)/.test(lower)) return 'quad-stretch';
  if (/(shoulder\s*stretch|cross[\s-]*body|arm\s*across|deltoid\s*stretch|upper\s*back\s*stretch|neck\s*stretch)/.test(lower)) return 'shoulder-stretch';
  if (/(cat[\s/-]*cow|spinal\s*twist|seated\s*(?:torso\s*)?twist|spine\s*twist)/.test(lower)) return 'cat-cow';
  if (/(hip\s*flexor|lunge\s*stretch|kneeling\s*lunge|pigeon|butterfly|groin\s*stretch|adductor\s*stretch|world'?s\s*greatest)/.test(lower)) return 'hip-flexor-stretch';
  if (/(breath|breathing|box\s*breath|nasal\s*breath|savasana|meditat|relax)/.test(lower)) return 'childs-pose';
  if (/(slow\s*walk|walk\s*cool|easy\s*walk)/.test(lower)) return 'standing-knee-raise';

  // Dedicated high-clarity training / warm-up poses
  if (/(shoulder\s*tap|plank\s*tap)/.test(lower)) return 'plank-shoulder-taps';
  if (/(pike\s*push|declined?\s*pike)/.test(lower)) return 'pike-push-up';
  if (/(diamond\s*push|close[\s-]*grip\s*push)/.test(lower)) return 'diamond-push-up';
  if (/(arm\s*circle|shoulder\s*circle|shoulder\s*roll|shoulder\s*shrug|arm\s*swing|arm\s*hug|windmill|wrist\s*circle|neck\s*roll)/.test(lower)) return 'arm-circles';
  if (/(inch\s*worm|walk\s*out|walkout)/.test(lower)) return 'inchworm';

  // Common free-text warm-up / conditioning / cool-down synonyms
  if (/(jumping\s*jack|star\s*jump|seal\s*jack)/.test(lower)) return 'jumping-jack';
  if (/(butt\s*kick)/.test(lower)) return 'butt-kicks';
  if (/(skater)/.test(lower)) return 'skaters';
  if (/(high\s*knee|march\s*in\s*place|marching|ankle\s*circle)/.test(lower)) return 'high-knees';
  if (/(light\s*jog|jogging|run\s*in\s*place|running\s*in\s*place|fast\s*feet|skip\s*in\s*place|skipping)/.test(lower)) return 'run-in-place';
  if (/(mountain\s*climber)/.test(lower)) return 'mountain-climber';
  if (/(tricep\s*dip|triceps\s*dip|bench\s*dip|chair\s*dip|bed\s*dip)/.test(lower)) return 'bench-dips';
  if (/(push[\s-]*up|pushup)/.test(lower)) return 'push-up';
  if (/(wall\s*sit)/.test(lower)) return 'wall-sit';
  if (/(sumo\s*squat)/.test(lower)) return 'sumo-squat';
  if (/(jump\s*squat|squat\s*jump)/.test(lower)) return 'jump-squat';
  if (/(goblet\s*squat)/.test(lower)) return 'goblet-squat';
  if (/(squat)/.test(lower)) return 'bodyweight-squat';
  if (/(lateral\s*lunge|side\s*lunge)/.test(lower)) return 'lateral-lunge';
  if (/(lunge)/.test(lower)) return 'lunge';
  if (/(calf\s*raise)/.test(lower)) return 'calf-raises';
  if (/(step[\s-]*up)/.test(lower)) return 'step-up';
  if (/(glute\s*bridge|hip\s*bridge|hip\s*thrust)/.test(lower)) return 'glute-bridge';
  if (/(burpee)/.test(lower)) return 'burpee';
  if (/(bicycle\s*crunch|air\s*bike)/.test(lower)) return 'bicycle-crunch';
  if (/(reverse\s*crunch)/.test(lower)) return 'reverse-crunch';
  if (/(russian\s*twist)/.test(lower)) return 'russian-twist';
  if (/(crunch)/.test(lower)) return 'crunch';
  if (/(sit[\s-]*up|situp)/.test(lower)) return 'sit-up';
  if (/(v[\s-]*up|vup)/.test(lower)) return 'v-up';
  if (/(leg\s*raise|leg\s*swing|dynamic\s*leg)/.test(lower)) return 'leg-raise';
  if (/(flutter\s*kick|scissor\s*kick)/.test(lower)) return 'flutter-kicks';
  if (/(dead\s*bug)/.test(lower)) return 'dead-bug';
  if (/(bird\s*dog|quadruped)/.test(lower)) return 'bird-dog';
  if (/(superman|back\s*extension)/.test(lower)) return 'superman';
  if (/(side\s*plank)/.test(lower)) return 'side-plank';
  if (/(plank)/.test(lower)) return 'plank';
  if (/(knee\s*raise|torso\s*twist|side\s*bend|hip\s*circle|hip\s*opener)/.test(lower)) return 'standing-knee-raise';
  if (/(pull[\s-]*up|chin[\s-]*up)/.test(lower)) return 'pull-up';
  if (/(row)/.test(lower)) return 'bent-over-row';
  if (/(bicep|curl)/.test(lower)) return 'dumbbell-curl';
  if (/(shoulder\s*press|overhead\s*press)/.test(lower)) return 'shoulder-press';
  if (/(front\s*raise|lateral\s*raise)/.test(lower)) return 'dumbbell-front-raise';
  if (/(tricep.*ext|overhead\s*ext)/.test(lower)) return 'triceps-extension';
  if (/(deadlift|rdl|hinge|good\s*morning)/.test(lower)) return 'dumbbell-deadlift';

  // Exact catalog name / slug match fallback
  for (const item of EXERCISE_CATALOG) {
    if (lower.includes(item.name.toLowerCase())) return item.id;
    if (lower.includes(item.id.replace(/-/g, ' '))) return item.id;
  }

  return null;
}

/**
 * Resolve the most accurate animation ID for any exercise (supports the 31 base
 * catalog IDs plus dedicated motion-matched variants).
 */
export function resolveExerciseAnimationId(
  candidateId?: string,
  candidateName?: string,
  candidateCategory?: string
): string {
  const combined = `${candidateId || ''} ${candidateName || ''}`.trim();
  const specific = matchWarmupCooldownAnimationId(combined);
  if (specific) return specific;
  return resolveClosestExercise(candidateId, candidateName, candidateCategory).id;
}

