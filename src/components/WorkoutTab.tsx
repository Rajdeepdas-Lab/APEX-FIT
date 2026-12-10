import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Dumbbell,
  History,
  Play,
  SkipForward,
  Timer,
  Volume2,
  Loader2,
  AlertCircle,
  Download,
  X,
} from 'lucide-react';
import {
  FitnessPlan,
  FoodNameDisplayMode,
  WorkoutDayPlan,
  WorkoutSessionRecord,
} from '../types';
import { getTodayDateKey } from '../utils/calculations';
import {
  EXERCISE_CATEGORY_FILTERS,
  ExerciseCategoryFilter,
  resolveClosestExercise,
} from '../data/exerciseCatalog';
import { Exercise, EXERCISES } from './ExerciseFigure';
import { ExerciseGif } from './ExerciseGif';
import { downloadExerciseGif } from '../utils/exerciseGif';
import { PlanView } from './PlanView';
import { MuscleMap } from './MuscleMap';

interface WorkoutTabProps {
  plan: FitnessPlan | null;
  planLoading: boolean;
  planError: string | null;
  history: WorkoutSessionRecord[];
  historyLoading: boolean;
  activeSessionDay: WorkoutDayPlan | null;
  foodNameDisplay?: FoodNameDisplayMode;
  onSelectSessionDay: (day: WorkoutDayPlan | null) => void;
  onFinishWorkout: (record: Omit<WorkoutSessionRecord, 'id' | 'ownerId' | 'completedAt'>) => Promise<void>;
  onRegeneratePlan: () => Promise<void>;
  onEditAnswers: () => void;
}

function playBeepAndVibrate() {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([180, 80, 180]);
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch {
    // Ignore audio restrictions
  }
}

