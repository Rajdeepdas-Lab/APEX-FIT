import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  HelpCircle,
  History,
  Loader2,
  MapPin,
  Pause,
  Play,
  SkipForward,
  SlidersHorizontal,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CustomWorkoutItem, ExperienceLevel, FitnessPlan, FoodNameDisplayMode, PlanExercise, WorkoutDayPlan, WorkoutSessionRecord, WorkoutSettings } from '../types';
import { CustomWorkoutSplit, GpsRunRecord, PlanTrack, SoloProgressStats } from '../types/muscleDrive';
import { resolveActivePlanTrack } from '../data/achievements';
import { BEGINNER_PLAN_30, beginnerDayToWorkoutDayPlan, getNextBeginnerDay } from '../data/beginnerPlan30';
import { getTodayDateKey } from '../utils/calculations';
import {
  EXERCISE_CATEGORY_FILTERS,
  ExerciseCategoryFilter,
  resolveClosestExercise,
  resolveExerciseAnimationId,
} from '../data/exerciseCatalog';
import {
  estimateSetDurationSeconds,
  getBreathingCueForExercise,
  getExerciseGuide,
  getExerciseMet,
} from '../data/exerciseGuide';
import ExerciseFigure, { Exercise, EXERCISES } from './ExerciseFigure';
import { ExerciseGif } from './ExerciseGif';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import { PlanView } from './PlanView';
import { DiscoverView } from './DiscoverView';
import { CustomPlanSection } from './CustomPlanSection';
import { RestScreen } from './RestScreen';
import { GpsRunTracker } from './GpsRunTracker';
import { buildFullDayExercises } from '../utils/workoutDayBuilder';
import {
  DEFAULT_WORKOUT_SETTINGS,
  playSoftChime,
  setKeepAwakeEnabled,
  speakIfIdle,
  speakSequence,
  speakUrgentCue,
  stopSpeaking,
  unlockSpeechAndAudio,
  vibrateOnce,
} from '../services/workoutFeedbackService';

