import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Play,
  RefreshCw,
  Edit3,
  AlertCircle,
  Loader2,
  Utensils,
  Lightbulb,
  X,
  GripVertical,
  ArrowLeftRight,
  Check,
} from 'lucide-react';
import { FitnessPlan, FoodNameDisplayMode, PlanExercise, PlanExerciseSection, WorkoutDayPlan } from '../types';
import { PlanTrack } from '../types/muscleDrive';
import {
  BEGINNER_PLAN_30,
  beginnerDayToWorkoutDayPlan,
  getNextBeginnerDay,
} from '../data/beginnerPlan30';
import {
  EXERCISE_CATALOG,
  ExerciseCatalogItem,
  resolveClosestExercise,
  resolveExerciseAnimationId,
} from '../data/exerciseCatalog';
import { GUIDE_MUSCLE_MAP } from '../data/muscleMap';
import { getExerciseGuide } from '../data/exerciseGuide';
import {
  buildFullDayExercises,
  COOLDOWN_SWAP_IDS,
  getExerciseSection,
  WARMUP_SWAP_IDS,
} from '../utils/workoutDayBuilder';
import { getFoodDisplayLines } from '../data/foods';
import { ExerciseGif } from './ExerciseGif';
import { ExerciseDetailModal } from './ExerciseDetailModal';

interface PlanViewProps {
  plan: FitnessPlan | null;
  loading: boolean;
  error: string | null;
  foodNameDisplay?: FoodNameDisplayMode;
  activePlanTrack?: PlanTrack;
  onChangePlanTrack?: (track: PlanTrack) => void;
  completedBeginnerDays?: number[];
  onRegeneratePlan: () => Promise<void>;
  onEditAnswers: () => void;
  onStartWorkout: (day: WorkoutDayPlan) => void;
  onStartBeginnerDay?: (day: WorkoutDayPlan, dayNumber: number) => void;
}

interface SelectedExerciseRef {
  dayNumber: number;
  index: number;
}

interface SwapTarget {
  dayNumber: number;
  exerciseIndex: number;
  exercise: PlanExercise;
  catalog: ExerciseCatalogItem;
  section: PlanExerciseSection;
}

function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(1, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatRepsOrTimer(raw: string): string {
  const text = (raw || '').trim();
  if (!text) return 'x10';

  if (/^\d{1,2}:\d{2}$/.test(text)) {
    const [m, s] = text.split(':').map(Number);
    return formatTimerClock(m * 60 + s);
  }

  const minSecMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:min|mins|minute|minutes)\b/i);
  if (minSecMatch) {
    return formatTimerClock(Number(minSecMatch[1]) * 60);
  }

  const secMatch = text.match(/(\d+)\s*(?:s|sec|secs|second|seconds)\b/i);
  if (secMatch) {
    return formatTimerClock(Number(secMatch[1]));
  }

  if (/^x\s*\d/i.test(text)) return text.replace(/^x\s*/i, 'x');
  if (/^\d/.test(text)) return `x${text}`;
  return text;
}

