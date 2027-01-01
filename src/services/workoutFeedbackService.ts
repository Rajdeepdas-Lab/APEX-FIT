import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { KeepAwake } from '@capacitor-community/keep-awake';
import {
  WorkoutCueAmount,
  WorkoutSettings,
  WorkoutVoiceGender,
  WorkoutVoiceLanguage,
  WorkoutVoiceSpeed,
  WorkoutVoiceStyle,
} from '../types';

export const DEFAULT_WORKOUT_SETTINGS: WorkoutSettings = {
  defaultRestSeconds: 20,
  autoEndSet: true,
  autoStartNextSet: true,
  voiceEnabled: true,
  voiceCueAmount: 'full',
  voiceStyle: 'motivational',
  voiceSpeed: 'fast',
  voiceGender: 'male',
  voiceLanguage: 'en-IN',
  preferredVoiceURI: '',
};

export interface InstalledVoiceOption {
  id: string;
  name: string;
  lang: string;
  nativeIndex?: number;
}

export function resolveWorkoutSettings(partial?: Partial<WorkoutSettings>): WorkoutSettings {
  const rawRest = Number(partial?.defaultRestSeconds);
  const defaultRestSeconds = Number.isFinite(rawRest)
    ? Math.min(120, Math.max(10, Math.round(rawRest)))
    : DEFAULT_WORKOUT_SETTINGS.defaultRestSeconds;

  const voiceCueAmount: WorkoutCueAmount =
    partial?.voiceCueAmount === 'full' ||
    partial?.voiceCueAmount === 'fewer' ||
    partial?.voiceCueAmount === 'off'
      ? partial.voiceCueAmount
      : DEFAULT_WORKOUT_SETTINGS.voiceCueAmount;

  const voiceStyle: WorkoutVoiceStyle =
    partial?.voiceStyle === 'motivational' ||
    partial?.voiceStyle === 'gentle' ||
    partial?.voiceStyle === 'normal' ||
    partial?.voiceStyle === 'energetic'
      ? partial.voiceStyle
      : DEFAULT_WORKOUT_SETTINGS.voiceStyle;

  const voiceSpeed: WorkoutVoiceSpeed =
    partial?.voiceSpeed === 'slow' ||
    partial?.voiceSpeed === 'normal' ||
    partial?.voiceSpeed === 'fast'
      ? partial.voiceSpeed
      : DEFAULT_WORKOUT_SETTINGS.voiceSpeed;

  const voiceGender: WorkoutVoiceGender =
    partial?.voiceGender === 'male' ||
    partial?.voiceGender === 'female' ||
    partial?.voiceGender === 'auto'
      ? partial.voiceGender
      : DEFAULT_WORKOUT_SETTINGS.voiceGender ?? 'male';

  const voiceLanguage: WorkoutVoiceLanguage =
    partial?.voiceLanguage === 'bn-IN' || partial?.voiceLanguage === 'en-IN'
      ? partial.voiceLanguage
      : DEFAULT_WORKOUT_SETTINGS.voiceLanguage;

  return {
    defaultRestSeconds,
    autoEndSet:
      typeof partial?.autoEndSet === 'boolean'
        ? partial.autoEndSet
        : DEFAULT_WORKOUT_SETTINGS.autoEndSet,
    autoStartNextSet:
      typeof partial?.autoStartNextSet === 'boolean'
        ? partial.autoStartNextSet
        : DEFAULT_WORKOUT_SETTINGS.autoStartNextSet,
    voiceEnabled:
      typeof partial?.voiceEnabled === 'boolean'
        ? partial.voiceEnabled
        : DEFAULT_WORKOUT_SETTINGS.voiceEnabled,
    voiceCueAmount,
    voiceStyle,
    voiceSpeed,
    voiceGender,
    voiceLanguage,
    preferredVoiceURI:
      typeof partial?.preferredVoiceURI === 'string'
        ? partial.preferredVoiceURI.slice(0, 200)
        : '',
  };
}

