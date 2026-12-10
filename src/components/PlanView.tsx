import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Play,
  RefreshCw,
  Edit3,
  AlertCircle,
  Loader2,
  Utensils,
  Lightbulb,
  X,
  Download,
} from 'lucide-react';
import { FitnessPlan, FoodNameDisplayMode, PlanExercise, WorkoutDayPlan } from '../types';
import { ExerciseCatalogItem, resolveClosestExercise } from '../data/exerciseCatalog';
import { getFoodDisplayLines } from '../data/foods';
import { ExerciseGif } from './ExerciseGif';
import { downloadExerciseGif } from '../utils/exerciseGif';
import { MuscleMap } from './MuscleMap';

interface PlanViewProps {
  plan: FitnessPlan | null;
  loading: boolean;
  error: string | null;
  foodNameDisplay?: FoodNameDisplayMode;
  onRegeneratePlan: () => Promise<void>;
  onEditAnswers: () => void;
  onStartWorkout: (day: WorkoutDayPlan) => void;
}

interface SelectedExerciseSheet {
  exercise: PlanExercise;
  catalog: ExerciseCatalogItem;
}

export const PlanView: React.FC<PlanViewProps> = ({
  plan,
  loading,
  error,
  foodNameDisplay = 'both',
  onRegeneratePlan,
  onEditAnswers,
  onStartWorkout,
}) => {
  const [expandedDay, setExpandedDay] = useState<number>(1);
  const [regenerating, setRegenerating] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<SelectedExerciseSheet | null>(null);

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      await onRegeneratePlan();
    } finally {
      setRegenerating(false);
    }
  };

  if (loading && !plan) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#22C55E]" />
        <p className="mt-3 text-sm text-[#A1A1AA]">Loading your personalized plan...</p>
      </div>
    );
  }

  if (!plan) {
    return (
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
    );
  }

  const { targets } = plan;

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-3.5 flex items-start gap-2.5 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Top Targets Summary Card */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5">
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

      {/* Day-by-Day Workout Schedule */}
      <div className="space-y-2.5">
        <h3 className="text-base font-bold text-white px-1">Weekly Workout Schedule</h3>
        {plan.weeklyWorkouts.map((day) => {
          const isOpen = expandedDay === day.dayNumber;
          return (
            <div
              key={day.dayNumber}
              className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedDay(isOpen ? -1 : day.dayNumber)}
                className="w-full min-h-[60px] px-4 py-3.5 flex items-center justify-between gap-3 text-left"
              >
                <div>
                  <div className="text-xs text-[#22C55E] font-semibold">
                    Day {day.dayNumber} · {day.exercises.length} exercises
                  </div>
                  <div className="text-sm font-bold text-white mt-0.5">{day.title}</div>
                  <div className="text-xs text-[#A1A1AA] mt-0.5">{day.focus}</div>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-5 h-5 text-[#A1A1AA] shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[#A1A1AA] shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="px-4 pb-4 pt-1 border-t border-[#222222] space-y-3">
                  {day.warmup?.length > 0 && (
                    <div className="pt-2">
                      <div className="text-xs font-semibold text-[#A1A1AA]">Warm-up</div>
                      <p className="text-xs text-white/90 mt-1">{day.warmup.join(' · ')}</p>
                    </div>
                  )}

                  <div className="divide-y divide-[#222222]">
                    {day.exercises.map((ex, idx) => {
                      const catalog = resolveClosestExercise(ex.id, ex.name, day.focus);
                      return (
                        <button
                          key={`${catalog.id}-${ex.name}-${idx}`}
                          type="button"
                          onClick={() => setSelectedExercise({ exercise: ex, catalog })}
                          className="w-full py-2.5 flex items-center gap-3 text-left active:bg-[#161616] transition-colors rounded-xl"
                        >
                          <div className="w-16 shrink-0 rounded-xl overflow-hidden border border-[#222222]">
                            <ExerciseGif id={catalog.id} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-white truncate">
                                {ex.name}
                              </span>
                              <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                            </div>
                            <div className="text-xs font-semibold tabular-nums text-[#22C55E] mt-0.5">
                              {ex.sets} × {ex.reps} · {ex.restSeconds}s rest
                            </div>
                            <p className="text-xs text-[#A1A1AA] mt-1 line-clamp-2">
                              {ex.formTip || catalog.tip}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {day.cooldown?.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-[#A1A1AA]">Cool-down</div>
                      <p className="text-xs text-white/90 mt-1">{day.cooldown.join(' · ')}</p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onStartWorkout(day)}
                    className="w-full min-h-[48px] rounded-2xl bg-[#22C55E] text-black font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                  >
                    <Play className="w-4 h-4 fill-black" />
                    <span>Start Day {day.dayNumber} Workout</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Daily Meal Structure */}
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
            const lines = getFoodDisplayLines(meal.nameBn, meal.title, foodNameDisplay);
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

      {/* 5 Personalised Tips */}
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

      <p className="text-center text-xs text-[#A1A1AA] px-2 pb-2">
        Not medical advice. Consult a doctor if you have a health condition.
      </p>

      {/* Exercise Detail Bottom Sheet */}
      {selectedExercise && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setSelectedExercise(null)}
        >
          <div
            className="w-full max-w-[430px] rounded-t-[24px] bg-[#0D0D0D] border-t border-x border-[#222222] p-5 pb-7 max-h-[88vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#22C55E]">
                  {selectedExercise.catalog.category} · {selectedExercise.catalog.muscles}
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {selectedExercise.exercise.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExercise(null)}
                aria-label="Close exercise details"
                className="min-h-[44px] min-w-[44px] rounded-2xl bg-[#161616] border border-[#222222] flex items-center justify-center text-[#A1A1AA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-w-[260px] mx-auto">
              <ExerciseGif id={selectedExercise.catalog.id} showBadge />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3 text-center">
                <div className="text-[11px] text-[#A1A1AA]">Sets</div>
                <div className="mt-1 text-base font-bold tabular-nums text-white">
                  {selectedExercise.exercise.sets}
                </div>
              </div>
              <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3 text-center">
                <div className="text-[11px] text-[#A1A1AA]">Reps</div>
                <div className="mt-1 text-base font-bold tabular-nums text-[#22C55E]">
                  {selectedExercise.exercise.reps}
                </div>
              </div>
              <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3 text-center">
                <div className="text-[11px] text-[#A1A1AA]">Rest</div>
                <div className="mt-1 text-base font-bold tabular-nums text-white">
                  {selectedExercise.exercise.restSeconds}s
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3.5">
              <div className="text-xs font-semibold text-[#22C55E]">Form Tip</div>
              <p className="text-xs text-white/90 mt-1 leading-relaxed">
                {selectedExercise.exercise.formTip || selectedExercise.catalog.tip}
              </p>
            </div>

            <MuscleMap exerciseId={selectedExercise.catalog.id} />

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => downloadExerciseGif(selectedExercise.catalog.id)}
                className="min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <Download className="w-4 h-4 text-[#22C55E]" />
                <span>Save GIF</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedExercise(null)}
                className="min-h-[48px] rounded-2xl bg-[#22C55E] text-black font-semibold text-sm active:scale-[0.98]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
