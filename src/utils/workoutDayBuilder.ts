import { matchWarmupCooldownAnimationId } from '../data/exerciseCatalog';
import { getExerciseGuide } from '../data/exerciseGuide';
import { PlanExercise, PlanExerciseSection, WorkoutDayPlan } from '../types';

export interface NormalizedPlanExercise extends PlanExercise {
  section: PlanExerciseSection;
}

const DEFAULT_WARMUP_FALLBACK_ID = 'arm-circles';
const DEFAULT_COOLDOWN_FALLBACK_ID = 'shoulder-stretch';

export function getExerciseSection(ex: PlanExercise): PlanExerciseSection {
  if (ex.section === 'warmup' || ex.section === 'training' || ex.section === 'cooldown') {
    return ex.section;
  }
  return 'training';
}

function capitalizeFirst(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/**
 * Converts a free-text warm-up or cool-down label (e.g. "Arm circles for 30 sec",
 * "30s deep breathing", "Shoulder rolls x 12", "Quad stretch 30 sec each side")
 * into a full interactive PlanExercise with clean title, duration/reps, and matched MP4/animation ID.
 */
export function parsePlanLabelToExercise(
  rawLabel: string,
  section: 'warmup' | 'cooldown'
): NormalizedPlanExercise {
  const original = (rawLabel || '').trim();
  const fallbackId =
    section === 'warmup' ? DEFAULT_WARMUP_FALLBACK_ID : DEFAULT_COOLDOWN_FALLBACK_ID;
  const matchedId = matchWarmupCooldownAnimationId(original) || fallbackId;
  const guide = getExerciseGuide(matchedId);

  // Extract duration or rep target cleanly
  let reps = '30 sec';
  const isEachSide = /\b(?:each\s*(?:side|leg|arm)|per\s*(?:side|leg|arm))\b/i.test(original);
  const minMatch = original.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/i);
  const secMatch = original.match(/(\d+)\s*(?:s|sec|secs|second|seconds)\b/i);
  const repXMatch = original.match(/\bx\s*(\d+)\b/i);
  const repWordMatch = original.match(/(\d+)\s*reps?\b/i);

  if (minMatch) {
    const mins = Number(minMatch[1]);
    reps = `${Math.max(1, Math.round(mins * 60))} sec${isEachSide ? ' each side' : ''}`;
  } else if (secMatch) {
    reps = `${secMatch[1]} sec${isEachSide ? ' each side' : ''}`;
  } else if (repXMatch) {
    reps = `${repXMatch[1]} reps`;
  } else if (repWordMatch) {
    reps = `${repWordMatch[1]} reps`;
  }

  // Build a crisp display title by stripping leading/trailing timing tokens
  let cleanTitle = original
    .replace(/^\d+(?:\.\d+)?\s*(?:s|sec|secs|second|seconds|m|min|mins|minute|minutes)\s+/i, '')
    .replace(/\s*(?:for\s+)?\d+(?:\.\d+)?\s*(?:s|sec|secs|second|seconds|m|min|mins|minute|minutes)\b.*$/i, '')
    .replace(/\s*(?:x\s*\d+|\d+\s*reps?)\b.*$/i, '')
    .replace(/[-–:\s]+$/g, '')
    .trim();

  if (isEachSide && cleanTitle && !/each/i.test(cleanTitle)) {
    cleanTitle = `${cleanTitle} (each side)`;
  }

  return {
    id: matchedId,
    name: capitalizeFirst(cleanTitle || original || (section === 'warmup' ? 'Warm up' : 'Cool down')),
    sets: 1,
    reps,
    restSeconds: 10,
    formTip: guide.how,
    section,
  };
}

/**
 * Returns the complete ordered workout list for a day:
 *   Warm Up → Training → Cool Down
 * Safe against double-conversion if day.exercises already contains section-tagged warmup/cooldown items.
 */
export function buildFullDayExercises(day: WorkoutDayPlan): NormalizedPlanExercise[] {
  const rawList = Array.isArray(day.exercises) ? day.exercises : [];
  const taggedWarmups = rawList
    .filter((ex) => ex.section === 'warmup')
    .map((ex) => ({ ...ex, section: 'warmup' as const }));
  const taggedCooldowns = rawList
    .filter((ex) => ex.section === 'cooldown')
    .map((ex) => ({ ...ex, section: 'cooldown' as const }));
  const training = rawList
    .filter((ex) => !ex.section || ex.section === 'training')
    .map((ex) => ({ ...ex, section: 'training' as const }));

  const warmups =
    taggedWarmups.length > 0
      ? taggedWarmups
      : (day.warmup ?? []).map((label) => parsePlanLabelToExercise(label, 'warmup'));

  const cooldowns =
    taggedCooldowns.length > 0
      ? taggedCooldowns
      : (day.cooldown ?? []).map((label) => parsePlanLabelToExercise(label, 'cooldown'));

  return [...warmups, ...training, ...cooldowns];
}

export const WARMUP_SWAP_IDS = [
  'arm-circles',
  'jumping-jack',
  'high-knees',
  'butt-kicks',
  'inchworm',
  'plank-shoulder-taps',
  'bodyweight-squat',
] as const;

export const COOLDOWN_SWAP_IDS = [
  'chest-doorway-stretch',
  'childs-pose',
  'overhead-tricep-stretch',
  'cobra-stretch',
  'hamstring-stretch',
  'quad-stretch',
  'shoulder-stretch',
  'hip-flexor-stretch',
  'cat-cow',
] as const;
