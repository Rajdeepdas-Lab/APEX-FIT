import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Loader2,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { CustomWorkoutItem, WorkoutDayPlan } from '../types';
import { EXERCISE_CATALOG } from '../data/exerciseCatalog';
import { EXERCISES } from './ExerciseFigure';
import { ExerciseGif } from './ExerciseGif';
import { MuscleMap } from './MuscleMap';

interface CustomPlanSectionProps {
  items: CustomWorkoutItem[];
  loading: boolean;
  onSaveItem: (
    item: Omit<CustomWorkoutItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onReorderItem: (id: string, direction: 'up' | 'down') => Promise<void>;
  onStartCustomPlan: (day: WorkoutDayPlan) => void;
}

const WEEKDAYS = [
  { idx: 1, label: 'Mon' },
  { idx: 2, label: 'Tue' },
  { idx: 3, label: 'Wed' },
  { idx: 4, label: 'Thu' },
  { idx: 5, label: 'Fri' },
  { idx: 6, label: 'Sat' },
  { idx: 0, label: 'Sun' },
];

export const CustomPlanSection: React.FC<CustomPlanSectionProps> = ({
  items,
  loading,
  onSaveItem,
  onDeleteItem,
  onReorderItem,
  onStartCustomPlan,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [exerciseId, setExerciseId] = useState<string>(EXERCISES[0]?.id || 'push-up');
  const [days, setDays] = useState<number[]>([1, 3, 5]);
  const [sets, setSets] = useState<number>(3);
  const [reps, setReps] = useState<string>('12');
  const [restSeconds, setRestSeconds] = useState<number>(45);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detailExerciseId, setDetailExerciseId] = useState<string | null>(null);

  const openAddModal = () => {
    setEditingId(undefined);
    setExerciseId(EXERCISES[0]?.id || 'push-up');
    setDays([1, 3, 5]);
    setSets(3);
    setReps('12');
    setRestSeconds(45);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: CustomWorkoutItem) => {
    setEditingId(item.id);
    setExerciseId(item.exerciseId);
    setDays(item.days.length > 0 ? item.days : [1, 3, 5]);
    setSets(item.sets);
    setReps(item.reps);
    setRestSeconds(item.restSeconds);
    setError(null);
    setModalOpen(true);
  };

  const toggleDay = (d: number) => {
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (days.length === 0) {
      setError('Pick at least one day of the week.');
      return;
    }
    const ex = EXERCISE_CATALOG.find((c) => c.id === exerciseId) || EXERCISE_CATALOG[0];
    setSaving(true);
    try {
      await onSaveItem({
        id: editingId,
        exerciseId: ex.id,
        name: ex.name,
        days,
        sets: Math.max(1, Math.min(20, Number(sets) || 3)),
        reps: reps.trim() || '12',
        restSeconds: Math.max(0, Math.min(600, Number(restSeconds) || 45)),
        order: editingId
          ? items.find((i) => i.id === editingId)?.order ?? items.length
          : items.length,
      });
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save workout.');
    } finally {
      setSaving(false);
    }
  };

  const handleStartPlan = () => {
    if (items.length === 0) return;
    const dayPlan: WorkoutDayPlan = {
      dayNumber: 1,
      title: 'My Custom Plan',
      focus: 'Custom Selection',
      warmup: ['2 min arm circles & torso twists', '1 min brisk march in place'],
      exercises: items.map((item) => {
        const cat = EXERCISE_CATALOG.find((c) => c.id === item.exerciseId);
        return {
          id: item.exerciseId,
          name: item.name,
          sets: item.sets,
          reps: item.reps,
          restSeconds: item.restSeconds,
          formTip: cat?.tip || 'Move with steady control.',
        };
      }),
      cooldown: ['30s deep breathing', 'Light quad & shoulder stretch'],
    };
    onStartCustomPlan(dayPlan);
  };

  const formatDays = (dayNums: number[]) =>
    WEEKDAYS.filter((w) => dayNums.includes(w.idx))
      .map((w) => w.label)
      .join(' · ');

  return (
    <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-white">My Custom Plan</h3>
          <p className="text-[11px] text-[#A1A1AA]">
            Build your own routine from the exercise library
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="min-h-[40px] px-3 rounded-xl bg-[#22C55E] text-black font-bold text-xs flex items-center gap-1 shrink-0 active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add workout</span>
        </button>
      </div>

      {loading ? (
        <div className="py-5 flex justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-[#22C55E]" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-[#161616] border border-[#222222] p-4 text-center">
          <p className="text-xs text-[#A1A1AA]">
            No custom workouts yet. Tap &quot;Add workout&quot; to pick exercises, sets, and rest days.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-2xl bg-[#161616] border border-[#222222] p-3 flex items-center gap-3"
            >
              <button
                type="button"
                onClick={() => setDetailExerciseId(item.exerciseId)}
                className="w-14 shrink-0 rounded-xl overflow-hidden border border-[#222222]"
                aria-label={`Inspect ${item.name} muscles`}
              >
                <ExerciseGif id={item.exerciseId} />
              </button>

              <div
                className="min-w-0 flex-1 cursor-pointer"
                onClick={() => setDetailExerciseId(item.exerciseId)}
              >
                <div className="text-xs font-bold text-white truncate">{item.name}</div>
                <div className="text-[11px] font-semibold text-[#22C55E] tabular-nums mt-0.5">
                  {item.sets} sets × {item.reps} · {item.restSeconds}s rest
                </div>
                <div className="text-[10px] text-[#A1A1AA] mt-0.5 truncate">
                  {formatDays(item.days)}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => onReorderItem(item.id, 'up')}
                  className="min-h-[36px] min-w-[32px] rounded-lg bg-[#0D0D0D] border border-[#222222] flex items-center justify-center text-[#A1A1AA] disabled:opacity-30"
                  aria-label="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => onReorderItem(item.id, 'down')}
                  className="min-h-[36px] min-w-[32px] rounded-lg bg-[#0D0D0D] border border-[#222222] flex items-center justify-center text-[#A1A1AA] disabled:opacity-30"
                  aria-label="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="min-h-[36px] min-w-[32px] rounded-lg bg-[#0D0D0D] border border-[#222222] flex items-center justify-center text-white"
                  aria-label="Edit workout"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteItem(item.id)}
                  className="min-h-[36px] min-w-[32px] rounded-lg bg-[#0D0D0D] border border-[#222222] flex items-center justify-center text-red-400"
                  aria-label="Delete workout"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={handleStartPlan}
            className="w-full min-h-[46px] rounded-2xl bg-[#161616] border border-[#22C55E]/40 text-[#22C55E] font-semibold text-xs flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <Play className="w-3.5 h-3.5 fill-[#22C55E]" />
            <span>Start My Custom Plan</span>
          </button>
        </div>
      )}

      {/* Add / Edit Workout Bottom Sheet */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#0D0D0D] border border-[#222222] p-5 max-h-[88vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingId ? 'Edit Custom Workout' : 'Add Custom Workout'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <div>
              <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                Exercise
              </label>
              <select
                value={exerciseId}
                onChange={(e) => setExerciseId(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-sm text-white focus:outline-none focus:border-[#22C55E]"
              >
                {EXERCISE_CATALOG.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({ex.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="text-xs font-semibold text-[#A1A1AA] mb-1.5">Days</div>
              <div className="grid grid-cols-7 gap-1">
                {WEEKDAYS.map((w) => {
                  const active = days.includes(w.idx);
                  return (
                    <button
                      key={w.idx}
                      type="button"
                      onClick={() => toggleDay(w.idx)}
                      className={`min-h-[40px] rounded-xl text-[11px] font-semibold border ${
                        active
                          ? 'bg-[#22C55E] border-[#22C55E] text-black'
                          : 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                      }`}
                    >
                      {w.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] text-[#A1A1AA] mb-1">Sets</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={sets}
                  onChange={(e) => setSets(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-sm tabular-nums text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A1A1AA] mb-1">Reps / Time</label>
                <input
                  type="text"
                  value={reps}
                  onChange={(e) => setReps(e.target.value)}
                  placeholder="12 or 30s"
                  className="w-full min-h-[44px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A1A1AA] mb-1">Rest (sec)</label>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={restSeconds}
                  onChange={(e) => setRestSeconds(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-sm tabular-nums text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[50px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingId ? 'Save Changes' : 'Add to My Plan'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Muscle Map Preview Sheet when tapping custom item */}
      {detailExerciseId && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setDetailExerciseId(null)}
        >
          <div
            className="w-full max-w-[430px] rounded-t-[24px] bg-[#0D0D0D] border-t border-x border-[#222222] p-5 pb-7 max-h-[88vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-white">
                {EXERCISE_CATALOG.find((c) => c.id === detailExerciseId)?.name || 'Exercise'}
              </h3>
              <button
                type="button"
                onClick={() => setDetailExerciseId(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-w-[220px] mx-auto">
              <ExerciseGif id={detailExerciseId} showBadge />
            </div>
            <MuscleMap exerciseId={detailExerciseId} />
          </div>
        </div>
      )}
    </div>
  );
};
