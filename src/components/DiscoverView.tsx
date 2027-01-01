import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Clock,
  Dumbbell,
  History,
  Play,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ALL_DISCOVER_WORKOUTS,
  BODY_FOCUS_CATEGORIES,
  BodyFocusCategory,
  BodyFocusId,
  clearDiscoverHistory,
  DISCOVER_CHALLENGES,
  DISCOVER_COVERS,
  DISCOVER_EQUIPMENT_WORKOUTS,
  DISCOVER_FAST_WORKOUTS,
  DISCOVER_FOR_BEGINNERS,
  DISCOVER_PICKS_FOR_YOU,
  DISCOVER_STRETCH_WORKOUTS,
  DiscoverWorkout,
  FEATURED_HERO_WORKOUT,
  getDiscoverHistoryIds,
  getDiscoverWorkoutById,
  recordDiscoverHistory,
  STAY_ACTIVE_COLLECTION,
} from '../data/discoverWorkouts';
import { WorkoutDayPlan } from '../types';
import { BodyFocusView } from './BodyFocusView';
import { DiscoverWorkoutModal } from './DiscoverWorkoutModal';

interface DiscoverViewProps {
  onStartWorkout: (day: WorkoutDayPlan) => void;
}

/** Chunk an array into pairs for crisp 2-row horizontal snapping lists */
function chunkPairs<T>(items: T[]): T[][] {
  const cols: T[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    cols.push(items.slice(i, i + 2));
  }
  return cols;
}

/** Minimal crisp white + emerald muscle silhouette icons for Body Focus 2x2 grid */
const FocusMuscleIcon: React.FC<{ id: BodyFocusId }> = ({ id }) => {
  switch (id) {
    case 'chest':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" fill="none">
          <path d="M12 10 L36 10 L39 22 L35 38 L13 38 L9 22 Z" fill="#FFFFFF" fillOpacity="0.12" />
          <path d="M13 15 Q19 14 23.2 19 L23.2 26 Q17 28 12.5 24 Z" fill="#22C55E" />
          <path d="M35 15 Q29 14 24.8 19 L24.8 26 Q31 28 35.5 24 Z" fill="#22C55E" />
          <path d="M16 10 L32 10" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'arms':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" fill="none">
          <path
            d="M12 34 C12 24 14 18 20 16 C23 15 26 17 28 21 L34 15 C36 13 39 15 38 18 L34 29 C32 35 26 37 18 37 C14 37 12 36 12 34 Z"
            fill="#FFFFFF"
            fillOpacity="0.14"
          />
          <path d="M19 20 C24 18 29 21 28 27 C27 32 22 33 17 31 C15 28 16 22 19 20 Z" fill="#22C55E" />
          <circle cx="34.5" cy="15.5" r="3" fill="#FFFFFF" fillOpacity="0.7" />
        </svg>
      );
    case 'legs':
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" fill="none">
          <path d="M13 10 L35 10 L34 20 L25 22 L14 20 Z" fill="#FFFFFF" fillOpacity="0.14" />
          <path d="M14 16 Q19 16 22 21 L20 38 L13 38 L12 24 Z" fill="#22C55E" />
          <path d="M34 16 Q29 16 26 21 L28 38 L35 38 L36 24 Z" fill="#22C55E" />
        </svg>
      );
    case 'abs':
    default:
      return (
        <svg viewBox="0 0 48 48" className="w-11 h-11" fill="none">
          <path d="M14 8 L34 8 L32 40 L16 40 Z" fill="#FFFFFF" fillOpacity="0.12" />
          <rect x="17.5" y="13" width="5.5" height="6.2" rx="2" fill="#22C55E" />
          <rect x="25" y="13" width="5.5" height="6.2" rx="2" fill="#22C55E" />
          <rect x="17.5" y="21" width="5.5" height="6.2" rx="2" fill="#22C55E" />
          <rect x="25" y="21" width="5.5" height="6.2" rx="2" fill="#22C55E" />
          <rect x="18.2" y="29" width="4.8" height="6.2" rx="2" fill="#22C55E" fillOpacity="0.9" />
          <rect x="25" y="29" width="4.8" height="6.2" rx="2" fill="#22C55E" fillOpacity="0.9" />
        </svg>
      );
  }
};