export function getVoiceParams(
  style: WorkoutVoiceStyle,
  speed: WorkoutVoiceSpeed,
  gender: WorkoutVoiceGender = 'male',
  matchedExplicitMaleVoice = false
): { rate: number; pitch: number; volume: number; pauseMs: number } {
  const preset =
    style === 'motivational'
      ? { rate: 1.12, pitch: 0.98, volume: 1.0, pauseMs: 100 }
      : style === 'energetic'
      ? { rate: 1.15, pitch: 1.02, volume: 1.0, pauseMs: 130 }
      : style === 'normal'
      ? { rate: 1.0, pitch: 1.0, volume: 0.95, pauseMs: 240 }
      : { rate: 0.86, pitch: 1.0, volume: 0.9, pauseMs: 380 };

  const speedFactor = speed === 'slow' ? 0.86 : speed === 'fast' ? 1.16 : 1.0;
  // If browser/device only has a neutral/female voice when 'male' is requested, deepen pitch more cleanly
  const genderPitchOffset =
    gender === 'male'
      ? matchedExplicitMaleVoice
        ? -0.05
        : -0.14
      : gender === 'female'
      ? 0.08
      : 0;

  return {
    rate: Math.min(1.42, Math.max(0.72, Number((preset.rate * speedFactor).toFixed(2)))),
    pitch: Math.min(1.22, Math.max(0.78, Number((preset.pitch + genderPitchOffset).toFixed(2)))),
    volume: preset.volume,
    pauseMs: preset.pauseMs,
  };
}

let speechGenerationId = 0;
let isSpeakingNow = false;
let cachedBengaliAvailable: boolean | null = null;
let wakeLockSentinel: WakeLockSentinel | null = null;
let keepAwakeWanted = false;
let visibilityListenerAttached = false;
let lastWebCancelAtMs = 0;
let webSpeechUnlocked = false;
let sharedAudioCtx: AudioContext | null = null;
const activeUtterances = new Set<SpeechSynthesisUtterance>();

export function isVoiceSpeaking(): boolean {
  return isSpeakingNow;
}

function getOrCreateAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * Call synchronously inside user tap handlers (Start, Resume, Test voice, Skip)
 * so mobile browsers and WebViews allow subsequent timer-driven voice & chime playback.
 */
export function unlockSpeechAndAudio(withSilentUtterance = true): void {
  if (typeof window === 'undefined') return;
  getOrCreateAudioContext();

  if (Capacitor.isNativePlatform()) return;
  if (!('speechSynthesis' in window)) return;

  try {
    const synth = window.speechSynthesis;
    if (synth.paused) synth.resume();

    if (withSilentUtterance && !webSpeechUnlocked && !synth.speaking && !synth.pending) {
      webSpeechUnlocked = true;
      const silent = new SpeechSynthesisUtterance(' ');
      silent.volume = 0;
      silent.rate = 10;
      activeUtterances.add(silent);
      silent.onend = () => activeUtterances.delete(silent);
      silent.onerror = () => activeUtterances.delete(silent);
      synth.speak(silent);
    } else if (!withSilentUtterance) {
      webSpeechUnlocked = true;
    }
  } catch {
    // Ignore unlock failures
  }
}

async function getWebVoicesWithWait(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const synth = window.speechSynthesis;
  const current = synth.getVoices();
  if (current.length > 0) return current;

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener?.('voiceschanged', finish);
      resolve(synth.getVoices());
    };
    synth.addEventListener?.('voiceschanged', finish);
    window.setTimeout(finish, 450);
  });
}

const MALE_VOICE_RE =
  /(male|man|boy|prabhat|ravi|rishi|hemant|madhur|daniel|alex|fred|arthur|oliver|george|james|ryan|guy|david|mark|aaron|thomas|gordon|lee|andrew|brian|christopher|eric|roger|steffan|en-in-x-end|en-in-x-ene|en-gb-x-gbd|en-us-x-tpd|en-us-x-iol)/;
const FEMALE_VOICE_RE =
  /(female|woman|girl|neerja|heera|priya|kalpana|swara|veena|lekha|samantha|ava|serena|aria|jenny|zira|karen|moira|tessa|kate|victoria|susan|hazel|libby|sonia|en-in-x-ena|en-in-x-enc|en-gb-x-gba|en-us-x-tpf)/;

function isExplicitMaleVoiceName(name: string): boolean {
  return MALE_VOICE_RE.test(name.toLowerCase());
}

