import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  HelpCircle,
  MessageCircle,
  Minus,
  Pause,
  Play,
  Plus,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ExerciseGif } from './ExerciseGif';
import { parseTimedSetSeconds } from '../data/exerciseGuide';
import { WorkoutSettings } from '../types';
import {
  playSoftChime,
  speakSequence,
  speakUrgentCue,
  stopSpeaking,
  unlockSpeechAndAudio,
  vibrateOnce,
} from '../services/workoutFeedbackService';

interface RestScreenProps {
  initialSeconds: number;
  savedDefaultSeconds: number;
  workoutSettings: WorkoutSettings;
  upcomingExerciseId: string;
  upcomingAnimationId?: string;
  upcomingExerciseName: string;
  upcomingReps: string;
  upcomingSetNumber: number;
  upcomingTotalSets: number;
  upcomingExerciseNumber?: number;
  totalWorkoutExercises?: number;
  sameExerciseNext: boolean;
  overallProgressPct: number;
  workoutPaused: boolean;
  onToggleWorkoutPaused: () => void;
  onSaveDefaultRestSeconds: (seconds: number) => Promise<void>;
  onCompleteRest: () => void;
  onAskCoach: (exerciseName: string) => void;
  onInspectUpcoming?: () => void;
}

const MIN_REST = 5;
const MAX_REST = 180;
const PRESET_SECONDS = [15, 30, 45, 60];

