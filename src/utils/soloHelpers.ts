import { WorkoutSessionRecord } from '../types';
import { AlarmToneId, ComebackStatus, GpsRunPoint } from '../types/muscleDrive';
import { getTodayDateKey } from './calculations';
import { loadCustomAlarmAudio } from './localVault';

const EARTH_RADIUS_KM = 6371;

export function haversineDistanceKm(a: GpsRunPoint, b: GpsRunPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function downsampleRoute(points: GpsRunPoint[], maxPoints = 300): GpsRunPoint[] {
  if (points.length <= maxPoints) return points;
  const result: GpsRunPoint[] = [points[0]];
  const step = (points.length - 1) / (maxPoints - 1);
  for (let i = 1; i < maxPoints - 1; i++) {
    result.push(points[Math.round(i * step)]);
  }
  result.push(points[points.length - 1]);
  return result;
}

export function formatPaceMinPerKm(paceSecPerKm: number): string {
  if (!Number.isFinite(paceSecPerKm) || paceSecPerKm <= 0 || paceSecPerKm > 3600) {
    return '--:--';
  }
  const mins = Math.floor(paceSecPerKm / 60);
  const secs = Math.round(paceSecPerKm % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function analyzeComebackStatus(history: WorkoutSessionRecord[]): ComebackStatus {
  if (!history || history.length === 0) {
    return {
      active: false,
      missedDaysInLast7: 0,
      daysSinceLastWorkout: null,
      reason: '',
    };
  }

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const workoutDates = new Set(history.map((s) => s.date).filter(Boolean));

  let daysSinceLast: number | null = null;
  for (const d of workoutDates) {
    const [y, m, day] = d.split('-').map(Number);
    if (!y || !m || !day) continue;
    const ms = new Date(y, m - 1, day).getTime();
    const diff = Math.max(0, Math.round((todayStart - ms) / 86_400_000));
    if (daysSinceLast === null || diff < daysSinceLast) {
      daysSinceLast = diff;
    }
  }

  let missedInLast7 = 0;
  for (let i = 1; i <= 7; i++) {
    const d = new Date(todayStart - i * 86_400_000);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!workoutDates.has(key)) {
      missedInLast7 += 1;
    }
  }

  // Trigger Comeback Mode when gap >= 3 days OR 2+ missed days (and not already trained today)
  const trainedToday = workoutDates.has(getTodayDateKey());
  if (trainedToday) {
    return {
      active: false,
      missedDaysInLast7: missedInLast7,
      daysSinceLastWorkout: daysSinceLast,
      reason: '',
    };
  }

  if (daysSinceLast !== null && daysSinceLast >= 3) {
    return {
      active: true,
      missedDaysInLast7: missedInLast7,
      daysSinceLastWorkout: daysSinceLast,
      reason: `It has been ${daysSinceLast} days since your last session. Ease back in with a quick 10-minute reset.`,
    };
  }

  if (missedInLast7 >= 2 && daysSinceLast !== null && daysSinceLast >= 2) {
    return {
      active: true,
      missedDaysInLast7: missedInLast7,
      daysSinceLastWorkout: daysSinceLast,
      reason: `${missedInLast7} rest days in the last week. Restart smoothly with a 10-minute session.`,
    };
  }

  return {
    active: false,
    missedDaysInLast7: missedInLast7,
    daysSinceLastWorkout: daysSinceLast,
    reason: '',
  };
}

export function computeStreaksFromSessions(history: WorkoutSessionRecord[]): {
  currentStreak: number;
  longestStreak: number;
} {
  const dates = Array.from(new Set(history.map((s) => s.date).filter(Boolean))).sort();
  if (dates.length === 0) return { currentStreak: 0, longestStreak: 0 };

  let longest = 1;
  let run = 1;
  const toMs = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d).getTime();
  };

  for (let i = 1; i < dates.length; i++) {
    const diffDays = Math.round((toMs(dates[i]) - toMs(dates[i - 1])) / 86_400_000);
    if (diffDays === 1) {
      run += 1;
      if (run > longest) longest = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const lastDate = dates[dates.length - 1];
  const gapFromToday = Math.round((todayStart - toMs(lastDate)) / 86_400_000);
  const currentStreak = gapFromToday <= 1 ? run : 0;

  return { currentStreak, longestStreak: longest };
}

export async function playAlarmTone(tone: AlarmToneId, uid?: string): Promise<void> {
  if (tone === 'custom' && uid) {
    try {
      const saved = await loadCustomAlarmAudio(uid);
      if (saved?.dataUrl) {
        const audio = new Audio(saved.dataUrl);
        await audio.play();
        return;
      }
    } catch {
      // Fallback to synthesized chime below
    }
  }

  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const scheduleNote = (freq: number, start: number, dur: number, type: OscillatorType, gainVal: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    if (tone === 'beep') {
      scheduleNote(880, now, 0.16, 'sine', 0.22);
      scheduleNote(880, now + 0.24, 0.16, 'sine', 0.22);
    } else if (tone === 'pulse') {
      scheduleNote(520, now, 0.12, 'triangle', 0.24);
      scheduleNote(660, now + 0.15, 0.12, 'triangle', 0.24);
      scheduleNote(780, now + 0.3, 0.22, 'triangle', 0.24);
    } else {
      // chime (also fallback)
      scheduleNote(523.25, now, 0.45, 'sine', 0.18);
      scheduleNote(659.25, now + 0.14, 0.5, 'sine', 0.18);
      scheduleNote(783.99, now + 0.28, 0.65, 'sine', 0.18);
    }
  } catch {
    // Ignore audio context autoplay errors
  }
}

export function getSavedAlarmToneKey(uid: string): string {
  return `apexfit_alarm_tone_${uid}`;
}

export function getSavedAlarmTone(uid: string): AlarmToneId {
  try {
    const val = localStorage.getItem(getSavedAlarmToneKey(uid));
    if (val === 'beep' || val === 'chime' || val === 'pulse' || val === 'custom') return val;
  } catch {
    // ignore
  }
  return 'chime';
}

export function setSavedAlarmTone(uid: string, tone: AlarmToneId): void {
  try {
    localStorage.setItem(getSavedAlarmToneKey(uid), tone);
  } catch {
    // ignore
  }
}