function scoreNaturalVoice(
  name: string,
  lang: string,
  targetLang: WorkoutVoiceLanguage,
  gender: WorkoutVoiceGender = 'male'
): number {
  const n = name.toLowerCase();
  const l = lang.toLowerCase();
  let score = 0;

  if (l === targetLang.toLowerCase()) score += 30;
  else if (l.startsWith(targetLang.slice(0, 2).toLowerCase())) score += 20;
  else if (targetLang === 'en-IN' && l.startsWith('en')) score += 15;
  else score -= 40;

  if (/(natural|neural|online|google|prabhat|ravi|rishi|neerja|veena)/.test(n)) {
    score += 15;
  }

  if (gender === 'male') {
    if (MALE_VOICE_RE.test(n)) score += 80;
    if (FEMALE_VOICE_RE.test(n)) score -= 70;
  } else if (gender === 'female') {
    if (FEMALE_VOICE_RE.test(n)) score += 80;
    if (MALE_VOICE_RE.test(n)) score -= 70;
  }

  if (/(espeak|robot)/.test(n)) {
    score -= 50;
  }
  return score;
}

export async function getInstalledVoices(
  targetLanguage?: WorkoutVoiceLanguage,
  gender: WorkoutVoiceGender = 'male'
): Promise<InstalledVoiceOption[]> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { voices } = await TextToSpeech.getSupportedVoices().catch(() => ({
        voices: [] as SpeechSynthesisVoice[],
      }));
      const mapped = voices.map((v, idx) => ({
        id: v.voiceURI || `${v.name}__${idx}`,
        name: v.name || `Voice ${idx + 1}`,
        lang: v.lang || 'en-IN',
        nativeIndex: idx,
      }));
      if (!targetLanguage) return mapped;
      const prefix = targetLanguage.slice(0, 2).toLowerCase();
      return mapped
        .filter((v) => v.lang.toLowerCase().startsWith(prefix) || v.lang.toLowerCase().startsWith('en'))
        .sort(
          (a, b) =>
            scoreNaturalVoice(b.name, b.lang, targetLanguage, gender) -
            scoreNaturalVoice(a.name, a.lang, targetLanguage, gender)
        );
    }

    const voices = await getWebVoicesWithWait();
    const mapped: InstalledVoiceOption[] = voices.map((v) => ({
      id: v.voiceURI || v.name,
      name: v.name,
      lang: v.lang,
    }));
    if (!targetLanguage) return mapped;
    const prefix = targetLanguage.slice(0, 2).toLowerCase();
    return mapped
      .filter((v) => v.lang.toLowerCase().startsWith(prefix) || v.lang.toLowerCase().startsWith('en'))
      .sort(
        (a, b) =>
          scoreNaturalVoice(b.name, b.lang, targetLanguage, gender) -
          scoreNaturalVoice(a.name, a.lang, targetLanguage, gender)
      );
  } catch {
    return [];
  }
}

export async function checkBengaliVoiceAvailable(forceRefresh = false): Promise<boolean> {
  if (cachedBengaliAvailable !== null && !forceRefresh) {
    return cachedBengaliAvailable;
  }

  try {
    if (Capacitor.isNativePlatform()) {
      const supported = await TextToSpeech.isLanguageSupported({ lang: 'bn-IN' }).catch(
        () => ({ supported: false })
      );
      if (supported.supported) {
        cachedBengaliAvailable = true;
        return true;
      }
      const { languages } = await TextToSpeech.getSupportedLanguages().catch(() => ({
        languages: [] as string[],
      }));
      const found = languages.some((l) => l.toLowerCase().startsWith('bn'));
      cachedBengaliAvailable = found;
      return found;
    }

    const voices = await getWebVoicesWithWait();
    const found = voices.some((v) => (v.lang || '').toLowerCase().startsWith('bn'));
    cachedBengaliAvailable = found;
    return found;
  } catch {
    cachedBengaliAvailable = false;
    return false;
  }
}

export async function resolveEffectiveSpeechLanguage(
  requested: WorkoutVoiceLanguage
): Promise<{ lang: WorkoutVoiceLanguage; fellBackToEnglish: boolean }> {
  if (requested !== 'bn-IN') {
    return { lang: 'en-IN', fellBackToEnglish: false };
  }
  const hasBn = await checkBengaliVoiceAvailable();
  if (hasBn) {
    return { lang: 'bn-IN', fellBackToEnglish: false };
  }
  return { lang: 'en-IN', fellBackToEnglish: true };
}