interface WorkoutTabProps {
  plan: FitnessPlan | null;
  planLoading: boolean;
  planError: string | null;
  history: WorkoutSessionRecord[];
  historyLoading: boolean;
  activeSessionDay: WorkoutDayPlan | null;
  userWeightKg: number;
  workoutSettings?: WorkoutSettings;
  foodNameDisplay?: FoodNameDisplayMode;
  onSelectSessionDay: (day: WorkoutDayPlan | null) => void;
  onFinishWorkout: (
    record: Omit<WorkoutSessionRecord, 'id' | 'ownerId' | 'completedAt'>
  ) => Promise<void>;
  onSaveDefaultRestSeconds: (seconds: number) => Promise<void>;
  onAskCoachAboutExercise: (exerciseName: string) => void;
  onRegeneratePlan: () => Promise<void>;
  onEditAnswers: () => void;
  uid?: string;
  soloProgress?: SoloProgressStats;
  activePlanTrack?: PlanTrack;
  onChangePlanTrack?: (track: PlanTrack) => void;
  userExperience?: ExperienceLevel;
  gpsRuns?: GpsRunRecord[];
  openRunTrackerSignal?: number;
  onSaveGpsRun?: (run: Omit<GpsRunRecord, 'id' | 'ownerId'>) => Promise<void>;
  onDeleteGpsRun?: (runId: string) => Promise<void>;
  onStartBeginnerDay?: (day: WorkoutDayPlan, dayNumber: number) => void;
  customWorkouts?: CustomWorkoutItem[];
  customWorkoutsLoading?: boolean;
  onSaveCustomWorkout?: (
    item: Omit<CustomWorkoutItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<void>;
  onDeleteCustomWorkout?: (itemId: string) => Promise<void>;
  onReorderCustomWorkout?: (id: string, direction: 'up' | 'down') => Promise<void>;
  customSplits?: CustomWorkoutSplit[];
  onSaveCustomSplit?: (
    split: Omit<CustomWorkoutSplit, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<void>;
  onDeleteCustomSplit?: (splitId: string) => Promise<void>;
}

type WorkoutPhase = 'get-ready' | 'countdown' | 'set' | 'rest' | 'finished';

interface RestTransitionInfo {
  initialSeconds: number;
  upcomingExerciseIdx: number;
  upcomingSetNum: number;
  sameExerciseNext: boolean;
}

interface WorkoutSummaryData {
  dayTitle: string;
  durationMinutes: number;
  exercisesCompleted: number;
  totalSetsCompleted: number;
  estimatedCalories: number;
  notes: string;
}

function computeEstimatedDayTiming(day: WorkoutDayPlan, restSeconds: number) {
  let setSeconds = 0;
  let totalSets = 0;
  for (const ex of day.exercises) {
    const resolved = resolveClosestExercise(ex.id, ex.name, day.focus);
    const est = estimateSetDurationSeconds(resolved.id, ex.reps);
    setSeconds += est.seconds * ex.sets;
    totalSets += ex.sets;
  }
  const totalRestSeconds = Math.max(0, totalSets - 1) * restSeconds;
  const totalSeconds = setSeconds + totalRestSeconds;
  const minutes = Math.max(1, Math.round(totalSeconds / 60));
  const doneBy = new Date(Date.now() + totalSeconds * 1000).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  return { totalSeconds, totalSets, minutes, doneBy };
}

export const WorkoutTab: React.FC<WorkoutTabProps> = ({
  plan,
  planLoading,
  planError,
  history,
  historyLoading,
  activeSessionDay,
  userWeightKg,
  workoutSettings = DEFAULT_WORKOUT_SETTINGS,
  foodNameDisplay = 'en',
  onSelectSessionDay,
  onFinishWorkout,
  onSaveDefaultRestSeconds,
  onAskCoachAboutExercise,
  onRegeneratePlan,
  onEditAnswers,
  uid = '',
  soloProgress,
  activePlanTrack,
  onChangePlanTrack,
  userExperience,
  gpsRuns = [],
  openRunTrackerSignal = 0,
  onSaveGpsRun,
  onDeleteGpsRun,
  onStartBeginnerDay,
  customWorkouts = [],
  customWorkoutsLoading = false,
  onSaveCustomWorkout,
  onDeleteCustomWorkout,
  onReorderCustomWorkout,
  customSplits = [],
  onSaveCustomSplit,
  onDeleteCustomSplit,
}) => {
  const effectiveTrack: PlanTrack =
    activePlanTrack ?? resolveActivePlanTrack(soloProgress, userExperience);
  const nextBeginnerDay = useMemo(
    () => getNextBeginnerDay(soloProgress?.completedBeginnerDays),
    [soloProgress?.completedBeginnerDays]
  );
  const [subTab, setSubTab] = useState<'plan' | 'discover' | 'custom' | 'mode' | 'library' | 'history'>(
    activeSessionDay ? 'mode' : 'plan'
  );
  const [showRunTracker, setShowRunTracker] = useState(false);
  const [envFilter, setEnvFilter] = useState<'all' | 'home' | 'gym'>('all');
  const [libraryFilter, setLibraryFilter] = useState<string>('All');
  const [selectedLibraryEx, setSelectedLibraryEx] = useState<Exercise | null>(null);

  useEffect(() => {
    if (openRunTrackerSignal > 0) {
      setShowRunTracker(true);
    }
  }, [openRunTrackerSignal]);

  // Unified Workout State Machine
  const [sessionExercises, setSessionExercises] = useState<PlanExercise[]>([]);
  const [phase, setPhase] = useState<WorkoutPhase>('get-ready');
  const [exerciseIdx, setExerciseIdx] = useState(0);
  const [currentSetNum, setCurrentSetNum] = useState(1);
  const [completedSetsByEx, setCompletedSetsByEx] = useState<Record<number, number>>({});
  const [activeSecondsByEx, setActiveSecondsByEx] = useState<Record<number, number>>({});
  const [workoutPaused, setWorkoutPaused] = useState(false);
  const [localMuted, setLocalMuted] = useState(
    !workoutSettings.voiceEnabled || workoutSettings.voiceCueAmount === 'off'
  );

  // Ready-To-Go Countdown (6..1) & Set timer state
  const READY_COUNTDOWN_SECONDS = 6;
  const [countdownSeconds, setCountdownSeconds] = useState(READY_COUNTDOWN_SECONDS);
  const countdownEndMsRef = useRef<number>(0);
  const countdownPausedMsRef = useRef<number>(READY_COUNTDOWN_SECONDS * 1000);
  const spokenCountdownNumsRef = useRef<Set<number>>(new Set());

  const [setTotalSeconds, setSetTotalSeconds] = useState(30);
  const [setSecondsLeft, setSetSecondsLeft] = useState(30);
  const [setTimeUpWaiting, setSetTimeUpWaiting] = useState(false);
  const [setRunId, setSetRunId] = useState(0);
  const setTargetEndMsRef = useRef<number>(Date.now());
  const setPausedRemainingMsRef = useRef<number>(0);
  const setStartedAtMsRef = useRef<number>(Date.now());

  // Rest transition & Modals
  const [restInfo, setRestInfo] = useState<RestTransitionInfo | null>(null);
  const [summaryData, setSummaryData] = useState<WorkoutSummaryData | null>(null);
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [showQuickSettings, setShowQuickSettings] = useState(false);
  const [workoutDetailIdx, setWorkoutDetailIdx] = useState<number | null>(null);
  const pausedBeforeOverlayRef = useRef<boolean>(false);
  const [sessionStartMs, setSessionStartMs] = useState<number>(Date.now());
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);

  // In-set voice cue scheduling refs
  const howToDoneAtMsRef = useRef<number>(0);
  const lastMistakeCueAtMsRef = useRef<number>(0);
  const mistakeCueCountRef = useRef<number>(0);
  const halfwaySpokenRef = useRef<boolean>(false);
  const almostThereSpokenRef = useRef<boolean>(false);
  const setAutoEndedRef = useRef<boolean>(false);

  // Keep local mute synced when global setting changes
  useEffect(() => {
    setLocalMuted(!workoutSettings.voiceEnabled || workoutSettings.voiceCueAmount === 'off');
  }, [workoutSettings.voiceEnabled, workoutSettings.voiceCueAmount]);

  // Initialize session when activeSessionDay starts (straight into READY TO GO! 6s countdown)
  useEffect(() => {
    if (activeSessionDay) {
      unlockSpeechAndAudio();
      setSubTab('mode');
      setSessionExercises(buildFullDayExercises(activeSessionDay).map((e) => ({ ...e })));
      setCountdownSeconds(READY_COUNTDOWN_SECONDS);
      spokenCountdownNumsRef.current.clear();
      countdownEndMsRef.current = Date.now() + READY_COUNTDOWN_SECONDS * 1000;
      countdownPausedMsRef.current = READY_COUNTDOWN_SECONDS * 1000;
      setPhase('countdown');
      setExerciseIdx(0);
      setCurrentSetNum(1);
      setCompletedSetsByEx({});
      setActiveSecondsByEx({});
      setWorkoutPaused(false);
      setRestInfo(null);
      setSummaryData(null);
      setShowSwapModal(false);
      setShowEndConfirm(false);
      setShowQuickSettings(false);
      setWorkoutDetailIdx(null);
      setSessionStartMs(Date.now());
      setFinishError(null);
    }
  }, [activeSessionDay]);

  const currentExercise = sessionExercises[exerciseIdx];
  const totalExercises = sessionExercises.length;
  const currentResolved = currentExercise
    ? resolveClosestExercise(currentExercise.id, currentExercise.name, activeSessionDay?.focus)
    : undefined;
  const currentAnimationId = currentExercise
    ? resolveExerciseAnimationId(currentExercise.id, currentExercise.name, activeSessionDay?.focus)
    : currentResolved?.id || '';

  const totalWorkoutSets = useMemo(
    () => sessionExercises.reduce((sum, ex) => sum + Math.max(1, ex.sets), 0),
    [sessionExercises]
  );
  const completedWorkoutSets = useMemo(
    () => Object.values(completedSetsByEx).reduce((sum, n) => sum + n, 0),
    [completedSetsByEx]
  );
  const overallProgressPct =
    totalWorkoutSets > 0
      ? Math.min(100, Math.round((completedWorkoutSets / totalWorkoutSets) * 100))
      : 0;

  const currentDayTiming = useMemo(() => {
    if (!activeSessionDay || sessionExercises.length === 0) return null;
    return computeEstimatedDayTiming(
      { ...activeSessionDay, exercises: sessionExercises },
      workoutSettings.defaultRestSeconds
    );
  }, [activeSessionDay, sessionExercises, workoutSettings.defaultRestSeconds]);

  const voiceOpts = useMemo(
    () => ({
      voiceEnabled: !localMuted && workoutSettings.voiceCueAmount !== 'off',
      voiceCueAmount: workoutSettings.voiceCueAmount,
      voiceStyle: workoutSettings.voiceStyle,
      voiceSpeed: workoutSettings.voiceSpeed,
      voiceGender: workoutSettings.voiceGender ?? 'male',
      voiceLanguage: workoutSettings.voiceLanguage,
      preferredVoiceURI: workoutSettings.preferredVoiceURI,
    }),
    [localMuted, workoutSettings]
  );

  // Keep screen awake during active workout phases (get-ready, countdown, set, rest)
  useEffect(() => {
    const active = Boolean(activeSessionDay && subTab === 'mode' && phase !== 'finished');
    setKeepAwakeEnabled(active);
    return () => {
      setKeepAwakeEnabled(false);
    };
  }, [activeSessionDay, subTab, phase]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const enterSetPhase = useCallback(
    (targetIdx: number, targetSet: number, exercisesList?: PlanExercise[]) => {
      const list = exercisesList ?? sessionExercises;
      const ex = list[targetIdx];
      if (!ex || !activeSessionDay) return;
      const resolved = resolveClosestExercise(ex.id, ex.name, activeSessionDay.focus);
      const { seconds } = estimateSetDurationSeconds(resolved.id, ex.reps);

      setExerciseIdx(targetIdx);
      setCurrentSetNum(targetSet);
      setSetTotalSeconds(seconds);
      setSetSecondsLeft(seconds);
      setSetTimeUpWaiting(false);
      setAutoEndedRef.current = false;

      howToDoneAtMsRef.current = 0;
      lastMistakeCueAtMsRef.current = 0;
      mistakeCueCountRef.current = 0;
      halfwaySpokenRef.current = false;
      almostThereSpokenRef.current = false;

      setTargetEndMsRef.current = Date.now() + seconds * 1000;
      setPausedRemainingMsRef.current = seconds * 1000;
      setStartedAtMsRef.current = Date.now();
      setSetRunId((n) => n + 1);
      setPhase('set');
    },
    [sessionExercises, activeSessionDay]
  );

  const openSummaryScreen = useCallback(
    (countsMap: Record<number, number>, activeSecMap: Record<number, number>, list: PlanExercise[]) => {
      if (!activeSessionDay) return;
      stopSpeaking();

      const totalSets = Object.values(countsMap).reduce((sum, n) => sum + n, 0);
      const exDone = Object.values(countsMap).filter((n) => n > 0).length;
      const elapsedMinutes = Math.max(1, Math.round((Date.now() - sessionStartMs) / 60000));

      let totalCalories = 0;
      const weight = Math.max(30, userWeightKg || 70);
      list.forEach((ex, idx) => {
        const setsDoneForEx = countsMap[idx] || 0;
        if (setsDoneForEx <= 0) return;
        const resolved = resolveClosestExercise(ex.id, ex.name, activeSessionDay.focus);
        const met = getExerciseMet(resolved.category);
        const trackedSecs = activeSecMap[idx];
        const fallbackSecs = estimateSetDurationSeconds(resolved.id, ex.reps).seconds * setsDoneForEx;
        const secs = trackedSecs && trackedSecs > 0 ? trackedSecs : fallbackSecs;
        totalCalories += met * weight * (secs / 3600);
      });
      const estimatedCalories = Math.max(totalSets > 0 ? 5 : 0, Math.round(totalCalories));

      setSummaryData({
        dayTitle: activeSessionDay.title,
        durationMinutes: elapsedMinutes,
        exercisesCompleted: exDone || 1,
        totalSetsCompleted: totalSets || 1,
        estimatedCalories,
        notes: `${activeSessionDay.focus || 'Workout'} · Est. ${estimatedCalories} kcal`,
      });
      setRestInfo(null);
      setPhase('finished');

      vibrateOnce('medium');
      const finishLine =
        workoutSettings.voiceStyle === 'motivational' ||
        workoutSettings.voiceStyle === 'energetic'
          ? 'Boom! Workout crushed. Incredible effort today!'
          : 'Well done. Workout complete.';
      speakUrgentCue(finishLine, voiceOpts);
    },
    [activeSessionDay, sessionStartMs, userWeightKg, voiceOpts, workoutSettings.voiceStyle]
  );

  const completeCurrentSet = useCallback(
    (countsOverride?: Record<number, number>) => {
      if (!activeSessionDay || !currentExercise) return;
      stopSpeaking();

      const elapsedSec = Math.max(
        1,
        Math.round((Date.now() - setStartedAtMsRef.current) / 1000)
      );
      const nextActiveSecMap = {
        ...activeSecondsByEx,
        [exerciseIdx]: (activeSecondsByEx[exerciseIdx] || 0) + elapsedSec,
      };
      setActiveSecondsByEx(nextActiveSecMap);

      const baseCounts = countsOverride ?? completedSetsByEx;
      const nextCount = Math.min(currentExercise.sets, Math.max(baseCounts[exerciseIdx] || 0, currentSetNum));
      const updatedCounts = { ...baseCounts, [exerciseIdx]: nextCount };
      setCompletedSetsByEx(updatedCounts);

      const hasMoreSetsSameEx = nextCount < currentExercise.sets;
      const hasNextEx = exerciseIdx + 1 < totalExercises;

      if (!hasMoreSetsSameEx && !hasNextEx) {
        openSummaryScreen(updatedCounts, nextActiveSecMap, sessionExercises);
        return;
      }

      const upcomingIdx = hasMoreSetsSameEx ? exerciseIdx : exerciseIdx + 1;
      const upcomingSetNum = hasMoreSetsSameEx ? nextCount + 1 : 1;

      setRestInfo({
        initialSeconds: workoutSettings.defaultRestSeconds,
        upcomingExerciseIdx: upcomingIdx,
        upcomingSetNum,
        sameExerciseNext: hasMoreSetsSameEx,
      });
      setPhase('rest');
    },
    [
      activeSessionDay,
      currentExercise,
      activeSecondsByEx,
      exerciseIdx,
      completedSetsByEx,
      currentSetNum,
      totalExercises,
      sessionExercises,
      workoutSettings.defaultRestSeconds,
      openSummaryScreen,
    ]
  );

  // Start 6-second READY TO GO! countdown phase (before Set 1)
  const startCountdownPhase = useCallback(() => {
    unlockSpeechAndAudio();
    setCountdownSeconds(READY_COUNTDOWN_SECONDS);
    spokenCountdownNumsRef.current.clear();
    countdownEndMsRef.current = Date.now() + READY_COUNTDOWN_SECONDS * 1000;
    countdownPausedMsRef.current = READY_COUNTDOWN_SECONDS * 1000;
    setWorkoutPaused(false);
    setPhase('countdown');
  }, []);

  // Freeze / resume active timer helpers for overlays (? detail sheet / quick settings)
  const pauseForOverlay = useCallback(() => {
    pausedBeforeOverlayRef.current = workoutPaused;
    if (!workoutPaused) {
      stopSpeaking();
      if (phase === 'set') {
        const left = Math.max(0, setTargetEndMsRef.current - Date.now());
        setPausedRemainingMsRef.current = left;
        setSetSecondsLeft(Math.max(0, Math.ceil(left / 1000)));
      } else if (phase === 'countdown') {
        const left = Math.max(0, countdownEndMsRef.current - Date.now());
        countdownPausedMsRef.current = left;
        setCountdownSeconds(Math.max(0, Math.ceil(left / 1000)));
      }
      setWorkoutPaused(true);
    }
  }, [workoutPaused, phase]);

  const resumeFromOverlay = useCallback(() => {
    if (!pausedBeforeOverlayRef.current) {
      if (phase === 'set') {
        setTargetEndMsRef.current = Date.now() + setPausedRemainingMsRef.current;
      } else if (phase === 'countdown') {
        countdownEndMsRef.current = Date.now() + countdownPausedMsRef.current;
      }
      setWorkoutPaused(false);
    }
  }, [phase]);

  const openWorkoutDetailSheet = useCallback(
    (idx: number) => {
      pauseForOverlay();
      setWorkoutDetailIdx(idx);
    },
    [pauseForOverlay]
  );

  const closeWorkoutDetailSheet = useCallback(() => {
    setWorkoutDetailIdx(null);
    resumeFromOverlay();
  }, [resumeFromOverlay]);

  const openQuickSettingsSheet = useCallback(() => {
    pauseForOverlay();
    setShowQuickSettings(true);
  }, [pauseForOverlay]);

  const closeQuickSettingsSheet = useCallback(() => {
    setShowQuickSettings(false);
    resumeFromOverlay();
  }, [resumeFromOverlay]);

  // Global Pause / Resume handling across phases
  const handleToggleWorkoutPaused = useCallback(() => {
    setWorkoutPaused((prev) => {
      const nextPaused = !prev;
      if (nextPaused) {
        stopSpeaking();
        if (phase === 'set') {
          const left = Math.max(0, setTargetEndMsRef.current - Date.now());
          setPausedRemainingMsRef.current = left;
          setSetSecondsLeft(Math.max(0, Math.ceil(left / 1000)));
        } else if (phase === 'countdown') {
          const left = Math.max(0, countdownEndMsRef.current - Date.now());
          countdownPausedMsRef.current = left;
          setCountdownSeconds(Math.max(0, Math.ceil(left / 1000)));
        }
      } else {
        if (phase === 'set') {
          setTargetEndMsRef.current = Date.now() + setPausedRemainingMsRef.current;
        } else if (phase === 'countdown') {
          countdownEndMsRef.current = Date.now() + countdownPausedMsRef.current;
        }
      }
      return nextPaused;
    });
  }, [phase]);

  // Countdown phase ticker (3-2-1 before first set)
  useEffect(() => {
    if (phase !== 'countdown' || workoutPaused) return;

    const tick = () => {
      const msLeft = countdownEndMsRef.current - Date.now();
      const secs = Math.max(0, Math.ceil(msLeft / 1000));
      setCountdownSeconds(secs);
      if (secs >= 1 && secs <= 3 && !spokenCountdownNumsRef.current.has(secs)) {
        spokenCountdownNumsRef.current.add(secs);
        speakUrgentCue(String(secs), voiceOpts);
      }
      if (msLeft <= 0) {
        enterSetPhase(exerciseIdx, currentSetNum);
      }
    };

    tick();
    const interval = window.setInterval(tick, 120);
    const onVis = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [phase, workoutPaused, voiceOpts, enterSetPhase, exerciseIdx, currentSetNum]);

  // Opening Voice Line when entering 'set' phase (speak DURING THE SET)
  useEffect(() => {
    if (phase !== 'set' || !currentExercise || !currentResolved) return;
    if (workoutPaused) return;

    const guide = getExerciseGuide(currentResolved.id);
    const lines: string[] = [];
    const isMotivated =
      workoutSettings.voiceStyle === 'motivational' ||
      workoutSettings.voiceStyle === 'energetic';

    if (currentSetNum === 1) {
      if (exerciseIdx === 0) {
        lines.push(
          isMotivated
            ? 'Let’s lock in! Move with control and stop if you feel any pain.'
            : 'Move gently and stop if you feel any pain.'
        );
      }
      lines.push(
        isMotivated
          ? `Let’s crush ${currentExercise.name}! ${guide.how}`
          : `Let's begin ${currentExercise.name}. ${guide.how}`
      );
    } else {
      lines.push(
        isMotivated
          ? `Set ${currentSetNum}, let’s go! Stay locked in!`
          : `Begin set ${currentSetNum}.`
      );
    }

    let canceled = false;
    speakSequence(lines, voiceOpts).then(() => {
      if (!canceled) {
        howToDoneAtMsRef.current = Date.now();
        lastMistakeCueAtMsRef.current = Date.now();
      }
    });

    return () => {
      canceled = true;
    };
    // Trigger strictly at start of each (phase==='set', exerciseIdx, currentSetNum, setRunId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, exerciseIdx, currentSetNum, setRunId]);

  // Set timer + in-set scheduled gentle cues
  useEffect(() => {
    if (phase !== 'set' || workoutPaused || setTimeUpWaiting) return;
    if (!currentExercise || !currentResolved) return;

    const guide = getExerciseGuide(currentResolved.id);

    const tick = () => {
      const now = Date.now();
      const msLeft = setTargetEndMsRef.current - now;
      const secs = Math.max(0, Math.ceil(msLeft / 1000));
      setSetSecondsLeft(secs);

      // Scheduled mid-set voice cues (never overlapping)
      if (!localMuted && workoutSettings.voiceCueAmount !== 'off' && howToDoneAtMsRef.current > 0) {
        const msSinceHowTo = now - howToDoneAtMsRef.current;
        const isShortSet = setTotalSeconds < 20;
        const isMotivated =
          workoutSettings.voiceStyle === 'motivational' ||
          workoutSettings.voiceStyle === 'energetic';

        // 1. Last 5 seconds encouragement
        if (secs <= 5 && secs >= 3 && !almostThereSpokenRef.current) {
          almostThereSpokenRef.current = true;
          speakSequence(
            [isMotivated ? 'Finish strong! Push through!' : 'Almost there.'],
            voiceOpts
          );
        } else if (
          // 2. Halfway encouragement (sets >= 24s)
          setTotalSeconds >= 24 &&
          secs <= Math.floor(setTotalSeconds / 2) &&
          secs > 7 &&
          !halfwaySpokenRef.current &&
          msSinceHowTo >= 4000
        ) {
          halfwaySpokenRef.current = true;
          lastMistakeCueAtMsRef.current = now;
          speakIfIdle(
            [
              isMotivated
                ? 'Halfway there! Strong pace, keep pushing!'
                : "You're doing well. Keep breathing.",
            ],
            voiceOpts
          );
        } else if (workoutSettings.voiceCueAmount === 'full' && secs > 7) {
          if (currentSetNum === 1) {
            if (isShortSet) {
              // Very short set (<20s): one cue only if time remains
              if (mistakeCueCountRef.current === 0 && msSinceHowTo >= 2500) {
                const m = guide.mistakes[0];
                if (m) {
                  mistakeCueCountRef.current = 1;
                  lastMistakeCueAtMsRef.current = now;
                  speakIfIdle(
                    [
                      isMotivated
                        ? `Watch out for ${m.mistake} — ${m.fix}!`
                        : `A common mistake is ${m.mistake}. To fix it, ${m.fix}.`,
                    ],
                    voiceOpts
                  );
                }
              }
            } else {
              // Normal set: wait after how-to, then one cue every ~12s (9s when fast motivational)
              const firstWaitMs = isMotivated ? 3500 : 5000;
              const repeatIntervalMs = isMotivated ? 9500 : 12000;
              const enoughWaitSinceHowTo = msSinceHowTo >= firstWaitMs;
              const intervalReady =
                mistakeCueCountRef.current === 0
                  ? enoughWaitSinceHowTo
                  : now - lastMistakeCueAtMsRef.current >= repeatIntervalMs;

              if (intervalReady) {
                const idx = mistakeCueCountRef.current;
                const m = guide.mistakes[idx % guide.mistakes.length];
                const line =
                  idx > 0 && idx % 3 === 2
                    ? getBreathingCueForExercise(currentResolved.id)
                    : isMotivated
                    ? `Stay sharp: avoid ${m.mistake} — ${m.fix}!`
                    : `A common mistake is ${m.mistake}. To fix it, ${m.fix}.`;
                mistakeCueCountRef.current += 1;
                lastMistakeCueAtMsRef.current = now;
                speakIfIdle([line], voiceOpts);
              }
            }
          } else {
            // Sets 2+: only ONE reminder cue mid-set
            if (
              mistakeCueCountRef.current === 0 &&
              secs <= Math.ceil(setTotalSeconds * 0.65) &&
              msSinceHowTo >= 3000
            ) {
              const m = guide.mistakes[(currentSetNum - 2) % guide.mistakes.length];
              mistakeCueCountRef.current = 1;
              lastMistakeCueAtMsRef.current = now;
              speakIfIdle(
                [
                  isMotivated
                    ? `Keep it tight! Avoid ${m.mistake} — ${m.fix}!`
                    : `Nice and easy. A common mistake is ${m.mistake}. To fix it, ${m.fix}.`,
                ],
                voiceOpts
              );
            }
          }
        }
      }

      if (msLeft <= 0 && !setAutoEndedRef.current) {
        setAutoEndedRef.current = true;
        stopSpeaking();
        playSoftChime();
        vibrateOnce('light');
        if (workoutSettings.autoEndSet) {
          completeCurrentSet();
        } else {
          setSetTimeUpWaiting(true);
        }
      }
    };

    tick();
    const interval = window.setInterval(tick, 150);
    const onVis = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [
    phase,
    workoutPaused,
    setTimeUpWaiting,
    currentExercise,
    currentResolved,
    currentSetNum,
    setTotalSeconds,
    localMuted,
    workoutSettings.voiceCueAmount,
    workoutSettings.autoEndSet,
    voiceOpts,
    completeCurrentSet,
  ]);

  const handleAdd10SecondsToSet = () => {
    const newLeft = setSecondsLeft + 10;
    setSetTotalSeconds((prev) => Math.max(prev, newLeft));
    setSetSecondsLeft(newLeft);
    setSetTimeUpWaiting(false);
    setAutoEndedRef.current = false;
    setTargetEndMsRef.current = Date.now() + newLeft * 1000;
    setPausedRemainingMsRef.current = newLeft * 1000;
    if (newLeft > 5) almostThereSpokenRef.current = false;
  };

  const handleSkipSet = () => {
    completeCurrentSet();
  };

  const handleSkipExercise = () => {
    stopSpeaking();
    if (!activeSessionDay) return;
    if (exerciseIdx + 1 >= totalExercises) {
      openSummaryScreen(completedSetsByEx, activeSecondsByEx, sessionExercises);
      return;
    }
    setRestInfo({
      initialSeconds: workoutSettings.defaultRestSeconds,
      upcomingExerciseIdx: exerciseIdx + 1,
      upcomingSetNum: 1,
      sameExerciseNext: false,
    });
    setPhase('rest');
  };

  const swapAlternatives = useMemo(() => {
    if (!currentResolved) return EXERCISES.slice(0, 8);
    const sameCat = EXERCISES.filter(
      (e) => e.category === currentResolved.category && e.id !== currentResolved.id
    );
    return sameCat.length > 0
      ? sameCat
      : EXERCISES.filter((e) => e.id !== currentResolved.id);
  }, [currentResolved]);

  const handleSwapExercise = (replacement: Exercise) => {
    stopSpeaking();
    const updated = sessionExercises.map((item, idx) =>
      idx === exerciseIdx
        ? {
            ...item,
            id: replacement.id,
            name: replacement.name,
            formTip: replacement.tip,
          }
        : item
    );
    setSessionExercises(updated);
    setCompletedSetsByEx((prev) => ({ ...prev, [exerciseIdx]: 0 }));
    setShowSwapModal(false);
    enterSetPhase(exerciseIdx, 1, updated);
  };

  const handleSaveSummary = async () => {
    if (!summaryData) return;
    setFinishing(true);
    setFinishError(null);
    try {
      await onFinishWorkout({
        dayTitle: summaryData.dayTitle,
        date: getTodayDateKey(),
        durationMinutes: summaryData.durationMinutes,
        exercisesCompleted: summaryData.exercisesCompleted,
        totalSetsCompleted: summaryData.totalSetsCompleted,
        notes: summaryData.notes,
      });
      await stopSpeaking();
      setSummaryData(null);
      onSelectSessionDay(null);
      setSubTab('history');
    } catch (err) {
      setFinishError(err instanceof Error ? err.message : 'Could not save workout session.');
    } finally {
      setFinishing(false);
    }
  };

  const LIBRARY_CHIPS = useMemo(
    () => [
      'All',
      'Push-ups',
      'Chest',
      'Back',
      'Legs',
      'Core',
      'Cardio',
      'Warm-up',
      'Stretches',
      ...EXERCISE_CATEGORY_FILTERS.filter((c) => c !== 'All'),
    ].filter((v, i, arr) => arr.indexOf(v) === i),
    []
  );

  const GYM_FRIENDLY_IDS = useMemo(
    () =>
      new Set([
        'squat',
        'sumo-squat',
        'lunges',
        'lateral-lunge',
        'step-ups',
        'calf-raises',
        'push-up',
        'diamond-push-up',
        'pike-push-up',
        'bench-dips',
        'glute-bridge',
        'plank',
        'side-plank',
        'leg-raises',
        'russian-twist',
        'reverse-crunch',
        'superman',
      ]),
    []
  );

  const filteredExercises = useMemo(() => {
    return EXERCISES.filter((ex) => {
      if (envFilter === 'gym' && !GYM_FRIENDLY_IDS.has(ex.id)) {
        return false;
      }
      if (libraryFilter === 'All') return true;
      const text = `${ex.id} ${ex.name} ${ex.category} ${ex.muscles}`.toLowerCase();
      switch (libraryFilter) {
        case 'Push-ups':
          return text.includes('push') || ex.id === 'bench-dips';
        case 'Chest':
          return text.includes('chest') || text.includes('pec') || ex.id === 'push-up' || ex.id === 'diamond-push-up';
        case 'Back':
          return text.includes('back') || text.includes('lat') || text.includes('trap') || ex.id === 'superman';
        case 'Legs':
          return (
            text.includes('leg') ||
            text.includes('quad') ||
            text.includes('glute') ||
            text.includes('hamstring') ||
            text.includes('calf') ||
            text.includes('squat') ||
            text.includes('lunge')
          );
        case 'Core':
          return (
            text.includes('core') ||
            text.includes('abs') ||
            text.includes('oblique') ||
            text.includes('plank') ||
            text.includes('crunch') ||
            text.includes('flutter') ||
            text.includes('twist')
          );
        case 'Cardio':
          return (
            text.includes('cardio') ||
            text.includes('burpee') ||
            text.includes('climber') ||
            text.includes('jack') ||
            text.includes('knees') ||
            text.includes('skater') ||
            text.includes('butt-kicks')
          );
        case 'Warm-up':
          return (
            ex.id === 'arm-circles' ||
            ex.id === 'jumping-jack' ||
            ex.id === 'inchworm' ||
            ex.id === 'high-knees' ||
            ex.id === 'butt-kicks' ||
            text.includes('warm')
          );
        case 'Stretches':
          return (
            text.includes('stretch') ||
            ex.id === 'childs-pose' ||
            ex.id === 'cobra-stretch' ||
            ex.id === 'cat-cow'
          );
        default:
          return ex.category === (libraryFilter as ExerciseCategoryFilter);
      }
    });
  }, [libraryFilter, envFilter, GYM_FRIENDLY_IDS]);

  // Countdown ring geometry for Set Screen
  const ringSize = 188;
  const strokeWidth = 10;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const setProgress = Math.min(1, Math.max(0, setSecondsLeft / Math.max(1, setTotalSeconds)));
  const setDashOffset = circumference * (1 - setProgress);

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-2xl font-bold text-white">Workout</h1>
      </div>

      {/* Top Segmented Switcher: My Plan | Discover | Custom */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#0F1114] border border-white/10">
        {[
          { id: 'plan', label: 'My Plan' },
          { id: 'discover', label: 'Discover' },
          { id: 'custom', label: 'Custom' },
        ].map((tab) => {
          const isActive =
            subTab === tab.id ||
            (tab.id === 'custom' && (subTab === 'library' || subTab === 'history')) ||
            (tab.id === 'plan' && subTab === 'mode' && !activeSessionDay);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setShowRunTracker(false);
                setSubTab(tab.id as 'plan' | 'discover' | 'custom');
              }}
              className={`min-h-[42px] rounded-xl text-xs font-extrabold tracking-wide transition-colors whitespace-nowrap ${
                isActive ? 'bg-[#22C55E] text-black' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {showRunTracker && onSaveGpsRun && onDeleteGpsRun ? (
        <GpsRunTracker
          uid={uid}
          userWeightKg={userWeightKg}
          runs={gpsRuns}
          onSaveRun={onSaveGpsRun}
          onDeleteRun={onDeleteGpsRun}
          onBack={() => setShowRunTracker(false)}
        />
      ) : (
        <>
          {subTab === 'plan' && (
            <div className="space-y-4">
              {onSaveGpsRun && onDeleteGpsRun && (
                <button
                  type="button"
                  onClick={() => setShowRunTracker(true)}
                  className="w-full rounded-[20px] bg-[#0F1114] border border-[#1F2937] p-4 flex items-center justify-between gap-3 text-left active:scale-[0.99] transition-transform"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 flex items-center justify-center text-[#22C55E] shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white">GPS Run Tracker</div>
                      <div className="text-xs text-[#A1A1AA] truncate tabular-nums">
                        {gpsRuns.length > 0
                          ? `${gpsRuns.length} private run${gpsRuns.length === 1 ? '' : 's'} logged · Track distance & pace`
                          : 'Track outdoor runs & walks privately with live pace'}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                </button>
              )}

              <PlanView
                plan={plan}
                loading={planLoading}
                error={planError}
                foodNameDisplay={foodNameDisplay}
                activePlanTrack={effectiveTrack}
                onChangePlanTrack={onChangePlanTrack}
                completedBeginnerDays={soloProgress?.completedBeginnerDays || []}
                onRegeneratePlan={onRegeneratePlan}
                onEditAnswers={onEditAnswers}
                onStartWorkout={(day) => onSelectSessionDay(day)}
                onStartBeginnerDay={onStartBeginnerDay}
              />
            </div>
          )}

          {subTab === 'discover' && (
            <DiscoverView onStartWorkout={(day) => onSelectSessionDay(day)} />
          )}

          {subTab === 'custom' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSubTab('library')}
                  className="rounded-2xl bg-[#121417] border border-white/10 hover:border-[#22C55E]/50 p-3.5 flex items-center gap-3 text-left active:scale-[0.98] transition-all"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center shrink-0">
                    <Dumbbell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white">Library</div>
                    <div className="text-[11px] text-[#9CA3AF] tabular-nums">
                      {EXERCISES.length} moves
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('history')}
                  className="rounded-2xl bg-[#121417] border border-white/10 hover:border-[#22C55E]/50 p-3.5 flex items-center gap-3 text-left active:scale-[0.98] transition-all"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center shrink-0">
                    <History className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white">History</div>
                    <div className="text-[11px] text-[#9CA3AF] tabular-nums">
                      {history.length} logged
                    </div>
                  </div>
                </button>
              </div>

              {onSaveCustomWorkout && onDeleteCustomWorkout && onReorderCustomWorkout && (
                <CustomPlanSection
                  items={customWorkouts}
                  loading={customWorkoutsLoading}
                  onSaveItem={onSaveCustomWorkout}
                  onDeleteItem={onDeleteCustomWorkout}
                  onReorderItem={onReorderCustomWorkout}
                  onStartCustomPlan={(day) => onSelectSessionDay(day)}
                  splits={customSplits}
                  onSaveSplit={onSaveCustomSplit}
                  onDeleteSplit={onDeleteCustomSplit}
                />
              )}
            </div>
          )}

      {subTab === 'mode' && (
        <div className="space-y-4">
          {!activeSessionDay ? (
            <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5">
              <div className="flex items-center gap-2.5 mb-3">
                <Dumbbell className="w-5 h-5 text-[#22C55E]" />
                <h2 className="text-base font-bold text-white">Choose a workout to start</h2>
              </div>
              {effectiveTrack === 'beginner30' ? (
                <div className="space-y-2.5">
                  {BEGINNER_PLAN_30.slice(
                    Math.max(0, nextBeginnerDay.dayNumber - 1),
                    Math.min(30, nextBeginnerDay.dayNumber + 5)
                  ).map((bDay) => {
                    const dayPlan = beginnerDayToWorkoutDayPlan(bDay);
                    const fullExercises = buildFullDayExercises(dayPlan);
                    return (
                      <button
                        key={bDay.dayNumber}
                        type="button"
                        onClick={() =>
                          onStartBeginnerDay
                            ? onStartBeginnerDay(dayPlan, bDay.dayNumber)
                            : onSelectSessionDay(dayPlan)
                        }
                        className="w-full min-h-[64px] rounded-2xl bg-[#161616] border border-[#222222] px-4 py-3 flex items-center justify-between gap-3 text-left active:scale-[0.98] transition-transform"
                      >
                        <div className="min-w-0">
                          <div className="text-xs text-[#22C55E] font-semibold">
                            Day {bDay.dayNumber} · Week {bDay.week} · {fullExercises.length} exercises
                          </div>
                          <div className="text-sm font-bold text-white leading-snug">{bDay.title}</div>
                          <div className="text-[11px] text-[#A1A1AA] mt-0.5 tabular-nums">
                            {bDay.focus} · ~{bDay.estimatedMinutes} min · +25 XP
                          </div>
                        </div>
                        <Play className="w-4 h-4 text-[#22C55E] shrink-0 fill-[#22C55E]" />
                      </button>
                    );
                  })}
                </div>
              ) : planLoading ? (
                <div className="py-8 flex flex-col items-center">
                  <Loader2 className="w-6 h-6 animate-spin text-[#22C55E]" />
                  <p className="mt-2 text-xs text-[#A1A1AA]">Loading your workout plan...</p>
                </div>
              ) : planError ? (
                <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{planError}</span>
                </div>
              ) : plan && plan.weeklyWorkouts.length > 0 ? (
                <div className="space-y-2.5">
                  {plan.weeklyWorkouts.map((day) => {
                    const fullExercises = buildFullDayExercises(day);
                    const est = computeEstimatedDayTiming(
                      { ...day, exercises: fullExercises },
                      workoutSettings.defaultRestSeconds
                    );
                    return (
                      <button
                        key={day.dayNumber}
                        type="button"
                        onClick={() => onSelectSessionDay(day)}
                        className="w-full min-h-[64px] rounded-2xl bg-[#161616] border border-[#222222] px-4 py-3 flex items-center justify-between gap-3 text-left active:scale-[0.98] transition-transform"
                      >
                        <div className="min-w-0">
                          <div className="text-xs text-[#22C55E] font-semibold">
                            Day {day.dayNumber} · {fullExercises.length} exercises
                          </div>
                          <div className="text-sm font-bold text-white leading-snug">{day.title}</div>
                          <div className="text-[11px] text-[#A1A1AA] mt-0.5 tabular-nums">
                            About {est.minutes} minutes, done by {est.doneBy}
                          </div>
                        </div>
                        <Play className="w-4 h-4 text-[#22C55E] shrink-0 fill-[#22C55E]" />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[#A1A1AA]">
                  Your workout plan is empty. Open &quot;Plan&quot; to generate one first.
                </p>
              )}
            </div>
          ) : phase === 'get-ready' || phase === 'countdown' ? (
            /* READY TO GO! PRE-START SPLIT SCREEN (get-ready / countdown phase) */
            (() => {
              const readyRingSize = 112;
              const readyStroke = 8;
              const readyRadius = (readyRingSize - readyStroke) / 2;
              const readyCircumference = 2 * Math.PI * readyRadius;
              const displaySec =
                phase === 'get-ready'
                  ? READY_COUNTDOWN_SECONDS
                  : Math.max(0, countdownSeconds);
              const readyProgress = Math.min(
                1,
                Math.max(0, displaySec / READY_COUNTDOWN_SECONDS)
              );
              const readyDashOffset = readyCircumference * (1 - readyProgress);

              return (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Ready to go"
                  className="fixed inset-0 z-50 bg-[#000000] text-white flex flex-col overflow-hidden"
                >
                  {/* Top Half: Large clean ExerciseGif animation centered with subtle quick icons */}
                  <div className="relative h-[50%] min-h-[260px] w-full bg-[#07090B] flex flex-col items-center justify-between px-5 pt-4 pb-5">
                    <div className="w-full max-w-[430px] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          stopSpeaking();
                          onSelectSessionDay(null);
                        }}
                        aria-label="Back to workout plan"
                        className="h-10 px-3 rounded-full bg-[#12161B] border border-[#232A33] text-xs font-bold text-[#D4D4D8] hover:text-white flex items-center gap-1 active:scale-95 transition-all"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Back</span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const next = !localMuted;
                            setLocalMuted(next);
                            if (next) {
                              stopSpeaking();
                            } else {
                              unlockSpeechAndAudio();
                            }
                          }}
                          aria-label={localMuted ? 'Unmute voice' : 'Mute voice'}
                          className={`h-10 w-10 rounded-full border flex items-center justify-center active:scale-95 transition-all ${
                            localMuted
                              ? 'bg-[#12161B] border-[#232A33] text-[#A1A1AA]'
                              : 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]'
                          }`}
                        >
                          {localMuted ? (
                            <VolumeX className="w-4 h-4" />
                          ) : (
                            <Volume2 className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={openQuickSettingsSheet}
                          aria-label="Workout settings"
                          className="h-10 w-10 rounded-full bg-[#12161B] border border-[#232A33] text-[#A1A1AA] hover:text-[#22C55E] flex items-center justify-center active:scale-95 transition-all"
                        >
                          <SlidersHorizontal className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 w-full flex items-center justify-center min-h-0 py-2">
                      {currentAnimationId && (
                        <div className="h-full max-h-[260px] aspect-square rounded-2xl overflow-hidden bg-[#121417] border border-white/10">
                          <ExerciseGif id={currentAnimationId} className="w-full h-full" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bottom Half: Clean #0F1114 Panel */}
                  <div className="flex-1 min-h-0 w-full bg-[#0F1114] rounded-t-[32px] border-t border-[#23272F] px-6 pt-7 pb-8 flex flex-col items-center justify-between text-center shadow-2xl">
                    <div className="w-full max-w-[400px] space-y-2.5">
                      <div className="text-[22px] sm:text-[26px] font-black uppercase tracking-[0.06em] text-[#22C55E]">
                        READY TO GO!
                      </div>

                      <div className="flex items-center justify-center gap-2 px-2">
                        <h2 className="text-lg sm:text-xl font-extrabold uppercase tracking-wide text-white leading-tight break-words">
                          {currentExercise?.name}
                        </h2>
                        {currentExercise && (
                          <button
                            type="button"
                            onClick={() => openWorkoutDetailSheet(exerciseIdx)}
                            aria-label={`Inspect ${currentExercise.name}`}
                            title="Exercise guide"
                            className="shrink-0 w-7 h-7 rounded-full bg-[#181C22] border border-[#2A2F38] text-[#22C55E] hover:border-[#4ADE80] flex items-center justify-center active:scale-95 transition-all"
                          >
                            <HelpCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="text-xs font-semibold text-[#A1A1AA] tabular-nums">
                        {currentExercise?.sets} sets × {currentExercise?.reps}
                        {workoutPaused ? ' · Paused' : ''}
                      </div>
                    </div>

                    {/* Center Countdown Ring + Right > Skip Button */}
                    <div className="w-full max-w-[320px] grid grid-cols-3 items-center my-2">
                      {/* Left subtle Pause/Resume pill to keep ring optically centered */}
                      <div className="flex justify-start">
                        {phase === 'countdown' && (
                          <button
                            type="button"
                            onClick={() => {
                              unlockSpeechAndAudio();
                              handleToggleWorkoutPaused();
                            }}
                            aria-label={workoutPaused ? 'Resume countdown' : 'Pause countdown'}
                            className="h-11 w-11 rounded-full bg-[#181C22] border border-[#2A2F38] text-white flex items-center justify-center active:scale-95 transition-all"
                          >
                            {workoutPaused ? (
                              <Play className="w-4 h-4 text-[#22C55E] fill-[#22C55E]" />
                            ) : (
                              <Pause className="w-4 h-4 text-[#A1A1AA]" />
                            )}
                          </button>
                        )}
                      </div>

                      {/* Large Circular #22C55E Countdown Ring */}
                      <div className="flex justify-center">
                        <button
                          type="button"
                          onClick={() => {
                            if (phase === 'get-ready') {
                              startCountdownPhase();
                            } else {
                              handleToggleWorkoutPaused();
                            }
                          }}
                          aria-label={
                            phase === 'get-ready'
                              ? 'Start countdown'
                              : workoutPaused
                                ? 'Resume countdown'
                                : 'Pause countdown'
                          }
                          className="relative flex items-center justify-center active:scale-95 transition-transform"
                          style={{ width: readyRingSize, height: readyRingSize }}
                        >
                          <svg
                            width={readyRingSize}
                            height={readyRingSize}
                            className="-rotate-90"
                          >
                            <circle
                              cx={readyRingSize / 2}
                              cy={readyRingSize / 2}
                              r={readyRadius}
                              stroke="#1D2229"
                              strokeWidth={readyStroke}
                              fill="none"
                            />
                            <circle
                              cx={readyRingSize / 2}
                              cy={readyRingSize / 2}
                              r={readyRadius}
                              stroke="#22C55E"
                              strokeWidth={readyStroke}
                              strokeLinecap="round"
                              fill="none"
                              strokeDasharray={readyCircumference}
                              strokeDashoffset={readyDashOffset}
                              className="transition-[stroke-dashoffset] duration-150 ease-linear"
                            />
                          </svg>
                          <span className="absolute inset-0 flex items-center justify-center text-4xl font-black tabular-nums text-white">
                            {Math.max(1, displaySec)}
                          </span>
                        </button>
                      </div>

                      {/* Right > Skip Button to start immediately */}
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            unlockSpeechAndAudio();
                            enterSetPhase(exerciseIdx, currentSetNum);
                          }}
                          aria-label="Start exercise immediately"
                          title="Start now"
                          className="h-12 w-12 rounded-full bg-[#22C55E] text-black flex items-center justify-center shadow-lg shadow-[#22C55E]/25 active:scale-95 transition-transform"
                        >
                          <ChevronRight className="w-6 h-6 stroke-[2.75]" />
                        </button>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#71717A] max-w-[300px]">
                      {currentDayTiming
                        ? `About ${currentDayTiming.minutes} min · Stop if you feel pain.`
                        : 'Stop if you feel pain. Not medical advice.'}
                    </p>
                  </div>
                </div>
              );
            })()
          ) : phase === 'finished' && summaryData ? (
            /* SUMMARY SCREEN */
            <div className="rounded-[24px] bg-[#0D0D0D] border border-[#22C55E]/40 p-6 space-y-5">
              <div className="flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/30 flex items-center justify-center mb-3">
                  <Trophy className="w-7 h-7 text-[#22C55E]" />
                </div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#22C55E]">
                  Well Done
                </div>
                <h2 className="text-xl font-bold text-white mt-1">{summaryData.dayTitle}</h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Your workout is saved to History and reflected in Activity.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
                <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
                  <div className="text-lg font-bold text-white">
                    {summaryData.durationMinutes} min
                  </div>
                  <div className="text-[11px] text-[#A1A1AA] mt-0.5">Total Time</div>
                </div>
                <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
                  <div className="text-lg font-bold text-[#22C55E]">
                    {summaryData.totalSetsCompleted}
                  </div>
                  <div className="text-[11px] text-[#A1A1AA] mt-0.5">Sets Done</div>
                </div>
                <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
                  <div className="text-lg font-bold text-[#F97316] flex items-center justify-center gap-1">
                    <Flame className="w-4 h-4" />
                    <span>{summaryData.estimatedCalories}</span>
                  </div>
                  <div className="text-[11px] text-[#A1A1AA] mt-0.5">Est. kcal</div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                  Session notes
                </label>
                <input
                  type="text"
                  maxLength={250}
                  value={summaryData.notes}
                  onChange={(e) =>
                    setSummaryData((prev) => (prev ? { ...prev, notes: e.target.value } : prev))
                  }
                  className="w-full min-h-[46px] rounded-2xl bg-[#161616] border border-[#222222] px-3.5 text-sm text-white focus:outline-none focus:border-[#22C55E]"
                />
              </div>

              {finishError && (
                <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{finishError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveSummary}
                  disabled={finishing}
                  className="w-full min-h-[52px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
                >
                  {finishing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving workout...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Save &amp; finish</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={finishing}
                  onClick={() => {
                    stopSpeaking();
                    setSummaryData(null);
                    onSelectSessionDay(null);
                  }}
                  className="w-full min-h-[46px] rounded-2xl bg-[#161616] border border-[#222222] text-xs font-semibold text-[#A1A1AA]"
                >
                  Discard without saving
                </button>
              </div>
            </div>
          ) : (
            /* 2. SET SCREEN */
            <div className="space-y-4">
              {/* Overall Workout Progress Bar */}
              <div className="space-y-1.5 px-1">
                <div className="flex items-center justify-between text-[11px] text-[#A1A1AA] tabular-nums">
                  <span>
                    Exercise {exerciseIdx + 1} of {totalExercises}
                  </span>
                  <span>{overallProgressPct}% complete</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#161616] overflow-hidden">
                  <div
                    className="h-full bg-[#22C55E] rounded-full transition-all duration-300"
                    style={{ width: `${overallProgressPct}%` }}
                  />
                </div>
              </div>

              {/* Top Controls Header */}
              <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-3.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    unlockSpeechAndAudio();
                    handleToggleWorkoutPaused();
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-white flex items-center gap-1.5"
                >
                  {workoutPaused ? (
                    <>
                      <Play className="w-3.5 h-3.5 text-[#22C55E] fill-[#22C55E]" />
                      <span>Resume</span>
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
                    onClick={() => {
                      const next = !localMuted;
                      setLocalMuted(next);
                      if (next) {
                        stopSpeaking();
                      } else {
                        unlockSpeechAndAudio();
                      }
                    }}
                    aria-label={localMuted ? 'Unmute voice' : 'Mute voice'}
                    className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center ${
                      localMuted
                        ? 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                        : 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]'
                    }`}
                  >
                    {localMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowEndConfirm(true)}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-[#A1A1AA]"
                  >
                    End
                  </button>
                </div>
              </div>

              {/* Main Active Set Card */}
              {currentExercise && currentResolved && (
                <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-5">
                  <div className="text-center space-y-1">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#22C55E] tabular-nums">
                      Set {currentSetNum} of {currentExercise.sets}
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <h2 className="text-xl font-bold text-white">{currentExercise.name}</h2>
                      <button
                        type="button"
                        onClick={() => openWorkoutDetailSheet(exerciseIdx)}
                        aria-label={`Inspect ${currentExercise.name}`}
                        title="Exercise guide"
                        className="shrink-0 w-7 h-7 rounded-full bg-[#181C22] border border-[#2A2F38] text-[#22C55E] hover:border-[#4ADE80] flex items-center justify-center active:scale-95 transition-all"
                      >
                        <HelpCircle className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-sm font-semibold text-[#A1A1AA] tabular-nums">
                      Target: <span className="text-white">{currentExercise.reps}</span>
                    </div>
                  </div>

                  {/* Set Progress Dots */}
                  <div className="flex items-center justify-center gap-2">
                    {Array.from({ length: currentExercise.sets }).map((_, i) => {
                      const setIdx = i + 1;
                      const isDone = setIdx <= (completedSetsByEx[exerciseIdx] || 0);
                      const isCurrent = setIdx === currentSetNum;
                      return (
                        <div
                          key={setIdx}
                          className={`h-2.5 rounded-full transition-all ${
                            isCurrent
                              ? 'w-7 bg-[#22C55E]'
                              : isDone
                                ? 'w-2.5 bg-[#22C55E]/60'
                                : 'w-2.5 bg-[#222222]'
                          }`}
                        />
                      );
                    })}
                  </div>

                  {/* Motion-Matched Exercise Animation */}
                  <div className="w-full max-w-[260px] aspect-square mx-auto rounded-2xl overflow-hidden bg-[#121417] border border-white/10">
                    <ExerciseGif id={currentAnimationId} className="w-full h-full" />
                  </div>

                  {/* Estimated Set Countdown Ring */}
                  <div className="flex flex-col items-center">
                    <div
                      className="relative flex items-center justify-center"
                      style={{ width: ringSize, height: ringSize }}
                    >
                      <svg width={ringSize} height={ringSize} className="-rotate-90">
                        <circle
                          cx={ringSize / 2}
                          cy={ringSize / 2}
                          r={radius}
                          stroke="#161616"
                          strokeWidth={strokeWidth}
                          fill="none"
                        />
                        <circle
                          cx={ringSize / 2}
                          cy={ringSize / 2}
                          r={radius}
                          stroke="#22C55E"
                          strokeWidth={strokeWidth}
                          strokeLinecap="round"
                          fill="none"
                          strokeDasharray={circumference}
                          strokeDashoffset={setDashOffset}
                          className="transition-[stroke-dashoffset] duration-200 ease-linear"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-4xl font-bold tabular-nums text-white">
                          {setSecondsLeft}s
                        </span>
                        <span className="text-[11px] text-[#A1A1AA] mt-1">
                          {workoutPaused
                            ? 'Paused'
                            : setTimeUpWaiting
                              ? 'Tap Done when ready'
                              : 'Estimated set time'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Primary Set Controls: +10s & Done early */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={handleAdd10SecondsToSet}
                      className="min-h-[52px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-bold text-sm tabular-nums active:scale-[0.98]"
                    >
                      +10s
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        unlockSpeechAndAudio();
                        completeCurrentSet();
                      }}
                      className="col-span-2 min-h-[52px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      <span>{setTimeUpWaiting ? 'Done set' : 'Done early'}</span>
                    </button>
                  </div>

                  {/* Extra Controls: Skip set, Skip exercise, Swap exercise */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleSkipSet}
                      className="min-h-[44px] rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-[#A1A1AA] hover:text-white flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      <span>Skip set</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSkipExercise}
                      className="min-h-[44px] rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-[#A1A1AA] hover:text-white flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      <span>Skip ex</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSwapModal(true)}
                      className="min-h-[44px] rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-[#22C55E] flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      <span>Swap</span>
                    </button>
                  </div>
                </div>
              )}

              <p className="text-center text-[11px] text-[#A1A1AA]">
                Stop if you feel pain. Not medical advice.
              </p>
            </div>
          )}
        </div>
      )}

      {subTab === 'library' && (
        <div className="space-y-4">
          {/* Home / Gym Environment Toggle */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#0F1114] border border-[#1F2937]">
            {([
              { id: 'all', label: 'All Moves' },
              { id: 'home', label: 'Home (Bodyweight)' },
              { id: 'gym', label: 'Gym Friendly' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setEnvFilter(opt.id)}
                className={`min-h-[38px] rounded-xl text-[11px] font-semibold transition-colors whitespace-nowrap px-2 ${
                  envFilter === opt.id ? 'bg-[#22C55E] text-black' : 'text-[#A1A1AA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {LIBRARY_CHIPS.map((cat) => {
              const active = libraryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setLibraryFilter(cat)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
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
            {envFilter === 'gym' ? ' · Add dumbbells/barbells for resistance' : ''}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredExercises.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedLibraryEx(ex)}
                className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] overflow-hidden flex flex-col text-left active:scale-[0.99] transition-transform"
              >
                <div className="w-full aspect-square overflow-hidden bg-[#121417]">
                  <ExerciseGif id={ex.id} showBadge className="w-full h-full" />
                </div>
                <div className="p-3.5">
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

          {selectedLibraryEx && (() => {
            const libIndex = filteredExercises.findIndex((item) => item.id === selectedLibraryEx.id);
            const hasPosition = libIndex >= 0;
            return (
              <ExerciseDetailModal
                title={selectedLibraryEx.name}
                catalogId={selectedLibraryEx.id}
                animationId={selectedLibraryEx.id}
                description={getExerciseGuide(selectedLibraryEx.id).how}
                currentIndex={hasPosition ? libIndex + 1 : undefined}
                totalCount={hasPosition ? filteredExercises.length : undefined}
                onPrev={
                  hasPosition && libIndex > 0
                    ? () => setSelectedLibraryEx(filteredExercises[libIndex - 1])
                    : undefined
                }
                onNext={
                  hasPosition && libIndex < filteredExercises.length - 1
                    ? () => setSelectedLibraryEx(filteredExercises[libIndex + 1])
                    : undefined
                }
                onSelectExercise={(targetId) => {
                  const found = EXERCISES.find((e) => e.id === targetId);
                  if (found) setSelectedLibraryEx(found);
                }}
                onClose={() => setSelectedLibraryEx(null)}
              />
            );
          })()}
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
                  {session.notes && (
                    <div className="text-[11px] text-[#A1A1AA] mt-0.5">{session.notes}</div>
                  )}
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
        </>
      )}

      {/* Quiet Rest Screen */}
      {phase === 'rest' && restInfo && sessionExercises[restInfo.upcomingExerciseIdx] && (
        <RestScreen
          initialSeconds={restInfo.initialSeconds}
          savedDefaultSeconds={workoutSettings.defaultRestSeconds}
          workoutSettings={workoutSettings}
          upcomingExerciseId={
            resolveClosestExercise(
              sessionExercises[restInfo.upcomingExerciseIdx].id,
              sessionExercises[restInfo.upcomingExerciseIdx].name,
              activeSessionDay?.focus
            ).id
          }
          upcomingAnimationId={resolveExerciseAnimationId(
            sessionExercises[restInfo.upcomingExerciseIdx].id,
            sessionExercises[restInfo.upcomingExerciseIdx].name,
            activeSessionDay?.focus
          )}
          upcomingExerciseName={sessionExercises[restInfo.upcomingExerciseIdx].name}
          upcomingReps={sessionExercises[restInfo.upcomingExerciseIdx].reps}
          upcomingSetNumber={restInfo.upcomingSetNum}
          upcomingTotalSets={sessionExercises[restInfo.upcomingExerciseIdx].sets}
          upcomingExerciseNumber={restInfo.upcomingExerciseIdx + 1}
          totalWorkoutExercises={totalExercises}
          sameExerciseNext={restInfo.sameExerciseNext}
          overallProgressPct={overallProgressPct}
          workoutPaused={workoutPaused}
          onToggleWorkoutPaused={handleToggleWorkoutPaused}
          onSaveDefaultRestSeconds={onSaveDefaultRestSeconds}
          onInspectUpcoming={() => openWorkoutDetailSheet(restInfo.upcomingExerciseIdx)}
          onCompleteRest={() => {
            const idx = restInfo.upcomingExerciseIdx;
            const setN = restInfo.upcomingSetNum;
            setRestInfo(null);
            enterSetPhase(idx, setN);
          }}
          onAskCoach={(exName) => {
            setExerciseIdx(restInfo.upcomingExerciseIdx);
            setCurrentSetNum(restInfo.upcomingSetNum);
            setRestInfo(null);
            setPhase('get-ready');
            onAskCoachAboutExercise(exName);
          }}
        />
      )}

      {/* In-Workout Exercise Detail Sheet (? auto-pause guide during Ready / Set / Rest) */}
      {workoutDetailIdx !== null && sessionExercises[workoutDetailIdx] && (() => {
        const ex = sessionExercises[workoutDetailIdx];
        const resolved = resolveClosestExercise(ex.id, ex.name, activeSessionDay?.focus);
        const animId = resolveExerciseAnimationId(ex.id, ex.name, activeSessionDay?.focus);
        return (
          <ExerciseDetailModal
            title={ex.name}
            catalogId={resolved.id}
            animationId={animId}
            description={ex.formTip || resolved.tip}
            sets={ex.sets}
            reps={ex.reps}
            restSeconds={ex.restSeconds ?? workoutSettings.defaultRestSeconds}
            currentIndex={workoutDetailIdx + 1}
            totalCount={sessionExercises.length}
            onPrev={
              workoutDetailIdx > 0
                ? () => setWorkoutDetailIdx(workoutDetailIdx - 1)
                : undefined
            }
            onNext={
              workoutDetailIdx < sessionExercises.length - 1
                ? () => setWorkoutDetailIdx(workoutDetailIdx + 1)
                : undefined
            }
            onReplace={() => {
              const target = workoutDetailIdx;
              closeWorkoutDetailSheet();
              if (target === exerciseIdx) {
                setShowSwapModal(true);
              }
            }}
            onUpdateTarget={(nextReps) => {
              setSessionExercises((prev) =>
                prev.map((item, i) =>
                  i === workoutDetailIdx ? { ...item, reps: nextReps } : item
                )
              );
              if (workoutDetailIdx === exerciseIdx && phase === 'set') {
                const { seconds } = estimateSetDurationSeconds(resolved.id, nextReps);
                setSetTotalSeconds(seconds);
                setSetSecondsLeft(seconds);
                setPausedRemainingMsRef.current = seconds * 1000;
                setTargetEndMsRef.current = Date.now() + seconds * 1000;
              }
            }}
            onSelectExercise={(targetId) => {
              const matchIdx = sessionExercises.findIndex(
                (item) =>
                  resolveClosestExercise(item.id, item.name, activeSessionDay?.focus).id ===
                  targetId
              );
              if (matchIdx >= 0) {
                setWorkoutDetailIdx(matchIdx);
              }
            }}
            onClose={closeWorkoutDetailSheet}
          />
        );
      })()}

      {/* Quick Workout Settings Sheet (from READY TO GO! screen gear icon) */}
      {showQuickSettings && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-end justify-center"
          onClick={closeQuickSettingsSheet}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] rounded-t-[28px] bg-[#0F1114] border-t border-x border-[#23272F] px-5 pt-4 pb-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#22C55E]">
                  Quick Settings
                </div>
                <h3 className="text-lg font-extrabold text-white">Workout Coaching</h3>
              </div>
              <button
                type="button"
                onClick={closeQuickSettingsSheet}
                aria-label="Close workout settings"
                className="w-9 h-9 rounded-full bg-[#181C22] border border-[#2A2F38] text-[#A1A1AA] hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-2xl bg-[#14171B] border border-[#23272F] px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-white">Voice coaching</div>
                  <div className="text-[11px] text-[#A1A1AA] mt-0.5 capitalize">
                    {localMuted ? 'Muted for this workout' : `${workoutSettings.voiceStyle} · ${workoutSettings.voiceCueAmount}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !localMuted;
                    setLocalMuted(next);
                    if (next) stopSpeaking();
                    else unlockSpeechAndAudio();
                  }}
                  className={`h-9 px-3.5 rounded-full text-xs font-bold border ${
                    localMuted
                      ? 'bg-[#181C22] border-[#2A2F38] text-[#A1A1AA]'
                      : 'bg-[#22C55E]/20 border-[#22C55E]/40 text-[#4ADE80]'
                  }`}
                >
                  {localMuted ? 'Off' : 'On'}
                </button>
              </div>

              <div className="rounded-2xl bg-[#14171B] border border-[#23272F] px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-white">Default rest time</div>
                  <div className="text-[11px] text-[#A1A1AA] mt-0.5 tabular-nums">
                    {workoutSettings.defaultRestSeconds}s between sets
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {[20, 30, 45, 60].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        onSaveDefaultRestSeconds(sec).catch(() => {});
                      }}
                      className={`h-8 px-2.5 rounded-lg text-[11px] font-bold tabular-nums border ${
                        workoutSettings.defaultRestSeconds === sec
                          ? 'bg-[#22C55E] border-[#22C55E] text-black'
                          : 'bg-[#181C22] border-[#2A2F38] text-[#D4D4D8]'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={closeQuickSettingsSheet}
              className="w-full h-12 rounded-full bg-[#22C55E] text-black text-sm font-extrabold uppercase tracking-[0.1em]"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Swap Exercise Bottom Sheet */}
      {showSwapModal && currentResolved && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowSwapModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-4 max-h-[80vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase text-[#22C55E]">
                  Swap Exercise ({currentResolved.category})
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Pick a {currentResolved.category.toLowerCase()} replacement
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSwapModal(false)}
                aria-label="Close swap dialog"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center text-[#A1A1AA]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {swapAlternatives.map((alt) => (
                <button
                  key={alt.id}
                  type="button"
                  onClick={() => handleSwapExercise(alt)}
                  className="w-full min-h-[56px] rounded-2xl bg-[#161616] border border-[#222222] px-4 py-3 text-left flex items-center justify-between gap-3 active:scale-[0.98]"
                >
                  <div>
                    <div className="text-sm font-bold text-white">{alt.name}</div>
                    <div className="text-xs text-[#A1A1AA] mt-0.5">{alt.muscles}</div>
                  </div>
                  <ArrowLeftRight className="w-4 h-4 text-[#22C55E] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* End Workout Confirmation Modal */}
      {showEndConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowEndConfirm(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-4"
          >
            <div>
              <h3 className="text-lg font-bold text-white">End workout?</h3>
              <p className="text-xs text-[#A1A1AA] mt-1 leading-relaxed">
                You have completed {completedWorkoutSets} of {totalWorkoutSets} sets so far.
              </p>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowEndConfirm(false);
                  openSummaryScreen(completedSetsByEx, activeSecondsByEx, sessionExercises);
                }}
                className="w-full min-h-[48px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm"
              >
                Save progress &amp; finish
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowEndConfirm(false);
                  stopSpeaking();
                  onSelectSessionDay(null);
                }}
                className="w-full min-h-[46px] rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 font-semibold text-sm"
              >
                Discard workout
              </button>
              <button
                type="button"
                onClick={() => setShowEndConfirm(false)}
                className="w-full min-h-[44px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-sm"
              >
                Keep going
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
