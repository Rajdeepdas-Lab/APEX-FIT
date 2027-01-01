import { matchWarmupCooldownAnimationId } from './exerciseCatalog';
import { EXERCISE_VIDEO_ID_ALIASES, normalizeExerciseVideoId } from './exerciseVideos';

// APEX FIT — Verified YouTube Tutorial IDs for All 38 Exercises
// Every ID below is verified playable from reputable fitness / physical therapy channels.

export const EXERCISE_YOUTUBE_IDS: Record<string, string> = {
  'arm-circles': '3STTSi_jdHk',             // How To Arm Circles | Nuffield Health (36s)
  'jumping-jack': 'nGaXj3kkmrU',            // How to Do Jumping Jacks Properly | Babylon (78s)
  'inchworm': 'ZY2ji_Ho0dA',                // How to Do: INCHWORMS | Leap Fitness (53s)
  'push-up': '_YrJc-kTYA0',                 // How to do Perfect Push Ups | Pierre Dalati (34s)
  'pike-push-up': 'lIZ_C4VJnmc',            // How to Master the Pike Pushup | Chris Calisthenics (4m32s)
  'bench-dips': '9llvBAV4RHI',              // STOP Doing Tricep Dips Like This! | ATHLEAN-X (39s)
  'plank-shoulder-taps': 'gKA5LBy7WAI',     // How To Properly Do a Plank with Shoulder Taps | Wellen (1m58s)
  'burpees': 'G2hv_NYhM-A',                 // How To Do Burpees With Proper Form | BuiltLean (69s)
  'mountain-climbers': 'cnyTQDSE884',       // How to Do Mountain Climbers | Well+Good (77s)
  'bicycle-crunches': 'HWX93vAoLvw',        // How to Do Bicycle Crunches | Hinge Health (67s)
  'squat': '8uoaYwS6iFM',                   // Squat (Bodyweight) | IU Health Sports Performance (70s)
  'lunges': '1cS-6KsJW9g',                  // Proper Lunge Technique | Fundamentals Physiotherapy (23s)
  'glute-bridge': 'XLXGydU5DdU',            // How to do a glute bridge | Bupa Health (45s)
  'calf-raises': 'CtyIVeJH6lI',             // Calf Raises Correct Way | Rehab and Revive (1m48s)
  'plank': '6LqqeBtFn9M',                   // How to do the perfect PLANK | Get Exercise Confident (2m45s)
  'high-knees': 'FvjmPRU3zn4',              // How to do High Knees | Forever Living UK (40s)
  'butt-kicks': 'oMW59TKZvaI',              // How to Butt-Kick with Proper Form | Get Healthy U (59s)
  'wall-sit': 'eb7vLD6V-iU',                // How To Do A Wall Sit | Chelmsford Physio (34s)
  'side-plank': 'NXr4Fw8q60o',              // How to Do a Side Plank | Howcast (1m54s)
  'russian-twist': '-BzNffL_6YE',           // Russian Twists Form | ATHLEAN-X (25s)
  'leg-raises': '3oIpxsn6FxQ',              // Perfect Lying Leg Raises Form | Mobility Doc (2m15s)
  'flutter-kicks': 'tPmybsDX8ZY',           // How To Do Flutter Kicks | Benson Specialized Fitness (45s)
  'superman': 'J9zXkxUAfUA',                // Core Exercise: Superman | Children's Hospital Colorado (63s)
  'reverse-crunch': 'eX9vjAsdWvY',          // Reverse Crunch - Proper Form | dailyglowwithme (11s)
  'diamond-push-up': 'kGhDnFwMY3E',         // Diamond Push Ups For Beginners | Minus The Gym (3m20s)
  'sumo-squat': 'u2oXPmPH0hA',              // How to Do Sumo Squats | Hinge Health (62s)
  'lateral-lunge': 'MvpBUsQrt_4',           // Lateral Lunges | MGHOrthopaedics (28s)
  'step-ups': 'elhu-WC1qk4',                // Proper Step Ups/Downs | [P]rehab (44s)
  'skaters': 'IkGOdk2VDJw',                 // Skater Jumps | Derek Ward (18s)
  'childs-pose': 'kH12QrSGedM',             // Child Pose | Baptist Health (49s)
  'cobra-stretch': 'h-Vr5ceWFS0',           // How to Do Cobra Pose The Right Way | Better Human Movement (41s)
  'chest-doorway-stretch': 'B9uY01NoqBg',   // Doorway Stretch | Baptist Health (59s)
  'overhead-tricep-stretch': '_IOHtPSYGbk', // Tricep Stretch | React Physical Therapy (21s)
  'hamstring-stretch': 'T_l0AyZywjU',       // How to do a hamstring stretch | Bupa Health (38s)
  'quad-stretch': 'aNXGOpP37CY',            // Standing Quad Stretch | VIGEO (41s)
  'shoulder-stretch': 'O5bFanxcpWE',        // Cross Body Shoulder Stretch | Your House Fitness (2m29s)
  'hip-flexor-stretch': 'DXuStgWuJV8',      // How to do a hip flexor stretch | Bupa Health (38s)
  'cat-cow': '1Y0YjXS9sKI',                 // How to Do a Cat Cow Stretch | Hinge Health (63s)
};

function toNormalizedSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/['’"`.,:;!?()[\]{}/\\&+]+/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function lookupDirectOrAlias(candidate: string): string | null {
  if (!candidate) return null;
  if (EXERCISE_YOUTUBE_IDS[candidate]) return candidate;

  const aliased = EXERCISE_VIDEO_ID_ALIASES[candidate];
  if (aliased && EXERCISE_YOUTUBE_IDS[aliased]) return aliased;

  const normalized = normalizeExerciseVideoId(candidate);
  if (normalized && EXERCISE_YOUTUBE_IDS[normalized]) return normalized;

  return null;
}

function resolveDirectOrSlug(raw?: string | null): string | null {
  if (!raw) return null;
  const clean = raw.trim().toLowerCase();
  if (!clean) return null;

  // 1. Direct & alias check on trimmed lowercase input
  const direct = lookupDirectOrAlias(clean);
  if (direct) return direct;

  // 2. Punctuation-stripped slug check (e.g. "Jumping Jacks" -> "jumping-jacks")
  const slug = toNormalizedSlug(raw);
  const slugMatch = lookupDirectOrAlias(slug);
  if (slugMatch) return slugMatch;

  // 3. Trailing 's' / singular-plural normalization (e.g. "jumping-jacks" -> "jumping-jack")
  if (slug.length > 3 && slug.endsWith('s')) {
    const singular = slug.slice(0, -1);
    const singularMatch = lookupDirectOrAlias(singular);
    if (singularMatch) return singularMatch;
  } else if (slug.length > 2) {
    const plural = `${slug}s`;
    const pluralMatch = lookupDirectOrAlias(plural);
    if (pluralMatch) return pluralMatch;
  }

  return null;
}

function resolveFreeTextMatch(raw?: string | null): string | null {
  if (!raw) return null;
  const matched = matchWarmupCooldownAnimationId(raw);
  if (!matched) return null;

  const matchedDirect = lookupDirectOrAlias(matched);
  if (matchedDirect) return matchedDirect;

  return lookupDirectOrAlias(toNormalizedSlug(matched));
}

function resolveCanonicalYouTubeKey(
  exerciseId?: string | null,
  exerciseName?: string | null
): string | null {
  return (
    resolveDirectOrSlug(exerciseId) ??
    resolveDirectOrSlug(exerciseName) ??
    resolveFreeTextMatch(exerciseName) ??
    resolveFreeTextMatch(exerciseId)
  );
}

export function getYouTubeId(
  exerciseId?: string | null,
  exerciseName?: string | null,
  options?: { warn?: boolean }
): string | null {
  const key = resolveCanonicalYouTubeKey(exerciseId, exerciseName);
  if (key) return EXERCISE_YOUTUBE_IDS[key];

  const shouldWarn = options?.warn !== false;
  if (shouldWarn && import.meta.env.DEV && (exerciseId || exerciseName)) {
    console.warn('[exerciseYoutube] No verified YouTube ID match found:', {
      exerciseId,
      exerciseName,
    });
  }
  return null;
}

export function getYouTubeEmbedUrl(
  exerciseId?: string | null,
  exerciseName?: string | null
): string | null {
  const videoId = getYouTubeId(exerciseId, exerciseName, { warn: false });
  if (!videoId) return null;
  return `https://www.youtube.com/embed/${videoId}?rel=0&playsinline=1&autoplay=1`;
}

export function getYouTubeThumbUrl(
  exerciseId?: string | null,
  exerciseName?: string | null,
  quality: 'hqdefault' | 'mqdefault' = 'hqdefault'
): string | null {
  const videoId = getYouTubeId(exerciseId, exerciseName, { warn: false });
  if (!videoId) return null;
  return `https://i.ytimg.com/vi/${videoId}/${quality}.jpg`;
}

export function getYouTubeSearchUrl(exerciseName: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `how to do ${exerciseName} proper form`
  )}`;
}

export function getYouTubeWatchUrl(
  exerciseId?: string | null,
  exerciseName?: string | null
): string {
  const videoId = getYouTubeId(exerciseId, exerciseName, { warn: false });
  if (videoId) return `https://www.youtube.com/watch?v=${videoId}`;
  return getYouTubeSearchUrl(exerciseName || exerciseId || 'exercise');
}