export async function stopSpeaking(): Promise<void> {
  speechGenerationId += 1;
  isSpeakingNow = false;
  activeUtterances.clear();

  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
        lastWebCancelAtMs = Date.now();
      }
    }
  } catch {
    // Ignore browser synthesis errors
  }

  try {
    if (Capacitor.isNativePlatform()) {
      await TextToSpeech.stop();
    }
  } catch {
    // Ignore native stop errors
  }
}

function splitSentences(text: string): string[] {
  const parts = text
    .split(/(?<=[.!?])\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text.trim()];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function speakSingleSentence(
  text: string,
  lang: WorkoutVoiceLanguage,
  style: WorkoutVoiceStyle,
  speed: WorkoutVoiceSpeed,
  preferredVoiceURI: string | undefined,
  gender: WorkoutVoiceGender,
  genId: number
): Promise<{ spoken: boolean; voiceLabel?: string }> {
  const clean = text.trim();
  if (!clean || genId !== speechGenerationId) return { spoken: false };

  if (Capacitor.isNativePlatform()) {
    const installed = await getInstalledVoices(lang, gender);
    if (genId !== speechGenerationId) return { spoken: false };

    const selected = preferredVoiceURI
      ? installed.find((v) => v.id === preferredVoiceURI)
      : installed[0];
    const isMaleMatched = selected ? isExplicitMaleVoiceName(selected.name) : false;
    const params = getVoiceParams(style, speed, gender, isMaleMatched);

    if (selected?.nativeIndex !== undefined) {
      try {
        await TextToSpeech.speak({
          text: clean,
          lang: selected.lang || lang,
          rate: params.rate,
          pitch: params.pitch,
          volume: params.volume,
          voice: selected.nativeIndex,
          category: 'playback',
        });
        return { spoken: true, voiceLabel: selected.name };
      } catch {
        // Fallback below if device rejects voice index
      }
    }

    if (genId !== speechGenerationId) return { spoken: false };

    try {
      await TextToSpeech.speak({
        text: clean,
        lang,
        rate: params.rate,
        pitch: params.pitch,
        volume: params.volume,
        category: 'playback',
      });
      return { spoken: true, voiceLabel: lang };
    } catch {
      if (genId !== speechGenerationId) return { spoken: false };
      try {
        await TextToSpeech.speak({
          text: clean,
          lang: 'en-US',
          rate: params.rate,
          pitch: params.pitch,
          volume: params.volume,
          category: 'playback',
        });
        return { spoken: true, voiceLabel: 'en-US' };
      } catch {
        return { spoken: false };
      }
    }
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { spoken: false };
  }

  // Chromium drops utterances immediately after synth.cancel() unless we give it ~65ms to flush
  const msSinceCancel = Date.now() - lastWebCancelAtMs;
  if (msSinceCancel < 65) {
    await sleep(65 - msSinceCancel);
    if (genId !== speechGenerationId) return { spoken: false };
  }

  const synth = window.speechSynthesis;
  const cachedVoices = synth.getVoices();
  const voices = cachedVoices.length > 0 ? cachedVoices : await getWebVoicesWithWait();
  if (genId !== speechGenerationId) return { spoken: false };

  const explicit = preferredVoiceURI
    ? voices.find((v) => (v.voiceURI || v.name) === preferredVoiceURI)
    : undefined;
  const preferredVoice =
    explicit ||
    voices
      .filter((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()) || v.lang.toLowerCase().startsWith('en'))
      .slice()
      .sort(
        (a, b) =>
          scoreNaturalVoice(b.name, b.lang, lang, gender) -
          scoreNaturalVoice(a.name, a.lang, lang, gender)
      )[0] ||
    voices[0];

  const isMaleMatched = preferredVoice ? isExplicitMaleVoiceName(preferredVoice.name) : false;
  const params = getVoiceParams(style, speed, gender, isMaleMatched);

  const attemptWebSpeak = (useVoice: SpeechSynthesisVoice | undefined, fallbackLang: string) =>
    new Promise<boolean>((resolve) => {
      if (genId !== speechGenerationId) {
        resolve(false);
        return;
      }

      let settled = false;
      let started = false;
      const utterance = new SpeechSynthesisUtterance(clean);
      activeUtterances.add(utterance);

      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        activeUtterances.delete(utterance);
        window.clearTimeout(safetyTimer);
        window.clearTimeout(startWatchdog);
        window.clearInterval(resumeKeepAlive);
        resolve(ok);
      };

      const wordCount = Math.max(1, clean.split(/\s+/).length);
      const estimatedMs = Math.max(2400, Math.round((wordCount * 580) / params.rate) + 1400);
      const safetyTimer = window.setTimeout(() => finish(started), estimatedMs);

      // If browser never starts speaking within 1500ms, cancel the stalled utterance before retrying fallback
      const startWatchdog = window.setTimeout(() => {
        if (!started && !synth.speaking) {
          try {
            synth.cancel();
            lastWebCancelAtMs = Date.now();
          } catch {
            // ignore
          }
          finish(false);
        }
      }, 1500);

      const resumeKeepAlive = window.setInterval(() => {
        if (synth.paused && synth.speaking) {
          try {
            synth.resume();
          } catch {
            // ignore
          }
        }
      }, 3000);

      utterance.lang = useVoice?.lang || fallbackLang;
      if (useVoice) utterance.voice = useVoice;
      utterance.rate = params.rate;
      utterance.pitch = params.pitch;
      utterance.volume = params.volume;
      utterance.onstart = () => {
        started = true;
        window.clearTimeout(startWatchdog);
      };
      utterance.onend = () => finish(true);
      utterance.onerror = () => finish(false);

      try {
        if (synth.paused) synth.resume();
        synth.speak(utterance);
      } catch {
        finish(false);
      }
    });

  const okPrimary = await attemptWebSpeak(preferredVoice, preferredVoice?.lang || lang);
  if (okPrimary) {
    return { spoken: true, voiceLabel: preferredVoice?.name || lang };
  }

  if (genId !== speechGenerationId) return { spoken: false };

  // Flush Chromium cancel queue before attempting the fallback voice
  const waitMs = 65 - (Date.now() - lastWebCancelAtMs);
  if (waitMs > 0) {
    await sleep(waitMs);
    if (genId !== speechGenerationId) return { spoken: false };
  }

  // Fallback with en-US & browser default voice if preferred voice/en-IN failed
  const okFallback = await attemptWebSpeak(undefined, 'en-US');
  return { spoken: okFallback, voiceLabel: okFallback ? 'System default (en-US)' : undefined };
}