export const WorkoutTab: React.FC<WorkoutTabProps> = ({
  plan,
  planLoading,
  planError,
  history,
  historyLoading,
  activeSessionDay,
  foodNameDisplay = 'both',
  onSelectSessionDay,
  onFinishWorkout,
  onRegeneratePlan,
  onEditAnswers,
}) => {
  const [subTab, setSubTab] = useState<'plan' | 'mode' | 'library' | 'history'>(
    activeSessionDay ? 'mode' : 'plan'
  );
  const [libraryFilter, setLibraryFilter] = useState<ExerciseCategoryFilter>('All');
  const [selectedLibraryEx, setSelectedLibraryEx] = useState<Exercise | null>(null);
  const [showModeMuscles, setShowModeMuscles] = useState(false);
  const [exerciseIdx, setExerciseIdx] = useState(0);
  const [completedSetsByEx, setCompletedSetsByEx] = useState<Record<number, number>>({});
  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(0);
  const [isResting, setIsResting] = useState(false);
  const [sessionStartMs, setSessionStartMs] = useState<number>(Date.now());
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (activeSessionDay) {
      setSubTab('mode');
      setExerciseIdx(0);
      setCompletedSetsByEx({});
      setIsResting(false);
      setRestSecondsLeft(0);
      setSessionStartMs(Date.now());
      setFinishError(null);
    }
  }, [activeSessionDay]);

  const currentExercise = activeSessionDay?.exercises[exerciseIdx];
  const nextExercise =
    activeSessionDay && exerciseIdx + 1 < activeSessionDay.exercises.length
      ? activeSessionDay.exercises[exerciseIdx + 1]
      : undefined;
  const currentSetsDone = completedSetsByEx[exerciseIdx] || 0;
  const totalExercises = activeSessionDay?.exercises.length || 0;

  useEffect(() => {
    if (!isResting) return;
    if (restSecondsLeft <= 0) {
      setIsResting(false);
      playBeepAndVibrate();
      if (
        currentExercise &&
        (completedSetsByEx[exerciseIdx] || 0) >= currentExercise.sets &&
        exerciseIdx + 1 < totalExercises
      ) {
        setExerciseIdx((idx) => idx + 1);
      }
      return;
    }
    timerRef.current = window.setTimeout(() => {
      setRestSecondsLeft((s) => s - 1);
    }, 1000);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [isResting, restSecondsLeft, currentExercise, completedSetsByEx, exerciseIdx, totalExercises]);

  const filteredExercises = useMemo(() => {
    if (libraryFilter === 'All') return EXERCISES;
    return EXERCISES.filter((ex) => ex.category === libraryFilter);
  }, [libraryFilter]);

  const startDaySession = (day: WorkoutDayPlan) => {
    onSelectSessionDay(day);
  };

  const handleCompleteSet = () => {
    if (!activeSessionDay || !currentExercise) return;
    const doneCount = completedSetsByEx[exerciseIdx] || 0;
    if (doneCount < currentExercise.sets) {
      const nextCount = doneCount + 1;
      setCompletedSetsByEx((prev) => ({ ...prev, [exerciseIdx]: nextCount }));
      if (currentExercise.restSeconds > 0) {
        setRestSecondsLeft(currentExercise.restSeconds);
        setIsResting(true);
      } else if (nextCount >= currentExercise.sets && exerciseIdx + 1 < totalExercises) {
        setExerciseIdx((idx) => idx + 1);
      }
    }
  };

  const handleSkipRest = () => {
    setIsResting(false);
    setRestSecondsLeft(0);
    if (
      currentExercise &&
      currentSetsDone >= currentExercise.sets &&
      exerciseIdx + 1 < totalExercises
    ) {
      setExerciseIdx((idx) => idx + 1);
    }
  };

  const handleFinishSession = async () => {
    if (!activeSessionDay) return;
    setFinishing(true);
    setFinishError(null);
    try {
      const totalSets = Object.values(completedSetsByEx).reduce((sum, n) => sum + n, 0);
      const exDone = Object.values(completedSetsByEx).filter((n) => n > 0).length;
      const elapsedMinutes = Math.max(1, Math.round((Date.now() - sessionStartMs) / 60000));

      await onFinishWorkout({
        dayTitle: activeSessionDay.title,
        date: getTodayDateKey(),
        durationMinutes: elapsedMinutes,
        exercisesCompleted: exDone || 1,
        totalSetsCompleted: totalSets || 1,
        notes: `${activeSessionDay.focus}`,
      });

      onSelectSessionDay(null);
      setSubTab('history');
    } catch (err) {
      setFinishError(err instanceof Error ? err.message : 'Could not save workout session.');
    } finally {
      setFinishing(false);
    }
  };

  const currentResolved = currentExercise
    ? resolveClosestExercise(currentExercise.id, currentExercise.name, activeSessionDay?.focus)
    : undefined;
  const nextResolved = nextExercise
    ? resolveClosestExercise(nextExercise.id, nextExercise.name, activeSessionDay?.focus)
    : undefined;

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-2xl font-bold text-white">Workout</h1>
      </div>

      {/* Segmented Switcher */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#0D0D0D] border border-[#222222]">
        {[
          { id: 'plan', label: 'Plan' },
          { id: 'mode', label: 'Workout' },
          { id: 'library', label: 'Library' },
          { id: 'history', label: 'History' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id as 'plan' | 'mode' | 'library' | 'history')}
            className={`min-h-[42px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === tab.id ? 'bg-[#22C55E] text-black' : 'text-[#A1A1AA]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'plan' && (
        <PlanView
          plan={plan}
          loading={planLoading}
          error={planError}
          foodNameDisplay={foodNameDisplay}
          onRegeneratePlan={onRegeneratePlan}
          onEditAnswers={onEditAnswers}
          onStartWorkout={startDaySession}
        />
      )}

      {subTab === 'mode' && (
        <div className="space-y-4">
          {!activeSessionDay ? (
            <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5">
              <div className="flex items-center gap-2.5 mb-3">
                <Dumbbell className="w-5 h-5 text-[#22C55E]" />
                <h2 className="text-base font-bold text-white">Choose a workout to start</h2>
              </div>
              {plan && plan.weeklyWorkouts.length > 0 ? (
                <div className="space-y-2.5">
                  {plan.weeklyWorkouts.map((day) => (
                    <button
                      key={day.dayNumber}
                      type="button"
                      onClick={() => startDaySession(day)}
                      className="w-full min-h-[58px] rounded-2xl bg-[#161616] border border-[#222222] px-4 py-3 flex items-center justify-between gap-3 text-left active:scale-[0.98] transition-transform"
                    >
                      <div>
                        <div className="text-xs text-[#22C55E] font-semibold">
                          Day {day.dayNumber}
                        </div>
                        <div className="text-sm font-bold text-white">{day.title}</div>
                      </div>
                      <Play className="w-4 h-4 text-[#22C55E] shrink-0 fill-[#22C55E]" />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#A1A1AA]">
                  Your workout plan is empty. Open &quot;Plan&quot; to generate one first.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {finishError && (
                <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{finishError}</span>
                </div>
              )}

              {/* Session Header */}
              <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#22C55E] tabular-nums">
                    Exercise {exerciseIdx + 1} of {totalExercises}
                  </div>
                  <div className="text-sm font-bold text-white mt-0.5">
                    {activeSessionDay.title}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectSessionDay(null)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#161616] border border-[#222222] text-xs text-[#A1A1AA]"
                >
                  Exit
                </button>
              </div>

              {/* Active Exercise Card */}
              {currentExercise && currentResolved && (
                <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-5">
                  {/* Top Visual: During rest show Next up exercise figure when available, else active exercise figure */}
                  {isResting && nextExercise && nextResolved ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#22C55E]">
                          Next up
                        </span>
                        <span className="text-xs text-[#A1A1AA] tabular-nums">
                          {nextExercise.sets} sets × {nextExercise.reps}
                        </span>
                      </div>
                      <div className="max-w-[260px] mx-auto">
                        <ExerciseGif id={nextResolved.id} showBadge />
                      </div>
                      <div className="text-center">
                        <div className="text-base font-bold text-white">{nextExercise.name}</div>
                        <p className="text-xs text-[#A1A1AA] mt-0.5">
                          {nextExercise.formTip || nextResolved.tip}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="max-w-[260px] mx-auto">
                        <ExerciseGif id={currentResolved.id} showBadge />
                      </div>
                      <div className="text-center">
                        <h2 className="text-xl font-bold text-white">{currentExercise.name}</h2>
                        <div className="mt-1 flex items-center justify-center gap-3 text-sm tabular-nums text-[#A1A1AA]">
                          <span>
                            Target:{' '}
                            <strong className="text-white">
                              {currentExercise.sets} sets × {currentExercise.reps}
                            </strong>
                          </span>
                          <span>·</span>
                          <span>Rest: {currentExercise.restSeconds}s</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Set Progress Circles */}
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#A1A1AA] mb-2.5">
                      <span>Set Counter</span>
                      <span className="tabular-nums font-semibold text-white">
                        {currentSetsDone} / {currentExercise.sets} completed
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {Array.from({ length: currentExercise.sets }).map((_, i) => {
                        const done = i < currentSetsDone;
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() =>
                              setCompletedSetsByEx((prev) => ({
                                ...prev,
                                [exerciseIdx]: done ? i : i + 1,
                              }))
                            }
                            className={`min-h-[46px] min-w-[46px] px-3 rounded-xl border font-bold text-sm tabular-nums transition-colors ${
                              done
                                ? 'bg-[#22C55E] border-[#22C55E] text-black'
                                : 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                            }`}
                          >
                            {i + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Form Tip & Collapsible Muscles Worked */}
                  {!isResting && (
                    <div className="space-y-2.5">
                      <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3.5">
                        <div className="text-xs font-semibold text-[#22C55E]">Form Tip</div>
                        <p className="text-xs text-white/90 mt-1 leading-relaxed">
                          {currentExercise.formTip || currentResolved.tip}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-[#161616] border border-[#222222] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setShowModeMuscles((v) => !v)}
                          className="w-full min-h-[44px] px-3.5 flex items-center justify-between text-xs font-semibold text-white"
                        >
                          <span className="text-[#22C55E]">Muscles worked</span>
                          {showModeMuscles ? (
                            <ChevronUp className="w-4 h-4 text-[#A1A1AA]" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[#A1A1AA]" />
                          )}
                        </button>
                        {showModeMuscles && (
                          <div className="p-2 pt-0">
                            <MuscleMap exerciseId={currentResolved.id} compact />
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Rest Timer */}
                  {isResting ? (
                    <div className="rounded-2xl bg-[#161616] border border-[#22C55E]/40 p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Timer className="w-6 h-6 text-[#22C55E]" />
                        <div>
                          <div className="text-xs text-[#A1A1AA] flex items-center gap-1.5">
                            <span>Rest timer</span>
                            <Volume2 className="w-3.5 h-3.5 text-[#22C55E]" />
                          </div>
                          <div className="text-2xl font-bold tabular-nums text-white">
                            {restSecondsLeft}s
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setRestSecondsLeft((s) => s + 15)}
                          className="min-h-[44px] px-3 rounded-xl bg-[#0D0D0D] border border-[#222222] text-xs font-semibold text-white"
                        >
                          +15s
                        </button>
                        <button
                          type="button"
                          onClick={handleSkipRest}
                          className="min-h-[44px] px-3 rounded-xl bg-[#22C55E] text-black text-xs font-semibold flex items-center gap-1"
                        >
                          <SkipForward className="w-3.5 h-3.5" />
                          <span>Skip</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleCompleteSet}
                      disabled={currentSetsDone >= currentExercise.sets}
                      className="w-full min-h-[52px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-40"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      <span>
                        {currentSetsDone >= currentExercise.sets
                          ? 'All sets done for this exercise'
                          : `Complete Set ${currentSetsDone + 1} & Start Rest`}
                      </span>
                    </button>
                  )}

                  {/* Prev / Next Navigation */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsResting(false);
                        setExerciseIdx((i) => Math.max(0, i - 1));
                      }}
                      disabled={exerciseIdx === 0}
                      className="min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-sm flex items-center justify-center gap-1.5 disabled:opacity-35"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Previous</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsResting(false);
                        setExerciseIdx((i) => Math.min(totalExercises - 1, i + 1));
                      }}
                      disabled={exerciseIdx >= totalExercises - 1}
                      className="min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-sm flex items-center justify-center gap-1.5 disabled:opacity-35"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Finish Workout CTA */}
              <button
                type="button"
                onClick={handleFinishSession}
                disabled={finishing}
                className="w-full min-h-[54px] rounded-2xl bg-white text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
              >
                {finishing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving workout...</span>
                  </>
                ) : (
                  <span>Finish workout</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {subTab === 'library' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {EXERCISE_CATEGORY_FILTERS.map((cat) => {
              const active = libraryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setLibraryFilter(cat)}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[#22C55E] border-[#22C55E] text-black'
                      : 'bg-[#0D0D0D] border-[#222222] text-[#A1A1AA]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="text-xs text-[#A1A1AA] px-1 tabular-nums">
            Showing {filteredExercises.length} of {EXERCISES.length} animated exercises
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredExercises.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedLibraryEx(ex)}
                className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-3.5 flex flex-col gap-2.5 text-left active:scale-[0.99] transition-transform"
              >
                <ExerciseGif id={ex.id} showBadge />
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">{ex.name}</h3>
                    <span className="text-[11px] font-semibold text-[#A1A1AA] shrink-0">
                      {ex.category}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[#22C55E] mt-0.5">{ex.muscles}</div>
                  <p className="text-xs text-[#A1A1AA] mt-1.5 leading-relaxed">{ex.tip}</p>
                </div>
              </button>
            ))}
          </div>

          {selectedLibraryEx && (
            <div
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center"
              onClick={() => setSelectedLibraryEx(null)}
            >
              <div
                className="w-full max-w-[430px] rounded-t-[24px] bg-[#0D0D0D] border-t border-x border-[#222222] p-5 pb-7 max-h-[88vh] overflow-y-auto space-y-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#22C55E]">
                      {selectedLibraryEx.category} · {selectedLibraryEx.muscles}
                    </div>
                    <h3 className="text-lg font-bold text-white mt-0.5">
                      {selectedLibraryEx.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedLibraryEx(null)}
                    aria-label="Close exercise preview"
                    className="min-h-[44px] min-w-[44px] rounded-2xl bg-[#161616] border border-[#222222] flex items-center justify-center text-[#A1A1AA]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="max-w-[260px] mx-auto">
                  <ExerciseGif id={selectedLibraryEx.id} showBadge />
                </div>

                <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3.5">
                  <div className="text-xs font-semibold text-[#22C55E]">Form Tip</div>
                  <p className="text-xs text-white/90 mt-1 leading-relaxed">
                    {selectedLibraryEx.tip}
                  </p>
                </div>

                <MuscleMap exerciseId={selectedLibraryEx.id} />

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => downloadExerciseGif(selectedLibraryEx.id)}
                    className="min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
                  >
                    <Download className="w-4 h-4 text-[#22C55E]" />
                    <span>Save GIF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLibraryEx(null)}
                    className="min-h-[48px] rounded-2xl bg-[#22C55E] text-black font-semibold text-sm active:scale-[0.98]"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'history' && (
        <div className="space-y-3">
          {historyLoading ? (
            <div className="py-12 flex flex-col items-center">
              <Loader2 className="w-7 h-7 animate-spin text-[#22C55E]" />
              <p className="mt-2 text-xs text-[#A1A1AA]">Loading workout history...</p>
            </div>
          ) : history.length === 0 ? (
            <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-8 text-center">
              <History className="w-8 h-8 text-[#A1A1AA] mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">No workouts completed yet</h3>
              <p className="mt-1.5 text-xs text-[#A1A1AA]">
                Start your first session from Today or Plan to build your training log.
              </p>
            </div>
          ) : (
            history.map((session) => (
              <div
                key={session.id}
                className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs text-[#22C55E] font-semibold tabular-nums">
                    {session.date}
                  </div>
                  <div className="text-sm font-bold text-white mt-0.5">{session.dayTitle}</div>
                  <div className="text-xs text-[#A1A1AA] mt-1 tabular-nums">
                    {session.exercisesCompleted} exercises · {session.totalSetsCompleted} sets
                  </div>
                </div>
                <div className="text-right shrink-0 flex items-center gap-1.5 text-xs font-semibold tabular-nums text-white">
                  <Clock className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  <span>{session.durationMinutes} min</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
