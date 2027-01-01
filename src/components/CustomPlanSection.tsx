import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Edit3,
  Loader2,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CustomWorkoutItem, WorkoutDayPlan } from '../types';
import { CustomSplitExercise, CustomWorkoutSplit } from '../types/muscleDrive';
import { EXERCISE_CATALOG, resolveClosestExercise, resolveExerciseAnimationId } from '../data/exerciseCatalog';
import { EXERCISES } from './ExerciseFigure';
import { ExerciseGif } from './ExerciseGif';
import { ExerciseDetailModal } from './ExerciseDetailModal';

interface CustomPlanSectionProps {
  items: CustomWorkoutItem[];
  loading: boolean;
  onSaveItem: (
    item: Omit<CustomWorkoutItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onReorderItem: (id: string, direction: 'up' | 'down') => Promise<void>;
  onStartCustomPlan: (day: WorkoutDayPlan) => void;
  splits?: CustomWorkoutSplit[];
  onSaveSplit?: (
    split: Omit<CustomWorkoutSplit, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<void>;
  onDeleteSplit?: (splitId: string) => Promise<void>;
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

const SPLIT_NAME_PRESETS = ['Push', 'Pull', 'Legs', 'Upper', 'Core', 'Rest'];

export const CustomPlanSection: React.FC<CustomPlanSectionProps> = ({
  items,
  loading,
  onSaveItem,
  onDeleteItem,
  onReorderItem,
  onStartCustomPlan,
  splits = [],
  onSaveSplit,
  onDeleteSplit,
}) => {
  // Single-exercise legacy custom item modal state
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
  const [detailContext, setDetailContext] = useState<
    | { kind: 'item'; index: number }
    | { kind: 'split'; splitId: string; index: number }
    | null
  >(null);

  // Named Split Builder state
  const [splitModalOpen, setSplitModalOpen] = useState(false);
  const [editingSplitId, setEditingSplitId] = useState<string | undefined>(undefined);
  const [splitName, setSplitName] = useState('Push');
  const [splitDays, setSplitDays] = useState<number[]>([1, 4]);
  const [splitIsRest, setSplitIsRest] = useState(false);
  const [splitExercises, setSplitExercises] = useState<CustomSplitExercise[]>([]);
  const [splitSearch, setSplitSearch] = useState('');
  const [splitError, setSplitError] = useState<string | null>(null);
  const [savingSplit, setSavingSplit] = useState(false);

  const filteredCatalog = useMemo(() => {
    const q = splitSearch.trim().toLowerCase();
    if (!q) return EXERCISE_CATALOG;
    return EXERCISE_CATALOG.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.muscles.toLowerCase().includes(q)
    );
  }, [splitSearch]);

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

  const openAddSplit = () => {
    setEditingSplitId(undefined);
    setSplitName('Push');
    setSplitDays([1, 4]);
    setSplitIsRest(false);
    setSplitExercises([]);
    setSplitSearch('');
    setSplitError(null);
    setSplitModalOpen(true);
  };

  const openEditSplit = (split: CustomWorkoutSplit) => {
    setEditingSplitId(split.id);
    setSplitName(split.name);
    setSplitDays(split.weekdays.length > 0 ? split.weekdays : [1]);
    setSplitIsRest(Boolean(split.isRestDay));
    setSplitExercises(split.exercises || []);
    setSplitSearch('');
    setSplitError(null);
    setSplitModalOpen(true);
  };

  const toggleDay = (d: number) => {
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const toggleSplitDay = (d: number) => {
    setSplitDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const addExerciseToSplit = (catId: string) => {
    const found = EXERCISE_CATALOG.find((c) => c.id === catId);
    if (!found) return;
    setSplitExercises((prev) => [
      ...prev,
      { exerciseId: found.id, name: found.name, sets: 3, reps: '10-12', restSeconds: 45 },
    ]);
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

  const handleSaveSplit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveSplit) return;
    setSplitError(null);
    if (!splitName.trim()) {
      setSplitError('Enter a name for this split (e.g. Push, Pull, Legs).');
      return;
    }
    if (splitDays.length === 0) {
      setSplitError('Pick at least one day of the week.');
      return;
    }
    if (!splitIsRest && splitExercises.length === 0) {
      setSplitError('Add at least one exercise, or toggle Rest Day.');
      return;
    }

    setSavingSplit(true);
    try {
      await onSaveSplit({
        id: editingSplitId,
        name: splitName.trim(),
        weekdays: splitDays,
        isRestDay: splitIsRest,
        exercises: splitIsRest ? [] : splitExercises,
      });
      setSplitModalOpen(false);
    } catch (err) {
      setSplitError(err instanceof Error ? err.message : 'Could not save split.');
    } finally {
      setSavingSplit(false);
    }
  };

  const handleStartPlan = () => {
    if (items.length === 0) return;
    const dayPlan: WorkoutDayPlan = {
      dayNumber: 1,
      title: 'My Custom Plan',
      focus: 'Custom Selection',
      warmup: ['Arm circles', 'Jumping jack'],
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
      cooldown: ['Child\'s pose', 'Shoulder stretch'],
    };
    onStartCustomPlan(dayPlan);
  };

  const handleStartSplit = (split: CustomWorkoutSplit) => {
    if (split.isRestDay || split.exercises.length === 0) return;
    const dayPlan: WorkoutDayPlan = {
      dayNumber: 1,
      title: `${split.name} Split`,
      focus: 'Custom Split',
      warmup: ['Arm circles', 'Jumping jack'],
      exercises: split.exercises.map((ex) => {
        const cat = EXERCISE_CATALOG.find((c) => c.id === ex.exerciseId);
        return {
          id: ex.exerciseId,
          name: ex.name,
          sets: ex.sets,
          reps: ex.reps,
          restSeconds: ex.restSeconds,
          formTip: cat?.tip || 'Move with steady control.',
        };
      }),
      cooldown: ['Child\'s pose', 'Shoulder stretch'],
    };
    onStartCustomPlan(dayPlan);
  };

  const formatDays = (dayNums: number[]) =>
    WEEKDAYS.filter((w) => dayNums.includes(w.idx))
      .map((w) => w.label)
      .join(' · ');

  return (
    <div className="rounded-[20px] bg-[#0F1114] border border-[#1F2937] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h3 className="text-sm font-bold text-white">My Custom Plan &amp; Splits</h3>
          <p className="text-[11px] text-[#A1A1AA]">
            Build named Push / Pull / Legs / Rest splits or quick items
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {onSaveSplit && (
            <button
              type="button"
              onClick={openAddSplit}
              className="min-h-[38px] px-3 rounded-xl bg-[#22C55E] text-black font-bold text-xs flex items-center gap-1 shrink-0 active:scale-95"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>New Split</span>
            </button>
          )}
          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[38px] px-3 rounded-xl bg-[#121417] border border-[#1F2937] text-[#22C55E] font-bold text-xs flex items-center gap-1 shrink-0 active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Named Weekly Splits */}
      {splits.length > 0 && (
        <div className="space-y-2">
          {splits.map((split) => (
            <div
              key={split.id}
              className="rounded-2xl bg-[#121417] border border-[#1F2937] p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white truncate">{split.name}</span>
                    {split.isRestDay && (
                      <span className="text-[10px] font-semibold text-[#38BDF8]">Rest Day</span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#22C55E] mt-0.5 truncate">
                    {formatDays(split.weekdays) || 'Unscheduled'}
                    {!split.isRestDay && ` · ${split.exercises.length} exercises`}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {!split.isRestDay && split.exercises.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleStartSplit(split)}
                      aria-label={`Start ${split.name} split`}
                      className="h-9 px-2.5 rounded-xl bg-[#22C55E] text-black text-[11px] font-bold flex items-center gap-1"
                    >
                      <Play className="w-3 h-3 fill-black" />
                      <span>Start</span>
                    </button>
                  )}
                  {onSaveSplit && (
                    <button
                      type="button"
                      onClick={() => openEditSplit(split)}
                      aria-label={`Edit ${split.name}`}
                      className="h-9 w-9 rounded-xl bg-[#0F1114] border border-[#1F2937] flex items-center justify-center text-white"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onDeleteSplit && (
                    <button
                      type="button"
                      onClick={() => onDeleteSplit(split.id)}
                      aria-label={`Delete ${split.name}`}
                      className="h-9 w-9 rounded-xl bg-[#0F1114] border border-[#1F2937] flex items-center justify-center text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              {!split.isRestDay && split.exercises.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/5">
                  {split.exercises.map((sEx, sIdx) => (
                    <button
                      key={`${sEx.exerciseId}-${sIdx}`}
                      type="button"
                      onClick={() => {
                        setDetailExerciseId(null);
                        setDetailContext({ kind: 'split', splitId: split.id, index: sIdx });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#0F1114] border border-white/10 text-[11px] font-medium text-[#D1D5DB] hover:border-[#22C55E]/60 hover:text-white active:scale-95 transition-all"
                    >
                      {sEx.name} <span className="text-[#9CA3AF] tabular-nums">· {sEx.sets}×{sEx.reps}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Existing quick custom workout items */}
      {loading ? (
        <div className="py-5 flex justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-[#22C55E]" />
        </div>
      ) : items.length === 0 && splits.length === 0 ? (
        <div className="rounded-2xl bg-[#121417] border border-[#1F2937] p-4 text-center">
          <p className="text-xs text-[#A1A1AA]">
            No custom splits yet. Tap &quot;New Split&quot; to schedule Push, Pull, Legs, or Rest days.
          </p>
        </div>
      ) : items.length > 0 ? (
        <div className="space-y-2.5">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-2xl bg-[#121417] border border-[#1F2937] p-3 flex items-center gap-3"
            >
              <button
                type="button"
                onClick={() => {
                  setDetailExerciseId(null);
                  setDetailContext({ kind: 'item', index: idx });
                }}
                className="w-14 h-14 shrink-0 rounded-xl overflow-hidden bg-[#121417] border border-[#1F2937]"
                aria-label={`Inspect ${item.name} details`}
              >
                <ExerciseGif id={item.exerciseId} className="w-full h-full" />
              </button>

              <div
                className="min-w-0 flex-1 cursor-pointer"
                onClick={() => {
                  setDetailExerciseId(null);
                  setDetailContext({ kind: 'item', index: idx });
                }}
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
                  className="min-h-[36px] min-w-[32px] rounded-lg bg-[#0F1114] border border-[#1F2937] flex items-center justify-center text-[#A1A1AA] disabled:opacity-30"
                  aria-label="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => onReorderItem(item.id, 'down')}
                  className="min-h-[36px] min-w-[32px] rounded-lg bg-[#0F1114] border border-[#1F2937] flex items-center justify-center text-[#A1A1AA] disabled:opacity-30"
                  aria-label="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="min-h-[36px] min-w-[32px] rounded-lg bg-[#0F1114] border border-[#1F2937] flex items-center justify-center text-white"
                  aria-label="Edit workout"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteItem(item.id)}
                  className="min-h-[36px] min-w-[32px] rounded-lg bg-[#0F1114] border border-[#1F2937] flex items-center justify-center text-red-400"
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
            className="w-full min-h-[46px] rounded-2xl bg-[#121417] border border-[#22C55E]/40 text-[#22C55E] font-semibold text-xs flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <Play className="w-3.5 h-3.5 fill-[#22C55E]" />
            <span>Start My Custom Plan</span>
          </button>
        </div>
      ) : null}

      {/* Named Split Builder Modal */}
      {splitModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSplitModalOpen(false)}
        >
          <form
            onSubmit={handleSaveSplit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#0F1114] border border-[#1F2937] p-5 max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingSplitId ? 'Edit Workout Split' : 'Create Workout Split'}
              </h3>
              <button
                type="button"
                onClick={() => setSplitModalOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-[#121417] border border-[#1F2937] flex items-center justify-center"
                aria-label="Close split builder"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {splitError && <p className="text-xs text-red-400">{splitError}</p>}

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#A1A1AA]">Split Name</label>
              <input
                type="text"
                maxLength={60}
                value={splitName}
                onChange={(e) => setSplitName(e.target.value)}
                placeholder="e.g. Push, Pull, Legs, Rest"
                className="w-full min-h-[44px] rounded-xl bg-[#121417] border border-[#1F2937] px-3 text-sm text-white focus:outline-none focus:border-[#22C55E]"
              />
              <div className="flex flex-wrap gap-1.5">
                {SPLIT_NAME_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setSplitName(preset);
                      setSplitIsRest(preset === 'Rest');
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                      splitName === preset
                        ? 'bg-[#22C55E] border-[#22C55E] text-black'
                        : 'bg-[#121417] border-[#1F2937] text-[#A1A1AA]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-[#A1A1AA] mb-1.5">Schedule (Mon–Sun)</div>
              <div className="grid grid-cols-7 gap-1">
                {WEEKDAYS.map((w) => {
                  const active = splitDays.includes(w.idx);
                  return (
                    <button
                      key={w.idx}
                      type="button"
                      onClick={() => toggleSplitDay(w.idx)}
                      className={`min-h-[40px] rounded-xl text-[11px] font-semibold border ${
                        active
                          ? 'bg-[#22C55E] border-[#22C55E] text-black'
                          : 'bg-[#121417] border-[#1F2937] text-[#A1A1AA]'
                      }`}
                    >
                      {w.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">Rest / Recovery Day</span>
              <button
                type="button"
                role="switch"
                aria-checked={splitIsRest}
                onClick={() => setSplitIsRest((v) => !v)}
                className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${
                  splitIsRest ? 'bg-[#38BDF8] justify-end' : 'bg-[#1F2937] justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white" />
              </button>
            </div>

            {!splitIsRest && (
              <>
                {splitExercises.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#A1A1AA]">
                      Selected Exercises ({splitExercises.length})
                    </div>
                    {splitExercises.map((ex, idx) => (
                      <div
                        key={`${ex.exerciseId}-${idx}`}
                        className="rounded-xl bg-[#121417] border border-[#1F2937] p-2.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white truncate">{ex.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setSplitExercises((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-red-400 p-1"
                            aria-label="Remove exercise"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="number"
                            min={1}
                            max={15}
                            value={ex.sets}
                            onChange={(e) =>
                              setSplitExercises((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, sets: Number(e.target.value) || 3 } : row
                                )
                              )
                            }
                            placeholder="Sets"
                            className="min-h-[36px] rounded-lg bg-[#0F1114] border border-[#1F2937] px-2 text-xs text-white tabular-nums"
                          />
                          <input
                            type="text"
                            value={ex.reps}
                            onChange={(e) =>
                              setSplitExercises((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, reps: e.target.value } : row
                                )
                              )
                            }
                            placeholder="Reps"
                            className="min-h-[36px] rounded-lg bg-[#0F1114] border border-[#1F2937] px-2 text-xs text-white"
                          />
                          <input
                            type="number"
                            min={0}
                            max={300}
                            value={ex.restSeconds}
                            onChange={(e) =>
                              setSplitExercises((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? { ...row, restSeconds: Number(e.target.value) || 45 }
                                    : row
                                )
                              )
                            }
                            placeholder="Rest s"
                            className="min-h-[36px] rounded-lg bg-[#0F1114] border border-[#1F2937] px-2 text-xs text-white tabular-nums"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={splitSearch}
                      onChange={(e) => setSplitSearch(e.target.value)}
                      placeholder="Search exercises to add..."
                      className="w-full min-h-[42px] rounded-xl bg-[#121417] border border-[#1F2937] pl-9 pr-3 text-xs text-white focus:outline-none focus:border-[#22C55E]"
                    />
                  </div>
                  <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                    {filteredCatalog.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => addExerciseToSplit(cat.id)}
                        className="w-full rounded-xl bg-[#121417] border border-[#1F2937] px-3 py-2 flex items-center justify-between gap-2 text-left hover:border-[#22C55E]/50"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">{cat.name}</div>
                          <div className="text-[10px] text-[#A1A1AA] truncate">
                            {cat.category} · {cat.muscles}
                          </div>
                        </div>
                        <Plus className="w-4 h-4 text-[#22C55E] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={savingSplit}
              className="w-full min-h-[48px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2"
            >
              {savingSplit && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingSplitId ? 'Save Split Changes' : 'Save Weekly Split'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Add / Edit Single Custom Workout Bottom Sheet */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#0F1114] border border-[#1F2937] p-5 max-h-[88vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingId ? 'Edit Custom Workout' : 'Add Custom Workout'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-[#121417] border border-[#1F2937] flex items-center justify-center"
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
                className="w-full min-h-[46px] rounded-xl bg-[#121417] border border-[#1F2937] px-3 text-sm text-white focus:outline-none focus:border-[#22C55E]"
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
                          : 'bg-[#121417] border-[#1F2937] text-[#A1A1AA]'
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
                  className="w-full min-h-[44px] rounded-xl bg-[#121417] border border-[#1F2937] px-3 text-sm tabular-nums text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A1A1AA] mb-1">Reps / Time</label>
                <input
                  type="text"
                  value={reps}
                  onChange={(e) => setReps(e.target.value)}
                  placeholder="12 or 30s"
                  className="w-full min-h-[44px] rounded-xl bg-[#121417] border border-[#1F2937] px-3 text-sm text-white"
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
                  className="w-full min-h-[44px] rounded-xl bg-[#121417] border border-[#1F2937] px-3 text-sm tabular-nums text-white"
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

      {/* Unified Exercise Detail Modal for Custom Plan Items & Splits */}
      {detailExerciseId ? (() => {
        const cat = resolveClosestExercise(detailExerciseId, detailExerciseId);
        return (
          <ExerciseDetailModal
            title={cat.name}
            catalogId={cat.id}
            animationId={resolveExerciseAnimationId(detailExerciseId, cat.name)}
            description={cat.tip}
            onSelectExercise={(targetId) => setDetailExerciseId(targetId)}
            onClose={() => setDetailExerciseId(null)}
          />
        );
      })() : detailContext?.kind === 'item' && items[detailContext.index] ? (() => {
        const item = items[detailContext.index];
        const cat = resolveClosestExercise(item.exerciseId, item.name);
        return (
          <ExerciseDetailModal
            title={item.name}
            catalogId={cat.id}
            animationId={resolveExerciseAnimationId(item.exerciseId, item.name)}
            description={cat.tip}
            sets={item.sets}
            reps={item.reps}
            restSeconds={item.restSeconds}
            currentIndex={detailContext.index + 1}
            totalCount={items.length}
            onPrev={
              detailContext.index > 0
                ? () => setDetailContext({ kind: 'item', index: detailContext.index - 1 })
                : undefined
            }
            onNext={
              detailContext.index < items.length - 1
                ? () => setDetailContext({ kind: 'item', index: detailContext.index + 1 })
                : undefined
            }
            onUpdateTarget={(nextReps) => {
              void onSaveItem({
                id: item.id,
                exerciseId: item.exerciseId,
                name: item.name,
                days: item.days,
                sets: item.sets,
                reps: nextReps,
                restSeconds: item.restSeconds,
                order: item.order,
              });
            }}
            onSelectExercise={(targetId) => {
              const foundIdx = items.findIndex((i) => i.exerciseId === targetId);
              if (foundIdx >= 0) {
                setDetailContext({ kind: 'item', index: foundIdx });
              } else {
                setDetailContext(null);
                setDetailExerciseId(targetId);
              }
            }}
            onClose={() => setDetailContext(null)}
          />
        );
      })() : detailContext?.kind === 'split' ? (() => {
        const split = splits.find((s) => s.id === detailContext.splitId);
        const sEx = split?.exercises[detailContext.index];
        if (!split || !sEx) return null;
        const cat = resolveClosestExercise(sEx.exerciseId, sEx.name);
        return (
          <ExerciseDetailModal
            title={sEx.name}
            catalogId={cat.id}
            animationId={resolveExerciseAnimationId(sEx.exerciseId, sEx.name)}
            description={cat.tip}
            sets={sEx.sets}
            reps={sEx.reps}
            restSeconds={sEx.restSeconds}
            currentIndex={detailContext.index + 1}
            totalCount={split.exercises.length}
            onPrev={
              detailContext.index > 0
                ? () =>
                    setDetailContext({
                      kind: 'split',
                      splitId: split.id,
                      index: detailContext.index - 1,
                    })
                : undefined
            }
            onNext={
              detailContext.index < split.exercises.length - 1
                ? () =>
                    setDetailContext({
                      kind: 'split',
                      splitId: split.id,
                      index: detailContext.index + 1,
                    })
                : undefined
            }
            onUpdateTarget={
              onSaveSplit
                ? (nextReps) => {
                    const nextExercises = split.exercises.map((row, idx) =>
                      idx === detailContext.index ? { ...row, reps: nextReps } : row
                    );
                    void onSaveSplit({
                      id: split.id,
                      name: split.name,
                      weekdays: split.weekdays,
                      isRestDay: split.isRestDay,
                      exercises: nextExercises,
                    });
                  }
                : undefined
            }
            onSelectExercise={(targetId) => {
              const foundIdx = split.exercises.findIndex((row) => row.exerciseId === targetId);
              if (foundIdx >= 0) {
                setDetailContext({ kind: 'split', splitId: split.id, index: foundIdx });
              } else {
                setDetailContext(null);
                setDetailExerciseId(targetId);
              }
            }}
            onClose={() => setDetailContext(null)}
          />
        );
      })() : null}
    </div>
  );
};