export interface SpeakOptions {
  voiceEnabled: boolean;
  voiceCueAmount?: WorkoutCueAmount;
  voiceStyle?: WorkoutVoiceStyle;
  voiceSpeed: WorkoutVoiceSpeed;
  voiceGender?: WorkoutVoiceGender;
  voiceLanguage: WorkoutVoiceLanguage;
  preferredVoiceURI?: string;
  onLanguageFallback?: (message: string) => void;
  bypassEnabledCheck?: boolean;
}

export interface SpeakResult {
  spoken: boolean;
  voiceLabel?: string;
}

export async function speakSequence(
  lines: string[],
  options: SpeakOptions
): Promise<SpeakResult> {
  if (
    !options.bypassEnabledCheck &&
    (!options.voiceEnabled || options.voiceCueAmount === 'off')
  ) {
    await stopSpeaking();
    return { spoken: false };
  }

  await stopSpeaking();
  const myGen = speechGenerationId;
  isSpeakingNow = true;
  let spokenAny = false;
  let usedVoiceLabel: string | undefined;

  try {
    const { lang, fellBackToEnglish } =
      options.voiceLanguage === 'bn-IN'
        ? await resolveEffectiveSpeechLanguage(options.voiceLanguage)
        : { lang: 'en-IN' as WorkoutVoiceLanguage, fellBackToEnglish: false };
    if (myGen !== speechGenerationId) return { spoken: false };

    if (fellBackToEnglish) {
      options.onLanguageFallback?.(
        'Bengali voice is not installed on this device. Using English instead.'
      );
    }

    const gender = options.voiceGender ?? 'male';
    const style = options.voiceStyle ?? 'motivational';
    const params = getVoiceParams(style, options.voiceSpeed, gender);

    const flattened: string[] = [];
    for (const line of lines) {
      for (const sentence of splitSentences(line)) {
        flattened.push(sentence);
      }
    }

    for (let i = 0; i < flattened.length; i++) {
      if (myGen !== speechGenerationId) return { spoken: spokenAny, voiceLabel: usedVoiceLabel };
      const res = await speakSingleSentence(
        flattened[i],
        lang,
        style,
        options.voiceSpeed,
        options.preferredVoiceURI,
        gender,
        myGen
      );
      if (res.spoken) {
        spokenAny = true;
        if (res.voiceLabel) usedVoiceLabel = res.voiceLabel;
      }
      if (myGen !== speechGenerationId) return { spoken: spokenAny, voiceLabel: usedVoiceLabel };
      if (i < flattened.length - 1 && params.pauseMs > 0) {
        await sleep(params.pauseMs);
      }
    }
    return { spoken: spokenAny, voiceLabel: usedVoiceLabel };
  } finally {
    if (myGen === speechGenerationId) {
      isSpeakingNow = false;
    }
  }
}

