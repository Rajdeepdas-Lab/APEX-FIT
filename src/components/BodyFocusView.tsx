import React from 'react';
import { ChevronLeft, ChevronRight, Clock, Dumbbell } from 'lucide-react';
import { BodyFocusCategory, DiscoverWorkout } from '../data/discoverWorkouts';

interface BodyFocusViewProps {
  category: BodyFocusCategory;
  onBack: () => void;
  onSelectWorkout: (workout: DiscoverWorkout) => void;
}

export const BodyFocusView: React.FC<BodyFocusViewProps> = ({
  category,
  onBack,
  onSelectWorkout,
}) => {
  return (
    <div className="space-y-4 pb-6">
      {/* Hero Header Banner */}
      <div className="relative w-full h-52 rounded-3xl overflow-hidden bg-[#121417] border border-white/10">
        <img
          src={category.bannerImage}
          alt={category.bannerTitle}
          className="w-full h-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/25" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F1114]/95 via-[#0F1114]/50 to-transparent" />

        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Discover"
          className="absolute top-4 left-4 h-10 w-10 rounded-full bg-black/60 border border-white/15 text-white flex items-center justify-center active:scale-95 transition-transform"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="absolute bottom-5 left-5 right-5 space-y-1.5">
          <span className="inline-block text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#22C55E]">
            {category.workouts.length} workouts · 100% Free
          </span>
          <h2 className="text-2xl font-black uppercase tracking-wide text-white leading-none">
            {category.bannerTitle}
          </h2>
          <p className="text-xs text-[#D1D5DB] leading-relaxed max-w-[300px]">
            {category.subtitle}
          </p>
        </div>
      </div>

      {/* Vertical Workout List */}
      <div className="space-y-2.5">
        {category.workouts.map((workout) => (
          <button
            key={workout.id}
            type="button"
            onClick={() => onSelectWorkout(workout)}
            className="w-full rounded-2xl bg-[#121417] border border-white/10 hover:border-[#22C55E]/50 p-3 flex items-center gap-3.5 text-left active:scale-[0.99] transition-all"
          >
            <div className="relative w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-[#0F1114] border border-white/5">
              <img
                src={workout.coverImage}
                alt={workout.title}
                className="w-full h-full object-cover object-right"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-[15px] font-bold text-white leading-snug line-clamp-2">
                {workout.title}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#22C55E]" />
                  {workout.durationMinutes} mins
                </span>
                <span>·</span>
                <span className="font-semibold text-[#D1D5DB]">{workout.level}</span>
                {workout.equipment && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#22C55E]/15 text-[#22C55E] text-[10px] font-bold">
                    <Dumbbell className="w-2.5 h-2.5" />
                    Equipment
                  </span>
                )}
              </div>
            </div>

            <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
};
