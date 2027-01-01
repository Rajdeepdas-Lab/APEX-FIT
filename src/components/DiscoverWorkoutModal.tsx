import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Clock, Dumbbell, Flame, Play, X } from 'lucide-react';
import { DiscoverWorkout, discoverWorkoutToDayPlan } from '../data/discoverWorkouts';
import { WorkoutDayPlan } from '../types';
import { buildFullDayExercises } from '../utils/workoutDayBuilder';
import { resolveExerciseAnimationId } from '../data/exerciseCatalog';
import { ExerciseGif } from './ExerciseGif';
import { ExerciseDetailModal } from './ExerciseDetailModal';

interface DiscoverWorkoutModalProps {
  workout: DiscoverWorkout;
  onClose: () => void;
  onStartWorkout: (day: WorkoutDayPlan) => void;
}

export const DiscoverWorkoutModal: React.FC<DiscoverWorkoutModalProps> = ({
  workout,
  onClose,
  onStartWorkout,
}) => {
  const [selectedExerciseIdx, setSelectedExerciseIdx] = useState<number | null>(null);

  const dayPlan = useMemo(() => discoverWorkoutToDayPlan(workout), [workout]);
  const fullExercises = useMemo(() => buildFullDayExercises(dayPlan), [dayPlan]);

  // Split indices back cleanly into Warm Up / Training / Cool Down sections
  const sections = useMemo(() => {
    const wuCount = workout.warmup.length;
    const trCount = workout.exercises.length;
    return [
      { label: 'Warm Up', start: 0, end: wuCount },
      { label: 'Training', start: wuCount, end: wuCount + trCount },
      { label: 'Cool Down', start: wuCount + trCount, end: fullExercises.length },
    ].filter((s) => s.end > s.start);
  }, [workout.warmup.length, workout.exercises.length, fullExercises.length]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedExerciseIdx === null) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, selectedExerciseIdx]);

  const activeEx = selectedExerciseIdx !== null ? fullExercises[selectedExerciseIdx] : null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-end justify-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={workout.title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] max-h-[92vh] rounded-t-[28px] bg-[#0F1114] border-t border-x border-white/10 flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Cover Header Banner */}
        <div className="relative shrink-0 h-44 w-full overflow-hidden bg-[#121417]">
          <img
            src={workout.coverImage}
            alt={workout.title}
            className="w-full h-full object-cover object-right"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F1114] via-black/45 to-black/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F1114]/90 via-[#0F1114]/35 to-transparent" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close workout preview"
            className="absolute top-4 right-4 h-9 w-9 rounded-full bg-black/60 border border-white/15 text-white flex items-center justify-center active:scale-95 transition-transform"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-4 left-5 right-12 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#22C55E] text-black text-[10px] font-extrabold uppercase tracking-wider">
                {workout.level}
              </span>
              {workout.equipment && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-white text-[10px] font-bold uppercase tracking-wider">
                  <Dumbbell className="w-3 h-3 text-[#22C55E]" />
                  Equipment
                </span>
              )}
            </div>
            <h2 className="text-xl font-extrabold text-white leading-tight">
              {workout.title}
            </h2>
            <div className="flex items-center gap-3 text-xs font-medium text-[#D1D5DB]">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-[#22C55E]" />
                {workout.durationMinutes} min
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Flame className="w-3.5 h-3.5 text-[#22C55E]" />
                {fullExercises.length} moves
              </span>
            </div>
          </div>
        </div>

        {/* Scrollable Exercise List */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {workout.subtitle && (
            <p className="text-xs text-[#9CA3AF] leading-relaxed">{workout.subtitle}</p>
          )}

          {sections.map((section) => {
            const slice = fullExercises.slice(section.start, section.end);
            return (
              <div key={section.label} className="space-y-2.5">
                <div className="flex items-center justify-between px-0.5">
                  <h3 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#22C55E]">
                    {section.label}
                  </h3>
                  <span className="text-[11px] font-semibold text-[#9CA3AF] tabular-nums">
                    {slice.length} {slice.length === 1 ? 'move' : 'moves'}
                  </span>
                </div>

                <div className="space-y-2">
                  {slice.map((item, relIdx) => {
                    const globalIdx = section.start + relIdx;
                    const resolvedAnimId = resolveExerciseAnimationId(item.id, item.name, dayPlan.focus);
                    return (
                      <button
                        key={`${section.label}-${item.id || resolvedAnimId}-${globalIdx}`}
                        type="button"
                        onClick={() => setSelectedExerciseIdx(globalIdx)}
                        className="w-full rounded-2xl bg-[#121417] border border-white/10 hover:border-[#22C55E]/50 p-2.5 flex items-center gap-3 text-left active:scale-[0.99] transition-all"
                      >
                        <div className="w-14 h-14 shrink-0 rounded-xl overflow-hidden bg-[#121417]">
                          <ExerciseGif id={resolvedAnimId} className="w-full h-full" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-white leading-snug line-clamp-1">
                            {item.name}
                          </div>
                          <div className="text-xs text-[#9CA3AF] tabular-nums mt-0.5">
                            {item.reps}
                            {item.sets > 1 ? ` · ${item.sets} sets` : ''}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sticky Bottom CTA */}
        <div className="shrink-0 border-t border-white/10 bg-[#0F1114] px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onStartWorkout(dayPlan);
            }}
            className="w-full h-12 rounded-full bg-[#22C55E] text-black text-sm font-extrabold uppercase tracking-[0.08em] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <Play className="w-4 h-4 fill-black" />
            <span>Start Workout</span>
          </button>
        </div>
      </div>

      {/* Unified Exercise Detail Modal (Video | Muscle | How to do YouTube tab) */}
      {activeEx && selectedExerciseIdx !== null && (() => {
        const activeAnimId = resolveExerciseAnimationId(activeEx.id, activeEx.name, dayPlan.focus);
        return (
          <ExerciseDetailModal
            title={activeEx.name}
            catalogId={activeEx.id || activeAnimId}
            animationId={activeAnimId}
            description={activeEx.formTip}
            sets={activeEx.sets}
            reps={activeEx.reps}
            restSeconds={activeEx.restSeconds}
            currentIndex={selectedExerciseIdx + 1}
            totalCount={fullExercises.length}
            onPrev={
              selectedExerciseIdx > 0
                ? () => setSelectedExerciseIdx(selectedExerciseIdx - 1)
                : undefined
            }
            onNext={
              selectedExerciseIdx < fullExercises.length - 1
                ? () => setSelectedExerciseIdx(selectedExerciseIdx + 1)
                : undefined
            }
            onClose={() => setSelectedExerciseIdx(null)}
          />
        );
      })()}
    </div>
  );
};