export async function speakIfIdle(
  lines: string[],
  options: SpeakOptions
): Promise<boolean> {
  if (isSpeakingNow) return false;
  const res = await speakSequence(lines, options);
  return res.spoken;
}

export async function speakUrgentCue(
  text: string,
  options: SpeakOptions
): Promise<void> {
  if (
    !options.bypassEnabledCheck &&
    (!options.voiceEnabled || options.voiceCueAmount === 'off')
  ) {
    return;
  }
  await stopSpeaking();
  const myGen = speechGenerationId;
  isSpeakingNow = true;

  try {
    const lang: WorkoutVoiceLanguage =
      options.voiceLanguage === 'bn-IN' && cachedBengaliAvailable === true
        ? 'bn-IN'
        : 'en-IN';
    const gender = options.voiceGender ?? 'male';
    const style = options.voiceStyle ?? 'motivational';
    await speakSingleSentence(
      text,
      lang,
      style,
      options.voiceSpeed,
      options.preferredVoiceURI,
      gender,
      myGen
    );
  } finally {
    if (myGen === speechGenerationId) {
      isSpeakingNow = false;
    }
  }
}

export function playSoftChime(): void {
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(0.08, now + 0.03);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.45);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.14);
    gain2.gain.setValueAtTime(0.001, now + 0.14);
    gain2.gain.linearRampToValueAtTime(0.07, now + 0.17);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.14);
    osc2.stop(now + 0.68);
  } catch {
    // Ignore browser audio autoplay restrictions
  }
}

export async function vibrateOnce(style: 'light' | 'medium' | 'heavy' = 'medium'): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      const impactStyle =
        style === 'heavy'
          ? ImpactStyle.Heavy
          : style === 'light'
          ? ImpactStyle.Light
          : ImpactStyle.Medium;
      await Haptics.impact({ style: impactStyle }).catch(async () => {
        await Haptics.vibrate({ duration: style === 'heavy' ? 180 : 90 });
      });
      return;
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(style === 'heavy' ? 160 : style === 'light' ? 60 : 100);
    }
  } catch {
    // Ignore unsupported vibration
  }
}

async function acquireWebWakeLock(): Promise<void> {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
  if (document.visibilityState !== 'visible') return;
  try {
    if (wakeLockSentinel && !wakeLockSentinel.released) return;
    wakeLockSentinel = await navigator.wakeLock.request('screen');
  } catch {
    // Ignore Wake Lock refusal
  }
}

function handleVisibilityForWakeLock() {
  if (keepAwakeWanted && document.visibilityState === 'visible') {
    acquireWebWakeLock();
  }
}

export async function setKeepAwakeEnabled(enabled: boolean): Promise<void> {
  keepAwakeWanted = enabled;

  if (typeof document !== 'undefined' && !visibilityListenerAttached) {
    document.addEventListener('visibilitychange', handleVisibilityForWakeLock);
    visibilityListenerAttached = true;
  }

  if (Capacitor.isNativePlatform()) {
    try {
      if (enabled) {
        await KeepAwake.keepAwake();
      } else {
        await KeepAwake.allowSleep();
      }
    } catch {
      // Ignore native KeepAwake errors
    }
    return;
  }

  if (enabled) {
    await acquireWebWakeLock();
  } else {
    try {
      await wakeLockSentinel?.release();
    } catch {
      // Ignore release errors
    } finally {
      wakeLockSentinel = null;
    }
  }
}