function formatRestMMSS(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatTargetBadge(repsText: string): string {
  const trimmed = (repsText || '').trim();
  if (!trimmed) return 'x 10';
  const timed = parseTimedSetSeconds(trimmed);
  if (timed !== null) {
    return formatRestMMSS(timed);
  }
  const numMatch = trimmed.match(/(\d+(?:\s*[-–]\s*\d+)?)/);
  if (numMatch) {
    return `x ${numMatch[1].replace(/\s+/g, '')}`;
  }
  return trimmed;
}

export const RestScreen: React.FC<RestScreenProps> = ({
  initialSeconds,
  savedDefaultSeconds,
  workoutSettings,
  upcomingExerciseId,
  upcomingAnimationId,
  upcomingExerciseName,
  upcomingReps,
  upcomingSetNumber,
  upcomingTotalSets,
  upcomingExerciseNumber,
  totalWorkoutExercises,
  sameExerciseNext,
  overallProgressPct,
  workoutPaused,
  onToggleWorkoutPaused,
  onSaveDefaultRestSeconds,
  onCompleteRest,
  onAskCoach,
  onInspectUpcoming,
}) => {
  const clampedInitial = Math.min(MAX_REST, Math.max(MIN_REST, Math.round(initialSeconds || 20)));
  const [remainingSeconds, setRemainingSeconds] = useState(clampedInitial);
  const [waitingForManualStart, setWaitingForManualStart] = useState(false);
  const [muted, setMuted] = useState(
    !workoutSettings.voiceEnabled || workoutSettings.voiceCueAmount === 'off'
  );
  const [saveAsDefault, setSaveAsDefault] = useState(false);
  const [showEditPopover, setShowEditPopover] = useState(false);
  const [customTimeInput, setCustomTimeInput] = useState(String(clampedInitial));
  const [langFallbackNotice, setLangFallbackNotice] = useState<string | null>(null);

  const targetEndMsRef = useRef<number>(Date.now() + clampedInitial * 1000);
  const pausedRemainingMsRef = useRef<number>(clampedInitial * 1000);
  const spokenCountdownsRef = useRef<Set<number>>(new Set());
  const finishedRef = useRef<boolean>(false);

  const effectiveVoiceOptions = useMemo(
    () => ({
      voiceEnabled: !muted,
      voiceCueAmount: workoutSettings.voiceCueAmount,
      voiceStyle: workoutSettings.voiceStyle,
      voiceSpeed: workoutSettings.voiceSpeed,
      voiceGender: workoutSettings.voiceGender ?? 'male',
      voiceLanguage: workoutSettings.voiceLanguage,
      preferredVoiceURI: workoutSettings.preferredVoiceURI,
      onLanguageFallback: (msg: string) => setLangFallbackNotice(msg),
    }),
    [
      muted,
      workoutSettings.voiceCueAmount,
      workoutSettings.voiceStyle,
      workoutSettings.voiceSpeed,
      workoutSettings.voiceGender,
      workoutSettings.voiceLanguage,
      workoutSettings.preferredVoiceURI,
    ]
  );

  // Quiet Rest Screen: speak ONLY one short line on start
  useEffect(() => {
    vibrateOnce('light');
    if (!muted && !workoutPaused) {
      const restLine =
        workoutSettings.voiceStyle === 'motivational' ||
        workoutSettings.voiceStyle === 'energetic'
          ? 'Quick breather. Recover fast and lock in!'
          : 'Rest now. Breathe easy.';
      speakSequence([restLine], effectiveVoiceOptions);
    }
    return () => {
      if (!finishedRef.current) {
        stopSpeaking();
      }
    };
    // Run once when rest phase opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Freeze / resume timestamp cleanly when global workoutPaused changes
  const prevPausedRef = useRef(workoutPaused);
  useEffect(() => {
    if (prevPausedRef.current === workoutPaused) return;
    prevPausedRef.current = workoutPaused;
    if (workoutPaused) {
      const leftMs = Math.max(0, targetEndMsRef.current - Date.now());
      pausedRemainingMsRef.current = leftMs;
      setRemainingSeconds(Math.max(0, Math.ceil(leftMs / 1000)));
      stopSpeaking();
    } else {
      targetEndMsRef.current = Date.now() + pausedRemainingMsRef.current;
    }
  }, [workoutPaused]);

  const finishRestNow = useCallback(
    async (skipped: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      await stopSpeaking();
      if (!skipped) {
        playSoftChime();
        vibrateOnce('light');
      }
      onCompleteRest();
    },
    [onCompleteRest]
  );

  // Timestamp-based countdown loop + visibilitychange sync
  useEffect(() => {
    if (workoutPaused || waitingForManualStart) return;

    const syncClock = () => {
      if (finishedRef.current) return;
      const msLeft = targetEndMsRef.current - Date.now();
      const secs = Math.max(0, Math.ceil(msLeft / 1000));
      setRemainingSeconds(secs);

      // Gentle "3, 2, 1" at end of rest when Auto-start next set is enabled
      if (workoutSettings.autoStartNextSet && (secs === 3 || secs === 2 || secs === 1)) {
        if (!spokenCountdownsRef.current.has(secs)) {
          spokenCountdownsRef.current.add(secs);
          if (!muted) {
            speakUrgentCue(String(secs), effectiveVoiceOptions);
          }
        }
      }

      if (msLeft <= 0) {
        if (workoutSettings.autoStartNextSet) {
          finishRestNow(false);
        } else {
          setWaitingForManualStart(true);
          playSoftChime();
          vibrateOnce('light');
        }
      }
    };

    syncClock();
    const interval = window.setInterval(syncClock, 150);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncClock();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [
    workoutPaused,
    waitingForManualStart,
    workoutSettings.autoStartNextSet,
    muted,
    effectiveVoiceOptions,
    finishRestNow,
  ]);

  const applyNewSeconds = useCallback(
    (nextSecondsRaw: number) => {
      const clamped = Math.min(MAX_REST, Math.max(MIN_REST, Math.round(nextSecondsRaw)));
      setRemainingSeconds(clamped);
      setCustomTimeInput(String(clamped));
      setWaitingForManualStart(false);
      targetEndMsRef.current = Date.now() + clamped * 1000;
      pausedRemainingMsRef.current = clamped * 1000;
      [3, 2, 1].forEach((n) => {
        if (clamped > n) spokenCountdownsRef.current.delete(n);
      });
      if (saveAsDefault) {
        const defaultClamped = Math.min(120, Math.max(10, clamped));
        onSaveDefaultRestSeconds(defaultClamped).catch(() => {});
      }
    },
    [saveAsDefault, onSaveDefaultRestSeconds]
  );

  const adjustByDelta = useCallback(
    (delta: number) => {
      const currentMs =
        workoutPaused || waitingForManualStart
          ? pausedRemainingMsRef.current
          : Math.max(0, targetEndMsRef.current - Date.now());
      const currentSec = Math.ceil(currentMs / 1000);
      applyNewSeconds(currentSec + delta);
    },
    [workoutPaused, waitingForManualStart, applyNewSeconds]
  );

  const handleToggleMute = async () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (nextMuted) {
      await stopSpeaking();
    } else {
      unlockSpeechAndAudio();
    }
  };

  const handleToggleSaveDefault = async () => {
    const next = !saveAsDefault;
    setSaveAsDefault(next);
    if (next) {
      const currentSecs = Math.min(120, Math.max(10, remainingSeconds || savedDefaultSeconds));
      await onSaveDefaultRestSeconds(currentSecs);
    }
  };

  const handleApplyPopover = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseInt(customTimeInput, 10);
    if (Number.isFinite(parsed)) {
      applyNewSeconds(parsed);
    }
    setShowEditPopover(false);
  };

  const nextCounterLabel =
    typeof upcomingExerciseNumber === 'number' &&
    typeof totalWorkoutExercises === 'number' &&
    totalWorkoutExercises > 0
      ? `NEXT ${upcomingExerciseNumber}/${totalWorkoutExercises}`
      : sameExerciseNext
        ? `NEXT SET ${upcomingSetNumber}/${upcomingTotalSets}`
        : `NEXT · SET 1/${upcomingTotalSets}`;

  const previewId = upcomingAnimationId || upcomingExerciseId;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rest screen"
      className="fixed inset-0 z-50 bg-[#0C1F15] text-white flex flex-col overflow-hidden"
    >
      {/* Subtle Top Workout Progress Line */}
      <div className="shrink-0 h-1 w-full bg-[#16191F]">
        <div
          className="h-full bg-[#22C55E] transition-all duration-300"
          style={{ width: `${overallProgressPct}%` }}
        />
      </div>

      {/* TOP HALF: Rounded-bottom dark showcase area with NEXT exercise preview */}
      <div className="relative shrink-0 h-[44%] min-h-[250px] max-h-[390px] w-full bg-[#07090B] rounded-b-[32px] border-b border-[#193A28] px-5 pt-4 pb-5 flex flex-col items-center justify-between shadow-2xl">
        {/* Top Row Quick Icons */}
        <div className="w-full max-w-[430px] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              unlockSpeechAndAudio();
              onToggleWorkoutPaused();
            }}
            aria-label={workoutPaused ? 'Resume rest timer' : 'Pause rest timer'}
            className="h-10 px-3 rounded-full bg-[#12161B] border border-[#232A33] text-xs font-bold text-white flex items-center gap-1.5 active:scale-95 transition-all"
          >
            {workoutPaused ? (
              <>
                <Play className="w-3.5 h-3.5 text-[#22C55E] fill-[#22C55E]" />
                <span>Paused</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 text-[#22C55E]" />
                <span>Pause</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                await stopSpeaking();
                onAskCoach(upcomingExerciseName);
              }}
              aria-label="Ask coach about next exercise"
              title="Ask coach"
              className="h-10 w-10 rounded-full bg-[#12161B] border border-[#232A33] text-[#A1A1AA] hover:text-[#22C55E] flex items-center justify-center active:scale-95 transition-all"
            >
              <MessageCircle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Unmute voice' : 'Mute voice'}
              className={`h-10 w-10 rounded-full border flex items-center justify-center active:scale-95 transition-all ${
                muted
                  ? 'bg-[#12161B] border-[#232A33] text-[#A1A1AA]'
                  : 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]'
              }`}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Large Centered Preview ExerciseGif of NEXT Exercise */}
        <div className="flex-1 w-full flex items-center justify-center min-h-0 py-1">
          <div className="h-full max-h-[245px] aspect-square rounded-2xl overflow-hidden bg-[#121417] border border-white/10">
            <ExerciseGif id={previewId} className="w-full h-full" />
          </div>
        </div>

        {langFallbackNotice && (
          <div className="w-full max-w-[430px] text-center text-[10px] text-[#A1A1AA] truncate">
            {langFallbackNotice}
          </div>
        )}
      </div>

      {/* BOTTOM HALF: Rich dark-emerald surface (#0C1F15) */}
      <div className="flex-1 min-h-0 w-full max-w-[430px] mx-auto px-5 pt-5 pb-6 flex flex-col justify-between">
        {/* Top Row: NEXT X/N + Bold Exercise Name + ? Icon (left) & Target Badge (right) */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#4ADE80]">
              {nextCounterLabel}
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="min-w-0 text-[19px] sm:text-[21px] font-extrabold text-white leading-tight truncate">
                {upcomingExerciseName}
              </h2>
              {onInspectUpcoming && (
                <button
                  type="button"
                  onClick={onInspectUpcoming}
                  aria-label={`Inspect ${upcomingExerciseName}`}
                  title="Exercise guide"
                  className="shrink-0 w-7 h-7 rounded-full bg-[#153524] border border-[#22C55E]/40 text-[#4ADE80] hover:bg-[#22C55E]/20 flex items-center justify-center active:scale-95 transition-all"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="shrink-0 pt-3">
            <span className="text-xl sm:text-2xl font-extrabold tabular-nums text-white tracking-tight">
              {formatTargetBadge(upcomingReps)}
            </span>
          </div>
        </div>

        {/* Center: REST Label, Giant Crisp MM:SS Countdown Timer, Compact Edit Rest Time Pill */}
        <div className="flex flex-col items-center justify-center gap-2.5 my-2">
          <div className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#4ADE80]">
            {workoutPaused
              ? 'Paused'
              : waitingForManualStart
                ? 'Ready'
                : 'Rest'}
          </div>

          <button
            type="button"
            onClick={() => {
              setCustomTimeInput(String(remainingSeconds));
              setShowEditPopover(true);
            }}
            aria-label="Rest timer countdown. Tap to edit rest time."
            className="text-[64px] sm:text-[76px] leading-none font-black tabular-nums tracking-tight text-white active:scale-95 transition-transform"
          >
            {formatRestMMSS(remainingSeconds)}
          </button>

          <button
            type="button"
            onClick={() => {
              setCustomTimeInput(String(remainingSeconds));
              setShowEditPopover(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#143322] border border-[#22C55E]/35 text-[11px] font-bold text-[#86EFAC] hover:border-[#4ADE80] active:scale-95 transition-all"
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Edit Rest Time</span>
          </button>
        </div>

        {/* Bottom Dual Pill Buttons: +20s & Skip */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              unlockSpeechAndAudio();
              adjustByDelta(20);
            }}
            className="h-14 rounded-full bg-[#153423] border border-[#22C55E]/35 text-white text-base font-extrabold tabular-nums hover:bg-[#1A402B] active:scale-[0.98] transition-all"
          >
            +20s
          </button>

          <button
            type="button"
            onClick={() => {
              unlockSpeechAndAudio();
              finishRestNow(!waitingForManualStart);
            }}
            className="h-14 rounded-full bg-[#22C55E] text-black text-base font-extrabold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform shadow-lg shadow-[#22C55E]/20"
          >
            {waitingForManualStart ? (
              <>
                <Play className="w-4 h-4 fill-black" />
                <span>Start</span>
              </>
            ) : (
              <>
                <span>Skip</span>
                <SkipForward className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Edit Rest Time Popover (contains Save as default rest time option) */}
      {showEditPopover && (
        <div
          className="fixed inset-0 z-[65] bg-black/75 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setShowEditPopover(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] rounded-t-[28px] bg-[#0F1114] border-t border-x border-[#23272F] px-5 pt-4 pb-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#22C55E]">
                  Rest Settings
                </div>
                <h3 className="text-lg font-extrabold text-white">Edit Rest Time</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEditPopover(false)}
                aria-label="Close edit rest time"
                className="w-9 h-9 rounded-full bg-[#181C22] border border-[#2A2F38] text-[#A1A1AA] hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Stepper + Direct Input */}
            <form onSubmit={handleApplyPopover} className="space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#14171B] border border-[#23272F] p-3">
                <button
                  type="button"
                  onClick={() => {
                    const current = parseInt(customTimeInput, 10) || remainingSeconds;
                    setCustomTimeInput(String(Math.max(MIN_REST, current - 5)));
                  }}
                  aria-label="Decrease rest by 5 seconds"
                  className="h-11 w-11 rounded-xl bg-[#1D2229] border border-[#2A303B] text-white flex items-center justify-center active:scale-95"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="flex items-baseline gap-1">
                  <input
                    type="number"
                    min={MIN_REST}
                    max={MAX_REST}
                    inputMode="numeric"
                    value={customTimeInput}
                    onChange={(e) => setCustomTimeInput(e.target.value)}
                    className="w-20 text-center text-3xl font-extrabold tabular-nums bg-transparent text-white focus:outline-none"
                  />
                  <span className="text-sm font-bold text-[#A1A1AA]">sec</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const current = parseInt(customTimeInput, 10) || remainingSeconds;
                    setCustomTimeInput(String(Math.min(MAX_REST, current + 5)));
                  }}
                  aria-label="Increase rest by 5 seconds"
                  className="h-11 w-11 rounded-xl bg-[#1D2229] border border-[#2A303B] text-white flex items-center justify-center active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Preset Chips */}
              <div className="grid grid-cols-4 gap-2">
                {PRESET_SECONDS.map((preset) => {
                  const active = (parseInt(customTimeInput, 10) || 0) === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCustomTimeInput(String(preset))}
                      className={`h-10 rounded-xl text-xs font-extrabold tabular-nums border transition-colors ${
                        active
                          ? 'bg-[#22C55E] border-[#22C55E] text-black'
                          : 'bg-[#161A20] border-[#23272F] text-[#D4D4D8]'
                      }`}
                    >
                      {preset}s
                    </button>
                  );
                })}
              </div>

              {/* Save as default rest time switch */}
              <div className="rounded-2xl bg-[#14171B] border border-[#23272F] px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">
                    Save as default rest time
                  </div>
                  <div className="text-[11px] text-[#A1A1AA] mt-0.5 tabular-nums">
                    {saveAsDefault
                      ? `Default will update to ${Math.min(120, Math.max(10, parseInt(customTimeInput, 10) || savedDefaultSeconds))}s`
                      : `Current default: ${savedDefaultSeconds}s`}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={saveAsDefault}
                  aria-label="Save as default rest time"
                  onClick={handleToggleSaveDefault}
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
                    saveAsDefault ? 'bg-[#22C55E]' : 'bg-[#2A2F38]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      saveAsDefault ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <button
                type="submit"
                className="w-full h-12 rounded-full bg-[#22C55E] text-black text-sm font-extrabold uppercase tracking-[0.1em] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
              >
                <Check className="w-4 h-4" />
                <span>Apply Rest Time</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
