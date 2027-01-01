import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Check,
  ChevronRight,
  Clock,
  GraduationCap,
  Play,
  X,
} from 'lucide-react';
import { BEGINNER_PLAN_30, beginnerDayToWorkoutDayPlan } from '../data/beginnerPlan30';
import { WorkoutDayPlan } from '../types';
import { BeginnerPlanDay } from '../types/muscleDrive';

interface BeginnerPlanCardProps {
  completedDays: number[];
  onStartDay: (dayPlan: WorkoutDayPlan, beginnerDayNumber: number) => void;
  compact?: boolean;
}

export const BeginnerPlanCard: React.FC<BeginnerPlanCardProps> = ({
  completedDays,
  onStartDay,
  compact = false,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const completedSet = useMemo(() => new Set(completedDays || []), [completedDays]);

  const nextDay = useMemo(() => {
    for (const d of BEGINNER_PLAN_30) {
      if (!completedSet.has(d.dayNumber)) return d;
    }
    return BEGINNER_PLAN_30[29];
  }, [completedSet]);

  const completedCount = completedSet.size;
  const pct = Math.min(100, Math.round((completedCount / 30) * 100));

  const handleLaunchDay = (day: BeginnerPlanDay) => {
    setModalOpen(false);
    onStartDay(beginnerDayToWorkoutDayPlan(day), day.dayNumber);
  };

  return (
    <>
      <div className="rounded-[20px] bg-[#0F1114] border border-[#1F2937] p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#22C55E]">
              <CalendarCheck className="w-3.5 h-3.5 shrink-0" />
              <span>30-Day Beginner Plan</span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5 truncate">
              Day {nextDay.dayNumber} · {nextDay.title}
            </h3>
            <p className="text-[11px] text-[#A1A1AA] mt-0.5 tabular-nums">
              {completedCount}/30 complete · Week {nextDay.week} · ~{nextDay.estimatedMinutes} min · +25 XP/day
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleLaunchDay(nextDay)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#22C55E] text-black font-bold text-xs flex items-center gap-1.5 shrink-0 active:scale-[0.98] transition-transform"
          >
            <Play className="w-3.5 h-3.5 fill-black" />
            <span>Start Day {nextDay.dayNumber}</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="h-2 w-full rounded-full bg-[#121417] overflow-hidden border border-[#1F2937]">
            <div
              className="h-full bg-[#22C55E] rounded-full transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#A1A1AA] tabular-nums">{pct}% finished</span>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="text-[#22C55E] font-semibold flex items-center gap-0.5 hover:underline"
            >
              <span>{compact ? 'All 30 days' : 'Browse Day 1–30'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="30-Day Beginner Plan"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[85vh] rounded-t-[24px] sm:rounded-[24px] bg-[#0F1114] border border-[#1F2937] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#1F2937] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">30-Day Beginner Plan</h2>
                <p className="text-xs text-[#A1A1AA] mt-0.5 tabular-nums">
                  {completedCount} of 30 completed · Progressive bodyweight routine
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close 30-day plan"
                className="w-9 h-9 rounded-xl bg-[#121417] border border-[#1F2937] flex items-center justify-center text-[#A1A1AA]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-2">
              {BEGINNER_PLAN_30.map((day) => {
                const done = completedSet.has(day.dayNumber);
                const isNext = !done && day.dayNumber === nextDay.dayNumber;
                return (
                  <button
                    key={day.dayNumber}
                    type="button"
                    onClick={() => handleLaunchDay(day)}
                    className={`w-full rounded-2xl p-3.5 border text-left flex items-center justify-between gap-3 transition-colors active:scale-[0.99] ${
                      isNext
                        ? 'bg-[#22C55E]/10 border-[#22C55E]'
                        : done
                          ? 'bg-[#121417] border-[#22C55E]/35'
                          : 'bg-[#121417] border-[#1F2937]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 tabular-nums ${
                          done
                            ? 'bg-[#22C55E] text-black'
                            : day.isGraduationTest
                              ? 'bg-[#F97316]/20 text-[#F97316] border border-[#F97316]/40'
                              : isNext
                                ? 'bg-[#22C55E]/20 text-[#22C55E] border border-[#22C55E]/40'
                                : 'bg-[#0F1114] text-[#A1A1AA] border border-[#1F2937]'
                        }`}
                      >
                        {done ? (
                          <Check className="w-4 h-4 stroke-[3]" />
                        ) : day.isGraduationTest ? (
                          <GraduationCap className="w-4 h-4" />
                        ) : (
                          day.dayNumber
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-[#22C55E] tabular-nums">
                            Day {day.dayNumber} · W{day.week}
                          </span>
                          {day.dayType === 'D' && (
                            <span className="text-[10px] text-[#38BDF8] font-medium">
                              Recovery
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-bold text-white truncate">{day.title}</div>
                        <div className="text-[11px] text-[#A1A1AA] flex items-center gap-2 tabular-nums">
                          <span>{day.exercises.length} exercises</span>
                          <span className="inline-flex items-center gap-0.5">
                            <Clock className="w-3 h-3" />
                            {day.estimatedMinutes}m
                          </span>
                          <span className="text-[#22C55E]">+25 XP</span>
                        </div>
                      </div>
                    </div>
                    <Play className="w-4 h-4 text-[#22C55E] shrink-0 fill-[#22C55E]" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