export const DiscoverView: React.FC<DiscoverViewProps> = ({ onStartWorkout }) => {
  const [selectedFocus, setSelectedFocus] = useState<BodyFocusCategory | null>(null);
  const [selectedWorkout, setSelectedWorkout] = useState<DiscoverWorkout | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyIds, setHistoryIds] = useState<string[]>(() => getDiscoverHistoryIds());
  const [collectionSheet, setCollectionSheet] = useState<{
    title: string;
    subtitle: string;
    banner: string;
    workouts: DiscoverWorkout[];
  } | null>(null);

  const openWorkout = (workout: DiscoverWorkout) => {
    setHistoryIds(recordDiscoverHistory(workout.id));
    setSelectedWorkout(workout);
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return ALL_DISCOVER_WORKOUTS.filter(
      (w) =>
        w.title.toLowerCase().includes(q) ||
        w.level.toLowerCase().includes(q) ||
        w.focus.toLowerCase().includes(q) ||
        (w.equipment && 'equipment dumbbell forearm'.includes(q))
    );
  }, [searchQuery]);

  const historyWorkouts = useMemo(
    () =>
      historyIds
        .map((id) => getDiscoverWorkoutById(id))
        .filter((w): w is DiscoverWorkout => Boolean(w)),
    [historyIds]
  );

  const picksCols = useMemo(() => chunkPairs(DISCOVER_PICKS_FOR_YOU), []);
  const fastCols = useMemo(() => chunkPairs(DISCOVER_FAST_WORKOUTS), []);
  const stretchCols = useMemo(() => chunkPairs(DISCOVER_STRETCH_WORKOUTS), []);

  // Dedicated Body Focus Sub-Page
  if (selectedFocus) {
    return (
      <>
        <BodyFocusView
          category={selectedFocus}
          onBack={() => setSelectedFocus(null)}
          onSelectWorkout={openWorkout}
        />
        {selectedWorkout && (
          <DiscoverWorkoutModal
            workout={selectedWorkout}
            onClose={() => setSelectedWorkout(null)}
            onStartWorkout={onStartWorkout}
          />
        )}
      </>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header: Bold DISCOVER on left | Search & History icons on right */}
      <div className="flex items-center justify-between px-0.5">
        <h2 className="text-xl font-black uppercase tracking-[0.06em] text-white">
          DISCOVER
        </h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => !prev);
              if (searchOpen) setSearchQuery('');
            }}
            aria-label="Search Discover workouts"
            className={`h-10 w-10 rounded-full border flex items-center justify-center active:scale-95 transition-all ${
              searchOpen
                ? 'bg-[#22C55E] border-[#22C55E] text-black'
                : 'bg-[#121417] border-white/10 text-white hover:border-[#22C55E]/50'
            }`}
          >
            {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            aria-label="Recently opened Discover workouts"
            className="h-10 w-10 rounded-full bg-[#121417] border border-white/10 text-white hover:border-[#22C55E]/50 flex items-center justify-center active:scale-95 transition-all"
          >
            <History className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live Search Bar */}
      {searchOpen && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search HIIT, chest, abs, dumbbell, stretch..."
              className="w-full h-11 pl-10 pr-4 rounded-2xl bg-[#121417] border border-white/10 focus:border-[#22C55E] text-sm text-white placeholder:text-[#9CA3AF] outline-none"
            />
          </div>

          {searchQuery.trim() && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#9CA3AF] px-1">
                {searchResults.length} matching workout{searchResults.length === 1 ? '' : 's'}
              </div>
              {searchResults.length === 0 ? (
                <div className="rounded-2xl bg-[#121417] border border-white/10 p-5 text-center text-xs text-[#9CA3AF]">
                  No workouts found for &ldquo;{searchQuery.trim()}&rdquo;.
                </div>
              ) : (
                searchResults.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => openWorkout(w)}
                    className="w-full rounded-2xl bg-[#121417] border border-white/10 hover:border-[#22C55E]/50 p-2.5 flex items-center gap-3 text-left active:scale-[0.99] transition-all"
                  >
                    <img
                      src={w.coverImage}
                      alt={w.title}
                      className="w-12 h-12 rounded-xl object-cover object-right shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-white truncate">{w.title}</div>
                      <div className="text-xs text-[#9CA3AF] tabular-nums">
                        {w.durationMinutes} min · {w.level}
                        {w.equipment ? ' · Equipment' : ''}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* 1. Featured Hero Banner */}
      <button
        type="button"
        onClick={() => openWorkout(FEATURED_HERO_WORKOUT)}
        className="relative w-full h-52 rounded-3xl overflow-hidden bg-[#121417] border border-white/10 text-left block group active:scale-[0.99] transition-transform"
      >
        <img
          src={DISCOVER_COVERS.hero}
          alt={FEATURED_HERO_WORKOUT.title}
          className="w-full h-full object-cover object-right group-hover:scale-[1.02] transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F1114]/90 via-[#0F1114]/45 to-transparent" />

        <div className="absolute inset-0 p-5 flex flex-col justify-end">
          <div className="max-w-[78%] space-y-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#22C55E] text-black text-[10px] font-extrabold uppercase tracking-wider">
              Featured
            </span>
            <h3 className="text-[22px] font-black text-white leading-tight">
              {FEATURED_HERO_WORKOUT.title}
            </h3>
            <p className="text-xs text-[#D1D5DB] leading-snug line-clamp-2">
              {FEATURED_HERO_WORKOUT.subtitle}
            </p>
            <div className="pt-1 flex items-center gap-3 text-xs font-semibold text-white">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-[#22C55E]" />
                {FEATURED_HERO_WORKOUT.durationMinutes} min · {FEATURED_HERO_WORKOUT.level}
              </span>
              <span className="inline-flex items-center gap-1 text-[#22C55E]">
                <Play className="w-3 h-3 fill-[#22C55E]" /> Start
              </span>
            </div>
          </div>
        </div>
      </button>

      {/* 2. Picks for you (horizontal snapping 2-row list) */}
      <section className="space-y-3">
        <h3 className="text-base font-extrabold text-white px-0.5">Picks for you</h3>
        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-1 px-1 pb-1">
          {picksCols.map((col, colIdx) => (
            <div
              key={`picks-${colIdx}`}
              className="snap-start shrink-0 w-[84%] max-w-[320px] flex flex-col gap-2.5"
            >
              {col.map((w) => (
                <button
                  key={`pick-${w.id}`}
                  type="button"
                  onClick={() => openWorkout(w)}
                  className="w-full rounded-2xl bg-[#121417] border border-white/10 hover:border-[#22C55E]/40 p-2.5 flex items-center gap-3 text-left active:scale-[0.99] transition-all"
                >
                  <div className="relative w-14 h-14 shrink-0 rounded-xl overflow-hidden bg-[#0F1114]">
                    <img
                      src={w.coverImage}
                      alt={w.title}
                      className="w-full h-full object-cover object-right"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-bold text-white leading-snug line-clamp-1">
                      {w.title}
                    </div>
                    <div className="text-xs text-[#9CA3AF] tabular-nums mt-0.5">
                      {w.durationMinutes} min · {w.level}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* 3. Collection Promo Banner: Stay active, stay in shape */}
      <button
        type="button"
        onClick={() =>
          setCollectionSheet({
            title: 'Stay active, stay in shape',
            subtitle: 'A balanced mix of mobility, cardio, and core routines for daily consistency.',
            banner: DISCOVER_COVERS.promo,
            workouts: STAY_ACTIVE_COLLECTION,
          })
        }
        className="relative w-full h-36 rounded-3xl overflow-hidden bg-[#121417] border border-white/10 text-left block active:scale-[0.99] transition-transform"
      >
        <img
          src={DISCOVER_COVERS.promo}
          alt="Stay active, stay in shape"
          className="w-full h-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F1114]/92 via-[#0F1114]/55 to-transparent" />
        <div className="absolute inset-0 p-5 flex flex-col justify-center">
          <div className="max-w-[68%] space-y-1">
            <div className="text-lg font-extrabold text-white leading-tight">
              Stay active, stay in shape
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22C55E]">
              <span>5 workouts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </button>

      {/* 4. For beginners (horizontal snapping rounded square cards) */}
      <section className="space-y-3">
        <h3 className="text-base font-extrabold text-white px-0.5">For beginners</h3>
        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-1 px-1 pb-1">
          {DISCOVER_FOR_BEGINNERS.map((w) => (
            <button
              key={`beg-${w.id}`}
              type="button"
              onClick={() => openWorkout(w)}
              className="relative snap-start shrink-0 w-40 h-44 rounded-2xl overflow-hidden bg-[#121417] border border-white/10 text-left active:scale-[0.98] transition-transform"
            >
              <img
                src={w.coverImage}
                alt={w.title}
                className="w-full h-full object-cover object-right"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 space-y-0.5">
                <div className="text-sm font-extrabold text-white leading-tight line-clamp-2">
                  {w.title}
                </div>
                <div className="text-[11px] text-[#D1D5DB] tabular-nums">
                  {w.durationMinutes} min · {w.level}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 5. Fast workout (horizontal snapping 2-row list) */}
      <section className="space-y-3">
        <h3 className="text-base font-extrabold text-white px-0.5">Fast workout</h3>
        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-1 px-1 pb-1">
          {fastCols.map((col, colIdx) => (
            <div
              key={`fast-${colIdx}`}
              className="snap-start shrink-0 w-[84%] max-w-[320px] flex flex-col gap-2.5"
            >
              {col.map((w) => (
                <button
                  key={`fast-${w.id}`}
                  type="button"
                  onClick={() => openWorkout(w)}
                  className="w-full rounded-2xl bg-[#121417] border border-white/10 hover:border-[#22C55E]/40 p-2.5 flex items-center gap-3 text-left active:scale-[0.99] transition-all"
                >
                  <img
                    src={w.coverImage}
                    alt={w.title}
                    className="w-14 h-14 shrink-0 rounded-xl object-cover object-right bg-[#0F1114]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-bold text-white leading-snug line-clamp-1">
                      {w.title}
                    </div>
                    <div className="text-xs text-[#9CA3AF] tabular-nums mt-0.5">
                      {w.durationMinutes} min · {w.level}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* 6. Challenge (horizontal snapping rounded square cards) */}
      <section className="space-y-3">
        <h3 className="text-base font-extrabold text-white px-0.5">Challenge</h3>
        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-1 px-1 pb-1">
          {DISCOVER_CHALLENGES.map((w) => (
            <button
              key={`chal-${w.id}`}
              type="button"
              onClick={() => openWorkout(w)}
              className="relative snap-start shrink-0 w-40 h-44 rounded-2xl overflow-hidden bg-[#121417] border border-white/10 text-left active:scale-[0.98] transition-transform"
            >
              <img
                src={w.coverImage}
                alt={w.title}
                className="w-full h-full object-cover object-right"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
              <div className="absolute top-2.5 left-2.5">
                <span className="px-2 py-0.5 rounded-full bg-black/65 border border-white/15 text-[10px] font-bold text-[#22C55E]">
                  {w.level}
                </span>
              </div>
              <div className="absolute bottom-3 left-3 right-3 space-y-0.5">
                <div className="text-sm font-extrabold text-white leading-tight line-clamp-2">
                  {w.title}
                </div>
                <div className="text-[11px] text-[#D1D5DB] tabular-nums">
                  {w.durationMinutes} min
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 7. With Equipment banner */}
      <div className="relative w-full h-44 rounded-3xl overflow-hidden bg-[#121417] border border-white/10">
        <img
          src={DISCOVER_COVERS.equipment}
          alt="With Equipment"
          className="w-full h-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F1114]/95 via-[#0F1114]/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
        <div className="absolute inset-0 p-5 flex flex-col justify-between items-start">
          <div className="max-w-[68%] space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#22C55E]">
              <Dumbbell className="w-3.5 h-3.5" />
              Dumbbell &amp; Forearm
            </div>
            <h3 className="text-xl font-black text-white leading-tight">With Equipment</h3>
            <p className="text-xs text-[#D1D5DB] leading-snug">
              Boost your results with added resistance for faster, better gains.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setCollectionSheet({
                title: 'With Equipment',
                subtitle: 'Added resistance dumbbell & forearm training sessions.',
                banner: DISCOVER_COVERS.equipment,
                workouts: DISCOVER_EQUIPMENT_WORKOUTS,
              })
            }
            className="h-9 px-4 rounded-full bg-[#22C55E] text-black text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition-transform"
          >
            <span>Let&apos;s Go!</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 8. Stretch (horizontal snapping 2-row cards with image + label below) */}
      <section className="space-y-3">
        <h3 className="text-base font-extrabold text-white px-0.5">Stretch</h3>
        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-1 px-1 pb-1">
          {stretchCols.map((col, colIdx) => (
            <div
              key={`stretch-${colIdx}`}
              className="snap-start shrink-0 w-[68%] max-w-[260px] flex flex-col gap-3"
            >
              {col.map((w) => (
                <button
                  key={`stretch-${w.id}`}
                  type="button"
                  onClick={() => openWorkout(w)}
                  className="w-full rounded-2xl bg-[#121417] border border-white/10 hover:border-[#22C55E]/40 overflow-hidden text-left active:scale-[0.98] transition-all"
                >
                  <div className="relative h-20 w-full overflow-hidden">
                    <img
                      src={w.coverImage}
                      alt={w.title}
                      className="w-full h-full object-cover object-right"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  </div>
                  <div className="px-3 py-2">
                    <div className="text-xs font-bold text-white truncate">{w.title}</div>
                    <div className="text-[11px] text-[#9CA3AF] tabular-nums">
                      {w.durationMinutes} min · {w.level}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* 9. Body focus 2x2 grid */}
      <section className="space-y-3">
        <h3 className="text-base font-extrabold text-white px-0.5">Body focus</h3>
        <div className="grid grid-cols-2 gap-3">
          {BODY_FOCUS_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedFocus(cat)}
              className="rounded-2xl bg-[#121417] border border-white/10 hover:border-[#22C55E]/50 p-4 flex flex-col items-start gap-2.5 text-left active:scale-[0.98] transition-all"
            >
              <div className="w-12 h-12 rounded-xl bg-[#0F1114] border border-white/5 flex items-center justify-center">
                <FocusMuscleIcon id={cat.id} />
              </div>
              <div>
                <div className="text-sm font-extrabold text-white">{cat.label}</div>
                <div className="text-[11px] text-[#9CA3AF] tabular-nums">
                  {cat.workouts.length} workouts
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Filtered Collection Sheet (Stay active / With Equipment) */}
      {collectionSheet && (
        <div
          className="fixed inset-0 z-[55] bg-black/85 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setCollectionSheet(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={collectionSheet.title}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] max-h-[86vh] rounded-t-[28px] bg-[#0F1114] border-t border-x border-white/10 flex flex-col overflow-hidden"
          >
            <div className="relative h-36 w-full shrink-0 overflow-hidden bg-[#121417]">
              <img
                src={collectionSheet.banner}
                alt={collectionSheet.title}
                className="w-full h-full object-cover object-right"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F1114] via-black/45 to-black/20" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0F1114]/90 via-[#0F1114]/40 to-transparent" />
              <button
                type="button"
                onClick={() => setCollectionSheet(null)}
                aria-label="Close collection"
                className="absolute top-4 right-4 h-9 w-9 rounded-full bg-black/60 border border-white/15 text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-3 left-5 right-12">
                <h3 className="text-lg font-extrabold text-white">{collectionSheet.title}</h3>
                <p className="text-xs text-[#D1D5DB]">{collectionSheet.subtitle}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
              {collectionSheet.workouts.map((w) => (
                <button
                  key={`col-${w.id}`}
                  type="button"
                  onClick={() => {
                    setCollectionSheet(null);
                    openWorkout(w);
                  }}
                  className="w-full rounded-2xl bg-[#121417] border border-white/10 hover:border-[#22C55E]/50 p-3 flex items-center gap-3 text-left active:scale-[0.99] transition-all"
                >
                  <img
                    src={w.coverImage}
                    alt={w.title}
                    className="w-14 h-14 rounded-xl object-cover object-right shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-white truncate">{w.title}</div>
                    <div className="text-xs text-[#9CA3AF] tabular-nums mt-0.5">
                      {w.durationMinutes} min · {w.level}
                      {w.equipment ? ' · Equipment' : ''}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* History Sheet (recently opened Discover workouts from localStorage) */}
      {historyOpen && (
        <div
          className="fixed inset-0 z-[55] bg-black/85 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setHistoryOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Recently opened Discover workouts"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] max-h-[75vh] rounded-t-[28px] bg-[#0F1114] border-t border-x border-white/10 flex flex-col overflow-hidden"
          >
            <div className="shrink-0 px-5 py-4 border-b border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#22C55E]" />
                <h3 className="text-base font-extrabold text-white">Recently Opened</h3>
              </div>
              <div className="flex items-center gap-2">
                {historyWorkouts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      clearDiscoverHistory();
                      setHistoryIds([]);
                    }}
                    className="h-8 px-2.5 rounded-lg bg-[#121417] border border-white/10 text-[11px] font-semibold text-[#9CA3AF] hover:text-white flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  aria-label="Close history"
                  className="h-8 w-8 rounded-full bg-[#121417] border border-white/10 text-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
              {historyWorkouts.length === 0 ? (
                <div className="rounded-2xl bg-[#121417] border border-white/10 p-6 text-center text-xs text-[#9CA3AF]">
                  Tap any Discover workout to preview it and it will appear here.
                </div>
              ) : (
                historyWorkouts.map((w) => (
                  <button
                    key={`hist-${w.id}`}
                    type="button"
                    onClick={() => {
                      setHistoryOpen(false);
                      openWorkout(w);
                    }}
                    className="w-full rounded-2xl bg-[#121417] border border-white/10 hover:border-[#22C55E]/50 p-3 flex items-center gap-3 text-left active:scale-[0.99] transition-all"
                  >
                    <img
                      src={w.coverImage}
                      alt={w.title}
                      className="w-12 h-12 rounded-xl object-cover object-right shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-white truncate">{w.title}</div>
                      <div className="text-xs text-[#9CA3AF] tabular-nums">
                        {w.durationMinutes} min · {w.level}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Workout Preview Sheet */}
      {selectedWorkout && (
        <DiscoverWorkoutModal
          workout={selectedWorkout}
          onClose={() => setSelectedWorkout(null)}
          onStartWorkout={onStartWorkout}
        />
      )}
    </div>
  );
};
