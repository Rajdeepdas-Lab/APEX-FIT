import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ExternalLink,
  Minus,
  Play,
  Plus,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { parseRepCount, parseTimedSetSeconds } from '../data/exerciseGuide';
import { getFullExerciseGuide } from '../data/exerciseGuides';
import {
  getYouTubeEmbedUrl,
  getYouTubeId,
} from '../data/exerciseYoutube';
import {
  GUIDE_MUSCLE_LABELS,
  GuideMuscleId,
} from '../data/muscleMap';
import { ExerciseGif } from './ExerciseGif';
import { MuscleMap } from './MuscleMap';

export type DetailTab = 'video' | 'muscle' | 'howto';

export interface ExerciseDetailModalProps {
  title: string;
  /** Base catalog ID (used for MuscleMap & exerciseGuides lookup) */
  catalogId: string;
  /** Resolved animation ID (supports specialized variants like plank-shoulder-taps) */
  animationId: string;
  description?: string;
  sets?: number;
  reps?: string;
  restSeconds?: number;
  /** Current 1-based position in the day's/list's exercises */
  currentIndex?: number;
  totalCount?: number;
  onPrev?: () => void;
  onNext?: () => void;
  onReplace?: () => void;
  /** Live update handler when user adjusts the REPS / TIME stepper */
  onUpdateTarget?: (nextReps: string) => void;
  /** Jump directly to another exercise from the Muscle Info Card */
  onSelectExercise?: (exerciseId: string) => void;
  /** Initial active tab (defaults to 'video') */
  initialTab?: DetailTab;
  onClose: () => void;
}