export const PlanView: React.FC<PlanViewProps> = ({
  plan,
  loading,
  error,
  foodNameDisplay = 'en',
  activePlanTrack = 'standard',
  onChangePlanTrack,
  completedBeginnerDays = [],
  onRegeneratePlan,
  onEditAnswers,
  onStartWorkout,
  onStartBeginnerDay,
}) => {
  const isBeginnerTrack = activePlanTrack === 'beginner30';
  const completedBeginnerSet = useMemo(
    () => new Set(completedBeginnerDays || []),
    [completedBeginnerDays]
  );
  const nextBeginnerDay = useMemo(
    () => getNextBeginnerDay(completedBeginnerDays),
    [completedBeginnerDays]
  );
  const beginnerWorkoutDays = useMemo<WorkoutDayPlan[]>(
    () => BEGINNER_PLAN_30.map((d) => beginnerDayToWorkoutDayPlan(d)),
    []
  );
  const activeWorkouts = useMemo<WorkoutDayPlan[]>(
    () => (isBeginnerTrack ? beginnerWorkoutDays : plan?.weeklyWorkouts || []),
    [isBeginnerTrack, beginnerWorkoutDays, plan?.weeklyWorkouts]
  );

  const [expandedDay, setExpandedDay] = useState<number>(() =>
    isBeginnerTrack ? nextBeginnerDay.dayNumber : 1
  );
  const [regenerating, setRegenerating] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<SelectedExerciseRef | null>(null);
  const [previewExerciseId, setPreviewExerciseId] = useState<string | null>(null);
  const [dayOverrides, setDayOverrides] = useState<Record<string, PlanExercise[]>>({});
  const [editingDay, setEditingDay] = useState<number | null>(null);
  const [swapTarget, setSwapTarget] = useState<SwapTarget | null>(null);
  const [dragState, setDragState] = useState<{
    dayNumber: number;
    fromIndex: number;
    overIndex: number;
  } | null>(null);
  const trainingListRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const overrideKey = (dayNumber: number) => `${activePlanTrack}_${dayNumber}`;

  const getEffectiveExercises = (day: WorkoutDayPlan): PlanExercise[] => {
    return dayOverrides[overrideKey(day.dayNumber)] ?? buildFullDayExercises(day);
  };

  const handleSwitchTrack = (track: PlanTrack) => {
    if (track === activePlanTrack) return;
    setEditingDay(null);
    setSelectedExercise(null);
    setSwapTarget(null);
    setExpandedDay(track === 'beginner30' ? nextBeginnerDay.dayNumber : 1);
    onChangePlanTrack?.(track);
  };

  const reorderExercise = (day: WorkoutDayPlan, fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    const base = [...getEffectiveExercises(day)];
    if (fromIdx >= base.length || toIdx >= base.length) return;
    const [moved] = base.splice(fromIdx, 1);
    base.splice(toIdx, 0, moved);
    setDayOverrides((prev) => ({ ...prev, [overrideKey(day.dayNumber)]: base }));
  };

  const handleSwapExercise = (candidate: ExerciseCatalogItem) => {
    if (!swapTarget) return;
    const day = activeWorkouts.find((d) => d.dayNumber === swapTarget.dayNumber);
    if (!day) return;
    const next = [...getEffectiveExercises(day)];
    const prevEx = next[swapTarget.exerciseIndex];
    if (!prevEx) return;
    next[swapTarget.exerciseIndex] = {
      ...prevEx,
      id: candidate.id,
      name: candidate.name,
      formTip: candidate.tip,
      section: swapTarget.section,
    };
    setDayOverrides((prev) => ({ ...prev, [overrideKey(day.dayNumber)]: next }));
    setSwapTarget(null);
  };

  const swapAlternatives = useMemo(() => {
    if (!swapTarget) return { sameGroup: [] as ExerciseCatalogItem[], extra: [] as ExerciseCatalogItem[] };

    if (swapTarget.section === 'cooldown' || swapTarget.section === 'warmup') {
      const ids = swapTarget.section === 'cooldown' ? COOLDOWN_SWAP_IDS : WARMUP_SWAP_IDS;
      const currentId = resolveExerciseAnimationId(swapTarget.exercise.id, swapTarget.exercise.name);
      const mapped: ExerciseCatalogItem[] = ids
        .filter((id) => id !== currentId)
        .map((id) => {
          const guideEntry = GUIDE_MUSCLE_MAP[id];
          const catalogMatch = EXERCISE_CATALOG.find((c) => c.id === id);
          if (catalogMatch) return catalogMatch;
          const musclesLabel = guideEntry
            ? guideEntry.primary.map((m) => m.replace(/-/g, ' ')).join(', ')
            : swapTarget.section === 'cooldown'
              ? 'Flexibility & recovery'
              : 'Dynamic warm-up';
          return {
            id,
            name: guideEntry?.label || id.replace(/-/g, ' '),
            category: swapTarget.section === 'cooldown' ? 'Core' : 'Cardio',
            muscles: musclesLabel,
            tip: getExerciseGuide(id).how,
          };
        });
      return { sameGroup: mapped, extra: [] as ExerciseCatalogItem[] };
    }

    const sameGroup = EXERCISE_CATALOG.filter(
      (item) => item.category === swapTarget.catalog.category && item.id !== swapTarget.catalog.id
    );
    const extra =
      sameGroup.length < 3
        ? EXERCISE_CATALOG.filter(
            (item) =>
              item.id !== swapTarget.catalog.id &&
              item.category !== swapTarget.catalog.category &&
              (item.category === 'Cardio' || item.category === 'Full' || item.category === 'Legs')
          ).slice(0, 4)
        : [];
    return { sameGroup, extra };
  }, [swapTarget]);

  const handlePointerDragStart = (
    e: React.PointerEvent<HTMLButtonElement>,
    day: WorkoutDayPlan,
    index: number
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({ dayNumber: day.dayNumber, fromIndex: index, overIndex: index });
  };

  const handlePointerDragMove = (
    e: React.PointerEvent<HTMLButtonElement>,
    day: WorkoutDayPlan
  ) => {
    if (!dragState || dragState.dayNumber !== day.dayNumber) return;
    const container = trainingListRefs.current[day.dayNumber];
    if (!container) return;
    const rowNodes = Array.from(container.querySelectorAll<HTMLElement>('[data-training-row]'));
    if (rowNodes.length === 0) return;
    let targetIdx = dragState.overIndex;
    for (let i = 0; i < rowNodes.length; i++) {
      const rect = rowNodes[i].getBoundingClientRect();
      if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
        targetIdx = Number(rowNodes[i].dataset.trainingRow ?? i);
        break;
      }
      if (i === 0 && e.clientY < rect.top) {
        targetIdx = Number(rowNodes[i].dataset.trainingRow ?? 0);
        break;
      }
      if (i === rowNodes.length - 1 && e.clientY > rect.bottom) {
        targetIdx = Number(rowNodes[i].dataset.trainingRow ?? rowNodes.length - 1);
      }
    }
    if (targetIdx !== dragState.overIndex) {
      setDragState({ ...dragState, overIndex: targetIdx });
    }
  };

  const handlePointerDragEnd = (
    e: React.PointerEvent<HTMLButtonElement>,
    day: WorkoutDayPlan
  ) => {
    if (!dragState || dragState.dayNumber !== day.dayNumber) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
    if (dragState.fromIndex !== dragState.overIndex) {
      reorderExercise(day, dragState.fromIndex, dragState.overIndex);
    }
    setDragState(null);
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      setDayOverrides({});
      setEditingDay(null);
      await onRegeneratePlan();
    } finally {
      setRegenerating(false);
    }
  };

  if (loading && !plan && !isBeginnerTrack) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#22C55E]" />
        <p className="mt-3 text-sm text-[#A1A1AA]">Loading your personalized plan...</p>
      </div>
    );
  }

  const trackSwitcher = onChangePlanTrack ? (
    <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#0F1114] border border-[#1F2937]">
      <button
        type="button"
        onClick={() => handleSwitchTrack('beginner30')}
        className={`min-h-[38px] rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
          isBeginnerTrack ? 'bg-[#22C55E] text-black' : 'text-[#A1A1AA] hover:text-white'
        }`}
      >
        30-Day Plan
      </button>
      <button
        type="button"
        onClick={() => handleSwitchTrack('standard')}
        className={`min-h-[38px] rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
          !isBeginnerTrack ? 'bg-[#22C55E] text-black' : 'text-[#A1A1AA] hover:text-white'
        }`}
      >
        Regular Plan
      </button>
    </div>
  ) : null;

  if (!plan && !isBeginnerTrack) {
    return (
      <div className="space-y-4">
        {trackSwitcher}
        <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-6 text-center">
          <AlertCircle className="w-8 h-8 text-[#F97316] mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">No plan ready yet</h3>
          <p className="mt-1.5 text-sm text-[#A1A1AA]">
            {error || 'Generate your personalized workout and meal plan to get started.'}
          </p>
          <div className="mt-5 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={regenerating}
              className="w-full min-h-[48px] rounded-2xl bg-[#22C55E] text-black font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              {regenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              <span>{regenerating ? 'Generating...' : 'Generate my plan'}</span>
            </button>
            <button
              type="button"
              onClick={onEditAnswers}
              className="w-full min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-medium text-sm"
            >
              Edit my answers
            </button>
          </div>
        </div>
      </div>
    );
  }

  const targets = plan?.targets;
  const beginnerPct = Math.min(100, Math.round((completedBeginnerSet.size / 30) * 100));

  return (
    <div className="space-y-4">
      {trackSwitcher}

      {error && (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-3.5 flex items-start gap-2.5 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* 30-Day Progress Summary Card (only when on 30-Day track) */}
      {isBeginnerTrack && (
        <div className="rounded-[20px] bg-[#0F1114] border border-[#1F2937] p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#22C55E]">
                30-Day Beginner Track · Week {nextBeginnerDay.week}
              </div>
              <h2 className="text-base font-bold text-white leading-snug mt-0.5">
                Up next: Day {nextBeginnerDay.dayNumber} · {nextBeginnerDay.title}
              </h2>
            </div>
            <span className="text-xs font-bold text-[#22C55E] tabular-nums shrink-0">
              {completedBeginnerSet.size}/30
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#161920] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#22C55E] transition-all duration-300"
              style={{ width: `${beginnerPct}%` }}
            />
          </div>
          <p className="text-[11px] text-[#A1A1AA]">
            Complete any day to earn <span className="text-[#22C55E] font-semibold">+25 XP</span>. Switch to Regular Plan anytime.
          </p>
        </div>
      )}

      {/* Top Targets Summary Card */}
      {targets && !isBeginnerTrack && (
        <div className="rounded-3xl bg-[#0D0D0D] border border-[#222222] p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-white">Daily Targets</h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              BMR {targets.bmr} kcal · TDEE {targets.tdee} kcal
              {targets.estimatedWeeks > 0 ? ` · ~${targets.estimatedWeeks} wks to goal` : ''}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#A1A1AA]">BMI</div>
            <div className="text-base font-bold tabular-nums text-white">
              {targets.bmi}{' '}
              <span className="text-xs font-normal text-[#22C55E]">({targets.bmiCategory})</span>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
            <div className="text-xs text-[#A1A1AA]">Calories</div>
            <div className="mt-1 text-xl font-bold tabular-nums text-[#F97316]">
              {targets.calories}
            </div>
            <div className="text-[11px] text-[#A1A1AA]">kcal / day</div>
          </div>
          <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
            <div className="text-xs text-[#A1A1AA]">Protein</div>
            <div className="mt-1 text-xl font-bold tabular-nums text-[#22C55E]">
              {targets.proteinG}g
            </div>
            <div className="text-[11px] text-[#A1A1AA]">daily goal</div>
          </div>
          <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
            <div className="text-xs text-[#A1A1AA]">Water</div>
            <div className="mt-1 text-xl font-bold tabular-nums text-[#38BDF8]">
              {targets.waterLitres}L
            </div>
            <div className="text-[11px] text-[#A1A1AA]">per day</div>
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-[#161616] border border-[#222222] px-3.5 py-2.5 flex items-center justify-between">
            <span className="text-xs text-[#A1A1AA]">Carbs</span>
            <span className="text-sm font-bold tabular-nums text-white">{targets.carbsG}g</span>
          </div>
          <div className="rounded-2xl bg-[#161616] border border-[#222222] px-3.5 py-2.5 flex items-center justify-between">
            <span className="text-xs text-[#A1A1AA]">Fat</span>
            <span className="text-sm font-bold tabular-nums text-white">{targets.fatG}g</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleRegenerate}
            disabled={regenerating}
            className="min-h-[46px] rounded-2xl bg-[#22C55E] text-black font-semibold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {regenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            <span>{regenerating ? 'Updating...' : 'Regenerate plan'}</span>
          </button>
          <button
            type="button"
            onClick={onEditAnswers}
            className="min-h-[46px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit my answers</span>
          </button>
        </div>
      </div>
      )}

      {/* Day-by-Day Workout Schedule */}
      <div className="space-y-2.5">
        <h3 className="text-base font-bold text-white px-1">
          {isBeginnerTrack ? '30-Day Beginner Schedule' : 'Weekly Workout Schedule'}
        </h3>
        {activeWorkouts.map((day) => {
          const isBeginnerDone = isBeginnerTrack && completedBeginnerSet.has(day.dayNumber);
          const beginnerMeta = isBeginnerTrack ? BEGINNER_PLAN_30[day.dayNumber - 1] : undefined;
          const isOpen = expandedDay === day.dayNumber;
          const isEditing = editingDay === day.dayNumber;
          const effectiveExercises = getEffectiveExercises(day);

          const indexedExercises = effectiveExercises.map((ex, idx) => ({
            ex,
            idx,
            section: getExerciseSection(ex),
          }));
          const warmupExercises = indexedExercises.filter((item) => item.section === 'warmup');
          const trainingExercises = indexedExercises.filter((item) => item.section === 'training');
          const cooldownExercises = indexedExercises.filter((item) => item.section === 'cooldown');

          const renderExerciseRow = (
            item: { ex: PlanExercise; idx: number; section: PlanExerciseSection },
            allowDrag: boolean
          ) => {
            const { ex, idx, section } = item;
            const catalog = resolveClosestExercise(ex.id, ex.name, day.focus);
            const animationId = resolveExerciseAnimationId(ex.id, ex.name, day.focus);
            const isDragging =
              dragState?.dayNumber === day.dayNumber && dragState.fromIndex === idx;
            const isDragOver =
              dragState?.dayNumber === day.dayNumber &&
              dragState.overIndex === idx &&
              dragState.fromIndex !== idx;
            const repsLabel = formatRepsOrTimer(ex.reps);

            return (
              <div
                key={`${section}-${animationId}-${ex.name}-${idx}`}
                data-training-row={allowDrag ? idx : undefined}
                className={`w-full min-w-0 flex items-center gap-2.5 py-2.5 px-1.5 rounded-2xl transition-colors ${
                  isDragging
                    ? 'bg-[#161616] opacity-75 ring-1 ring-[#22C55E]/60'
                    : isDragOver
                    ? 'bg-[#22C55E]/10 ring-1 ring-[#22C55E]/50'
                    : ''
                }`}
              >
                {allowDrag && isEditing && (
                  <button
                    type="button"
                    aria-label={`Reorder ${ex.name}`}
                    onPointerDown={(e) => handlePointerDragStart(e, day, idx)}
                    onPointerMove={(e) => handlePointerDragMove(e, day)}
                    onPointerUp={(e) => handlePointerDragEnd(e, day)}
                    onPointerCancel={(e) => handlePointerDragEnd(e, day)}
                    className="touch-none shrink-0 w-7 h-12 flex items-center justify-center rounded-xl text-[#71717A] hover:text-white active:text-[#22C55E] cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedExercise({ dayNumber: day.dayNumber, index: idx })}
                  className="flex-1 min-w-0 overflow-hidden flex items-center gap-3 text-left active:opacity-85 transition-opacity"
                >
                  <div className="w-14 h-14 shrink-0 rounded-xl overflow-hidden bg-[#121417]">
                    <ExerciseGif id={animationId} className="w-full h-full" />
                  </div>
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <div className="text-[14px] font-bold text-white leading-snug line-clamp-2 break-words">
                      {ex.name}
                    </div>
                    <div className="text-xs font-medium tabular-nums text-[#A1A1AA] mt-0.5 truncate">
                      {repsLabel}
                      {ex.sets > 1 ? ` · ${ex.sets} sets` : ''}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setSwapTarget({
                      dayNumber: day.dayNumber,
                      exerciseIndex: idx,
                      exercise: ex,
                      catalog,
                      section,
                    })
                  }
                  aria-label={`Swap ${ex.name}`}
                  title="Swap exercise"
                  className="shrink-0 w-10 h-10 rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center text-[#A1A1AA] hover:text-[#22C55E] hover:border-[#22C55E]/40 active:scale-95 transition-all"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>
            );
          };

          const hasWarmup = warmupExercises.length > 0;
          const hasCooldown = cooldownExercises.length > 0;
          const warmupCount = warmupExercises.length;
          const cooldownCount = cooldownExercises.length;

          return (
            <div
              key={day.dayNumber}
              className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => {
                  const nextOpen = isOpen ? -1 : day.dayNumber;
                  setExpandedDay(nextOpen);
                  if (nextOpen !== editingDay) setEditingDay(null);
                }}
                className="w-full min-h-[60px] px-4 py-3.5 flex items-center justify-between gap-3 text-left"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-[#22C55E] font-semibold flex items-center gap-1.5">
                    <span>
                      Day {day.dayNumber}
                      {beginnerMeta ? ` · Week ${beginnerMeta.week}` : ''} ·{' '}
                      {effectiveExercises.length} exercises
                    </span>
                    {isBeginnerDone && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-black bg-[#22C55E] px-1.5 py-0.5 rounded-md">
                        <Check className="w-2.5 h-2.5" />
                        Done
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-bold text-white leading-snug mt-0.5">{day.title}</div>
                  <div className="text-xs text-[#A1A1AA] mt-0.5">
                    {day.focus}
                    {beginnerMeta ? ` · ~${beginnerMeta.estimatedMinutes} min` : ''}
                  </div>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-5 h-5 text-[#A1A1AA] shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[#A1A1AA] shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="px-4 pb-4 pt-3 border-t border-[#222222] space-y-4">
                  {/* Edit / Reorder Toolbar */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#A1A1AA]">
                      {isEditing
                        ? 'Drag handles to reorder · Tap ⇄ to swap'
                        : 'Tap an exercise for form tip · ⇄ to swap'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingDay(isEditing ? null : day.dayNumber)}
                      className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                        isEditing
                          ? 'bg-[#22C55E] text-black border-[#22C55E]'
                          : 'bg-[#161616] text-white border-[#222222] hover:border-[#333333]'
                      }`}
                    >
                      {isEditing ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Done</span>
                        </>
                      ) : (
                        <>
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Warm Up Section */}
                  {hasWarmup && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between px-1">
                        <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#F97316]">
                          Warm Up
                        </h4>
                        <span className="text-[11px] tabular-nums text-[#71717A]">
                          {warmupCount}
                        </span>
                      </div>
                      <div className="divide-y divide-[#1A1A1A]">
                        {warmupExercises.map((item) => renderExerciseRow(item, false))}
                      </div>
                    </div>
                  )}

                  {/* Training Section */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#22C55E]">
                        Training
                      </h4>
                      <span className="text-[11px] tabular-nums text-[#71717A]">
                        {trainingExercises.length}
                      </span>
                    </div>
                    <div
                      ref={(el) => {
                        trainingListRefs.current[day.dayNumber] = el;
                      }}
                      className="divide-y divide-[#1A1A1A]"
                    >
                      {trainingExercises.map((item) => renderExerciseRow(item, true))}
                    </div>
                  </div>

                  {/* Cool Down Section */}
                  {hasCooldown && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between px-1">
                        <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#38BDF8]">
                          Cool Down
                        </h4>
                        <span className="text-[11px] tabular-nums text-[#71717A]">
                          {cooldownCount}
                        </span>
                      </div>
                      <div className="divide-y divide-[#1A1A1A]">
                        {cooldownExercises.map((item) => renderExerciseRow(item, false))}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const payload: WorkoutDayPlan = {
                        ...day,
                        exercises: effectiveExercises,
                        warmup: [],
                        cooldown: [],
                      };
                      if (isBeginnerTrack && onStartBeginnerDay) {
                        onStartBeginnerDay(payload, day.dayNumber);
                      } else {
                        onStartWorkout(payload);
                      }
                    }}
                    className="w-full min-h-[48px] rounded-2xl bg-[#22C55E] text-black font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                  >
                    <Play className="w-4 h-4 fill-black" />
                    <span>
                      Start Day {day.dayNumber} Workout
                      {isBeginnerTrack ? ' (+25 XP)' : ''}
                    </span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Daily Meal Structure */}
      {plan && (
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5">
        <div className="flex items-center gap-2 mb-3">
          <Utensils className="w-4 h-4 text-[#22C55E]" />
          <h3 className="text-base font-bold text-white">Daily Meal Structure</h3>
        </div>
        <div className="divide-y divide-[#222222]">
          {(
            [
              ['Breakfast', plan.dailyMeals.breakfast],
              ['Lunch', plan.dailyMeals.lunch],
              ['Dinner', plan.dailyMeals.dinner],
              ['Snacks', plan.dailyMeals.snacks],
            ] as const
          ).map(([label, meal]) => {
            const lines = getFoodDisplayLines(undefined, meal.title, foodNameDisplay);
            return (
              <div key={label} className="py-3 first:pt-1 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#22C55E]">{label}</span>
                  <span className="text-xs tabular-nums text-[#A1A1AA]">
                    ~{meal.approxCalories} kcal · {meal.approxProteinG}g protein
                  </span>
                </div>
                <div className="text-sm font-semibold text-white mt-0.5">{lines.primary}</div>
                {lines.secondary && (
                  <div className="text-xs text-[#A1A1AA]">{lines.secondary}</div>
                )}
                <p className="text-xs text-[#A1A1AA] mt-1 leading-relaxed">{meal.suggestion}</p>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {/* 5 Personalised Tips */}
      {plan && (
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5">
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb className="w-4 h-4 text-[#F97316]" />
          <h3 className="text-base font-bold text-white">Coaching Tips for You</h3>
        </div>
        <ul className="space-y-2.5">
          {plan.tips.slice(0, 5).map((tip, i) => (
            <li key={i} className="flex items-start gap-2.5 text-xs text-white/90 leading-relaxed">
              <span className="text-[#22C55E] font-bold tabular-nums">{i + 1}.</span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>
      )}

      <p className="text-center text-xs text-[#A1A1AA] px-2 pb-2">
        Not medical advice. Consult a doctor if you have a health condition.
      </p>

      {/* Exercise Detail Bottom Sheet */}
      {(() => {
        if (previewExerciseId) {
          const previewCatalog = resolveClosestExercise(previewExerciseId, previewExerciseId);
          return (
            <ExerciseDetailModal
              title={previewCatalog.name}
              catalogId={previewCatalog.id}
              animationId={previewCatalog.id}
              description={previewCatalog.tip}
              onSelectExercise={(targetId) => {
                if (selectedExercise) {
                  const activeDay = activeWorkouts.find(
                    (d) => d.dayNumber === selectedExercise.dayNumber
                  );
                  if (activeDay) {
                    const dayExercises = getEffectiveExercises(activeDay);
                    const matchIdx = dayExercises.findIndex(
                      (ex) => resolveClosestExercise(ex.id, ex.name, activeDay.focus).id === targetId
                    );
                    if (matchIdx >= 0) {
                      setPreviewExerciseId(null);
                      setSelectedExercise({ dayNumber: activeDay.dayNumber, index: matchIdx });
                      return;
                    }
                  }
                }
                setPreviewExerciseId(targetId);
              }}
              onClose={() => setPreviewExerciseId(null)}
            />
          );
        }

        if (!selectedExercise) return null;
        const activeDay = activeWorkouts.find(
          (d) => d.dayNumber === selectedExercise.dayNumber
        );
        if (!activeDay) return null;
        const dayExercises = getEffectiveExercises(activeDay);
        const currentEx = dayExercises[selectedExercise.index];
        if (!currentEx) return null;
        const catalog = resolveClosestExercise(currentEx.id, currentEx.name, activeDay.focus);
        const animationId = resolveExerciseAnimationId(
          currentEx.id,
          currentEx.name,
          activeDay.focus
        );

        return (
          <ExerciseDetailModal
            title={currentEx.name}
            catalogId={catalog.id}
            animationId={animationId}
            description={currentEx.formTip || catalog.tip}
            sets={currentEx.sets}
            reps={currentEx.reps}
            restSeconds={currentEx.restSeconds}
            currentIndex={selectedExercise.index + 1}
            totalCount={dayExercises.length}
            onPrev={
              selectedExercise.index > 0
                ? () =>
                    setSelectedExercise({
                      dayNumber: activeDay.dayNumber,
                      index: selectedExercise.index - 1,
                    })
                : undefined
            }
            onNext={
              selectedExercise.index < dayExercises.length - 1
                ? () =>
                    setSelectedExercise({
                      dayNumber: activeDay.dayNumber,
                      index: selectedExercise.index + 1,
                    })
                : undefined
            }
            onReplace={() => {
              const targetIdx = selectedExercise.index;
              setSelectedExercise(null);
              setSwapTarget({
                dayNumber: activeDay.dayNumber,
                exerciseIndex: targetIdx,
                exercise: currentEx,
                catalog,
                section: getExerciseSection(currentEx),
              });
            }}
            onUpdateTarget={(nextReps) => {
              const next = [...dayExercises];
              if (!next[selectedExercise.index]) return;
              next[selectedExercise.index] = {
                ...next[selectedExercise.index],
                reps: nextReps,
              };
              setDayOverrides((prev) => ({ ...prev, [overrideKey(activeDay.dayNumber)]: next }));
            }}
            onSelectExercise={(targetId) => {
              const matchIdx = dayExercises.findIndex(
                (ex) => resolveClosestExercise(ex.id, ex.name, activeDay.focus).id === targetId
              );
              if (matchIdx >= 0) {
                setSelectedExercise({ dayNumber: activeDay.dayNumber, index: matchIdx });
              } else {
                setPreviewExerciseId(targetId);
              }
            }}
            onClose={() => setSelectedExercise(null)}
          />
        );
      })()}

      {/* Quick Swap Exercise Bottom Sheet */}
      {swapTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setSwapTarget(null)}
        >
          <div
            className="w-full max-w-[430px] rounded-t-[24px] bg-[#0D0D0D] border-t border-x border-[#222222] p-5 pb-7 max-h-[82vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#22C55E]">
                  Swap ·{' '}
                  {swapTarget.section === 'cooldown'
                    ? 'Cool Down Stretch'
                    : swapTarget.section === 'warmup'
                      ? 'Warm Up'
                      : `${swapTarget.catalog.category} group`}
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  Replace {swapTarget.exercise.name}
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Targets:{' '}
                  {swapTarget.section === 'cooldown'
                    ? 'Flexibility & recovery'
                    : swapTarget.section === 'warmup'
                      ? 'Mobility & warm-up'
                      : swapTarget.catalog.muscles}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwapTarget(null)}
                aria-label="Close swap options"
                className="min-h-[44px] min-w-[44px] rounded-2xl bg-[#161616] border border-[#222222] flex items-center justify-center text-[#A1A1AA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              {swapAlternatives.sameGroup.map((candidate) => (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => handleSwapExercise(candidate)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-[#141414] border border-[#222222] hover:border-[#22C55E]/50 active:scale-[0.99] transition-all text-left"
                >
                  <div className="w-12 h-12 shrink-0 rounded-xl overflow-hidden bg-[#121417]">
                    <ExerciseGif id={candidate.id} className="w-full h-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-white truncate">
                      {candidate.name}
                    </div>
                    <div className="text-xs text-[#A1A1AA] truncate mt-0.5">
                      {candidate.muscles}
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-[#22C55E] px-2.5 py-1 rounded-lg bg-[#22C55E]/10">
                    Swap
                  </span>
                </button>
              ))}
            </div>

            {swapAlternatives.extra.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] px-1">
                  More options
                </div>
                {swapAlternatives.extra.map((candidate) => (
                  <button
                    key={candidate.id}
                    type="button"
                    onClick={() => handleSwapExercise(candidate)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-[#141414] border border-[#222222] hover:border-[#22C55E]/50 active:scale-[0.99] transition-all text-left"
                  >
                    <div className="w-12 h-12 shrink-0 rounded-xl overflow-hidden bg-[#121417]">
                      <ExerciseGif id={candidate.id} className="w-full h-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-white truncate">
                        {candidate.name}
                      </div>
                      <div className="text-xs text-[#A1A1AA] truncate mt-0.5">
                        {candidate.category} · {candidate.muscles}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-[#22C55E] px-2.5 py-1 rounded-lg bg-[#22C55E]/10">
                      Swap
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