function formatSecondsMMSS(totalSec: number): string {
  const safe = Math.max(5, Math.round(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function parseInitialTarget(repsText?: string): {
  mode: 'reps' | 'time';
  repsCount: number;
  seconds: number;
} {
  if (!repsText || !repsText.trim()) {
    return { mode: 'reps', repsCount: 12, seconds: 30 };
  }
  const timed = parseTimedSetSeconds(repsText);
  if (timed !== null) {
    return {
      mode: 'time',
      repsCount: 12,
      seconds: Math.min(300, Math.max(5, timed)),
    };
  }
  const rawReps = parseRepCount(repsText);
  const isPerSide = /\b(?:each|per\s*(?:leg|side|arm))\b/i.test(repsText);
  const baseReps = isPerSide ? Math.max(1, Math.round(rawReps / 2)) : rawReps;
  return {
    mode: 'reps',
    repsCount: Math.min(100, Math.max(1, baseReps)),
    seconds: 30,
  };
}

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  title,
  catalogId,
  animationId,
  description,
  reps,
  currentIndex,
  totalCount,
  onPrev,
  onNext,
  onReplace,
  onUpdateTarget,
  onSelectExercise,
  initialTab = 'video',
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<DetailTab>(initialTab);
  const [selectedMuscle, setSelectedMuscle] = useState<GuideMuscleId | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [thumbQuality, setThumbQuality] = useState<'hqdefault' | 'mqdefault'>('hqdefault');

  const initialParsed = useMemo(() => parseInitialTarget(reps), [reps]);
  const [targetMode, setTargetMode] = useState<'reps' | 'time'>(initialParsed.mode);
  const [repsValue, setRepsValue] = useState<number>(initialParsed.repsCount);
  const [timeValue, setTimeValue] = useState<number>(initialParsed.seconds);

  // Sync stepper state when switching exercises
  useEffect(() => {
    setTargetMode(initialParsed.mode);
    setRepsValue(initialParsed.repsCount);
    setTimeValue(initialParsed.seconds);
  }, [catalogId, animationId, initialParsed.mode, initialParsed.repsCount, initialParsed.seconds]);

  // Reset selected muscle whenever switching exercises
  useEffect(() => {
    setSelectedMuscle(null);
  }, [catalogId, animationId]);

  // Reset YouTube playback and thumbnail quality when switching exercises or leaving the How to do tab
  useEffect(() => {
    if (activeTab !== 'howto') {
      setIsPlaying(false);
    }
  }, [activeTab]);

  useEffect(() => {
    setIsPlaying(false);
    setThumbQuality('hqdefault');
  }, [catalogId, animationId, title]);

  // Lock background scroll & support Escape to close
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const guide = useMemo(
    () => getFullExerciseGuide(catalogId, animationId, description),
    [catalogId, animationId, description]
  );

  const videoId = useMemo(() => {
    const matched =
      getYouTubeId(animationId, title, { warn: false }) ??
      getYouTubeId(catalogId, title, { warn: false });
    if (!matched && import.meta.env.DEV) {
      console.warn('[exerciseYoutube] No verified YouTube ID match found:', {
        title,
        animationId,
        catalogId,
      });
    }
    return matched;
  }, [animationId, catalogId, title]);
  const ytEmbedUrl = useMemo(
    () =>
      videoId
        ? getYouTubeEmbedUrl(animationId, title) ?? getYouTubeEmbedUrl(catalogId, title)
        : null,
    [videoId, animationId, catalogId, title]
  );
  const ytWatchUrl = useMemo(
    () => (videoId ? `https://www.youtube.com/watch?v=${videoId}` : null),
    [videoId]
  );

  const showNav =
    typeof currentIndex === 'number' &&
    typeof totalCount === 'number' &&
    totalCount > 0;
  const canPrev = showNav && currentIndex > 1 && Boolean(onPrev);
  const canNext = showNav && currentIndex < totalCount && Boolean(onNext);

  const emitTarget = (mode: 'reps' | 'time', nextReps: number, nextSecs: number) => {
    if (!onUpdateTarget) return;
    if (mode === 'time') {
      onUpdateTarget(`${nextSecs}s`);
    } else {
      onUpdateTarget(`${nextReps} reps`);
    }
  };

  const handleToggleTargetMode = () => {
    const nextMode: 'reps' | 'time' = targetMode === 'reps' ? 'time' : 'reps';
    setTargetMode(nextMode);
    emitTarget(nextMode, repsValue, timeValue);
  };

  const handleDecrement = () => {
    if (targetMode === 'time') {
      const next = Math.max(5, timeValue - 5);
      setTimeValue(next);
      emitTarget('time', repsValue, next);
    } else {
      const next = Math.max(1, repsValue - 1);
      setRepsValue(next);
      emitTarget('reps', next, timeValue);
    }
  };

  const handleIncrement = () => {
    if (targetMode === 'time') {
      const next = Math.min(300, timeValue + 5);
      setTimeValue(next);
      emitTarget('time', repsValue, next);
    } else {
      const next = Math.min(100, repsValue + 1);
      setRepsValue(next);
      emitTarget('reps', next, timeValue);
    }
  };

  const handleToggleFocusPill = (muscle: GuideMuscleId) => {
    setSelectedMuscle((prev) => (prev === muscle ? null : muscle));
    setActiveTab('muscle');
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-end justify-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${title} details`}
        className="w-full max-w-[430px] max-h-[92vh] rounded-t-[28px] bg-[#0F1114] border-t border-x border-white/10 flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="shrink-0 pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        {/* 1. Header Row: Bold uppercase title + Replace (⇄) button */}
        <div className="shrink-0 px-5 pt-1 pb-3 flex items-start justify-between gap-3 border-b border-white/10">
          <h3 className="min-w-0 flex-1 text-[19px] sm:text-[20px] font-extrabold uppercase tracking-wide text-white leading-tight break-words">
            {title}
          </h3>
          {onReplace && (
            <button
              type="button"
              onClick={onReplace}
              aria-label={`Replace ${title}`}
              className="shrink-0 h-9 px-3 rounded-xl bg-[#121417] border border-white/10 text-[#22C55E] text-xs font-bold flex items-center gap-1.5 hover:border-[#22C55E]/60 active:scale-95 transition-all"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Replace</span>
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 pt-4 pb-6 space-y-5">
          {/* 2. Media Card + Centered 3-Tab Pill Switcher */}
          <div className="space-y-3">
            <div
              className={`relative w-full overflow-hidden rounded-2xl border border-white/10 ${
                activeTab === 'video'
                  ? 'aspect-square max-h-[340px] mx-auto p-0 bg-[#22222A]'
                  : activeTab === 'howto'
                    ? 'aspect-video p-0 bg-[#121417]'
                    : 'p-4 bg-[#121417]'
              }`}
            >
              {activeTab === 'video' && (
                <ExerciseGif id={animationId} className="w-full h-full" />
              )}

              {activeTab === 'muscle' && (
                <MuscleMap
                  exerciseId={guide.id}
                  selectedMuscle={selectedMuscle}
                  onSelectMuscle={setSelectedMuscle}
                  onSelectExercise={onSelectExercise}
                  bare
                  hideLabels
                />
              )}

              {activeTab === 'howto' && (
                videoId && ytEmbedUrl ? (
                  isPlaying ? (
                    <iframe
                      title={`${title} tutorial`}
                      src={ytEmbedUrl}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0 block"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsPlaying(true)}
                      aria-label={`Play ${title} tutorial`}
                      className="w-full h-full relative block group bg-[#121417]"
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${videoId}/${thumbQuality}.jpg`}
                        alt={title}
                        loading="eager"
                        className="w-full h-full object-cover"
                        onError={() => {
                          if (thumbQuality === 'hqdefault') {
                            setThumbQuality('mqdefault');
                          }
                        }}
                      />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                        <span className="w-16 h-11 rounded-2xl bg-[#FF0000] shadow-lg flex items-center justify-center group-hover:scale-105 active:scale-95 transition-transform">
                          <Play className="w-6 h-6 text-white fill-white ml-0.5" />
                        </span>
                      </div>
                    </button>
                  )
                ) : (
                  <div className="w-full h-full bg-[#121417] p-6 flex flex-col items-center justify-center text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] flex items-center justify-center">
                      <Play className="w-5 h-5 fill-[#22C55E] ml-0.5" />
                    </div>
                    <div className="space-y-1 max-w-[260px]">
                      <div className="text-sm font-bold text-white leading-snug">
                        {title}
                      </div>
                      <p className="text-xs text-[#9CA3AF] leading-relaxed">
                        Watch a step-by-step proper form tutorial on YouTube.
                      </p>
                    </div>
                    {ytWatchUrl ? (
                      <a
                        href={ytWatchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-[#22C55E] text-black text-xs font-extrabold tracking-wide active:scale-95 transition-transform"
                      >
                        <span>Watch Tutorial on YouTube</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : null}
                  </div>
                )
              )}
            </div>

            {activeTab === 'howto' && videoId && ytWatchUrl && (
              <div className="px-1 flex justify-end">
                <a
                  href={ytWatchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9CA3AF] hover:text-white transition-colors"
                >
                  <span>Open in YouTube</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}

            {/* Centered 3-Tab Segmented Pill Bar: Video | Muscle | How to do */}
            <div className="flex justify-center">
              <div
                role="tablist"
                aria-label="Exercise media tabs"
                className="inline-grid grid-cols-3 gap-1 p-1 rounded-full bg-[#121417] border border-white/10 w-full max-w-[320px]"
              >
                {(
                  [
                    { id: 'video', label: 'Video' },
                    { id: 'muscle', label: 'Muscle' },
                    { id: 'howto', label: 'How to do' },
                  ] as const
                ).map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.id)}
                      className={`min-h-[36px] px-2.5 rounded-full text-xs font-extrabold tracking-wide transition-all whitespace-nowrap ${
                        isActive
                          ? 'bg-[#22C55E] text-black'
                          : 'text-[#9CA3AF] hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Interactive Reps / Time Stepper Row */}
          <div className="rounded-2xl bg-[#121417] border border-white/10 px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#22C55E]">
                {targetMode === 'time' ? 'TIME' : 'REPS'}
              </span>
              <button
                type="button"
                onClick={handleToggleTargetMode}
                aria-label={`Switch to ${targetMode === 'time' ? 'reps' : 'time'} mode`}
                title={`Switch to ${targetMode === 'time' ? 'reps' : 'time'}`}
                className="h-7 w-7 rounded-full bg-[#0F1114] border border-white/10 text-[#9CA3AF] hover:text-[#22C55E] hover:border-[#22C55E]/50 flex items-center justify-center active:scale-95 transition-all"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleDecrement}
                aria-label={`Decrease ${targetMode}`}
                className="h-9 w-9 rounded-xl bg-[#0F1114] border border-white/10 text-white hover:border-[#22C55E]/60 flex items-center justify-center active:scale-95 transition-all"
              >
                <Minus className="w-4 h-4" />
              </button>

              <span className="min-w-[68px] text-center text-xl font-extrabold tabular-nums text-white tracking-tight">
                {targetMode === 'time' ? formatSecondsMMSS(timeValue) : repsValue}
              </span>

              <button
                type="button"
                onClick={handleIncrement}
                aria-label={`Increase ${targetMode}`}
                className="h-9 w-9 rounded-xl bg-[#0F1114] border border-white/10 text-white hover:border-[#22C55E]/60 flex items-center justify-center active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 4A. INSTRUCTIONS (2 short paragraphs) */}
          <section className="space-y-2">
            <h4 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#22C55E]">
              Instructions
            </h4>
            <div className="rounded-2xl bg-[#121417] border border-white/10 p-4 space-y-2.5">
              <p className="text-[13px] text-white/95 leading-relaxed">
                {guide.instructions[0]}
              </p>
              <p className="text-[13px] text-[#9CA3AF] leading-relaxed">
                {guide.instructions[1]}
              </p>
            </div>
          </section>

          {/* 4B. FOCUS AREA (pills with colored dots + mini read-only MuscleMap) */}
          <section className="space-y-2.5">
            <h4 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#22C55E]">
              Focus Area
            </h4>
            <div className="flex flex-wrap gap-2">
              {guide.focusArea.primary.map((m) => (
                <button
                  key={`primary-${m}`}
                  type="button"
                  onClick={() => handleToggleFocusPill(m)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#121417] border border-white/10 text-xs font-semibold text-white hover:border-[#22C55E]/60 active:scale-95 transition-all"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] shrink-0" />
                  <span>{GUIDE_MUSCLE_LABELS[m]}</span>
                </button>
              ))}
              {guide.focusArea.secondary.map((m) => (
                <button
                  key={`secondary-${m}`}
                  type="button"
                  onClick={() => handleToggleFocusPill(m)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#121417] border border-white/10 text-xs font-medium text-[#D1D5DB] hover:border-[#4ADE80]/60 active:scale-95 transition-all"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#4ADE80]/60 shrink-0" />
                  <span>{GUIDE_MUSCLE_LABELS[m]}</span>
                </button>
              ))}
            </div>
            <div className="rounded-2xl bg-[#121417] border border-white/10 px-3 py-3">
              <MuscleMap
                exerciseId={guide.id}
                compact
                bare
                hideLabels
                readOnly
              />
            </div>
          </section>

          {/* 4C. COMMON MISTAKES (numbered 1..4 emerald-tinted badges) */}
          <section className="space-y-2.5">
            <h4 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#22C55E]">
              Common Mistakes
            </h4>
            <ol className="space-y-2">
              {guide.commonMistakes.slice(0, 4).map((item, idx) => (
                <li
                  key={`${item.title}-${idx}`}
                  className="flex items-start gap-3 rounded-2xl bg-[#121417] border border-white/10 p-3.5"
                >
                  <span className="shrink-0 w-7 h-7 rounded-full bg-[#22C55E]/15 text-[#22C55E] text-xs font-extrabold tabular-nums flex items-center justify-center mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-bold text-white leading-snug">
                      {item.title}
                    </div>
                    <p className="text-xs text-[#9CA3AF] mt-0.5 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* 4D. BREATHING TIPS (clean bullet list) */}
          <section className="space-y-2.5">
            <h4 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#22C55E]">
              Breathing Tips
            </h4>
            <ul className="space-y-2 rounded-2xl bg-[#121417] border border-white/10 px-4 py-3.5 pl-8 list-disc marker:text-[#22C55E]">
              {guide.breathingTips.slice(0, 3).map((tip, idx) => (
                <li key={idx} className="text-[13px] text-[#D1D5DB] leading-relaxed">
                  {tip}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* 5. Sticky Bottom Bar: |<  X / Y  >|   CLOSE */}
        <div className="shrink-0 border-t border-white/10 bg-[#0F1114] px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-2.5">
            {showNav && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={!canPrev}
                  aria-label="Previous exercise"
                  className="h-12 w-11 rounded-2xl bg-[#121417] border border-white/10 text-white flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed active:scale-95 transition-all"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <span className="min-w-[48px] text-center text-xs font-extrabold tabular-nums text-[#9CA3AF] tracking-wider whitespace-nowrap">
                  {currentIndex} / {totalCount}
                </span>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!canNext}
                  aria-label="Next exercise"
                  className="h-12 w-11 rounded-2xl bg-[#121417] border border-white/10 text-white flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed active:scale-95 transition-all"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-12 rounded-full bg-[#22C55E] text-black text-sm font-extrabold uppercase tracking-[0.12em] active:scale-[0.98] transition-transform"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
