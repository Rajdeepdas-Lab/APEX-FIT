import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  AlarmClock,
  ArrowLeft,
  Check,
  Droplets,
  Dumbbell,
  MessageSquare,
  Scale,
  Trash2,
  Upload,
  Utensils,
  Volume2,
} from 'lucide-react';
import { PermissionKey, PermissionStatusState, ReminderSettings, UserDocument } from '../types';
import { AlarmToneId } from '../types/muscleDrive';
import {
  deleteCustomAlarmAudio,
  loadCustomAlarmAudio,
  saveCustomAlarmAudio,
} from '../utils/localVault';
import {
  getSavedAlarmTone,
  playAlarmTone,
  setSavedAlarmTone,
} from '../utils/soloHelpers';
import {
  checkSinglePermission,
  isPermissionDeferred,
} from '../services/permissionsService';
import {
  getDefaultReminderSettings,
  rescheduleAllReminders,
} from '../services/remindersService';
import {
  PermissionDeferredBanner,
  PermissionPromptCard,
} from './PermissionPromptCard';

interface RemindersScreenProps {
  userDoc: UserDocument;
  onBack: () => void;
  onSaveReminders: (reminders: ReminderSettings) => Promise<void>;
}

const WEEKDAYS = [
  { id: 0, short: 'Sun' },
  { id: 1, short: 'Mon' },
  { id: 2, short: 'Tue' },
  { id: 3, short: 'Wed' },
  { id: 4, short: 'Thu' },
  { id: 5, short: 'Fri' },
  { id: 6, short: 'Sat' },
];

const SMS_BACKEND_ENABLED = import.meta.env.VITE_SMS_BACKEND_ENABLED === 'true';

export const RemindersScreen: React.FC<RemindersScreenProps> = ({
  userDoc,
  onBack,
  onSaveReminders,
}) => {
  const [settings, setSettings] = useState<ReminderSettings>(() =>
    userDoc.reminders ?? getDefaultReminderSettings(userDoc.profile)
  );
  const [notifStatus, setNotifStatus] = useState<PermissionStatusState>('prompt');
  const [exactStatus, setExactStatus] = useState<PermissionStatusState>('granted');
  const [notifDeferred, setNotifDeferred] = useState(() => isPermissionDeferred('notifications'));
  const [exactDeferred, setExactDeferred] = useState(() => isPermissionDeferred('exact_alarms'));
  const [promptQueue, setPromptQueue] = useState<PermissionKey[]>([]);
  const [savedLabel, setSavedLabel] = useState<string | null>(null);
  const [alarmTone, setAlarmTone] = useState<AlarmToneId>(() => getSavedAlarmTone(userDoc.uid));
  const [customAudioName, setCustomAudioName] = useState<string | null>(null);
  const [audioMsg, setAudioMsg] = useState<string | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const isAndroid = Capacitor.getPlatform() === 'android';

  useEffect(() => {
    let active = true;
    loadCustomAlarmAudio(userDoc.uid).then((saved) => {
      if (active && saved?.name) {
        setCustomAudioName(saved.name);
      }
    });
    return () => {
      active = false;
    };
  }, [userDoc.uid]);

  const handleSelectTone = async (tone: AlarmToneId) => {
    setAlarmTone(tone);
    setSavedAlarmTone(userDoc.uid, tone);
    setAudioMsg(null);
    await playAlarmTone(tone, userDoc.uid);
  };

  const handleUploadCustomAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      setAudioMsg('Please choose an audio file (MP3, WAV, M4A, or OGG).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setAudioMsg('Audio file must be under 4 MB for local device storage.');
      return;
    }
    try {
      const saved = await saveCustomAlarmAudio(userDoc.uid, file);
      setCustomAudioName(saved.name);
      setAlarmTone('custom');
      setSavedAlarmTone(userDoc.uid, 'custom');
      setAudioMsg('Custom alarm tone saved on this device.');
    } catch (err) {
      setAudioMsg(err instanceof Error ? err.message : 'Could not save audio file locally.');
    }
  };

  const handleRemoveCustomAudio = async () => {
    await deleteCustomAlarmAudio(userDoc.uid);
    setCustomAudioName(null);
    if (alarmTone === 'custom') {
      setAlarmTone('chime');
      setSavedAlarmTone(userDoc.uid, 'chime');
    }
    setAudioMsg('Custom tone removed.');
  };

  useEffect(() => {
    const loadPerms = async () => {
      const [n, e] = await Promise.all([
        checkSinglePermission('notifications'),
        checkSinglePermission('exact_alarms'),
      ]);
      setNotifStatus(n);
      setExactStatus(e);
      setNotifDeferred(isPermissionDeferred('notifications'));
      setExactDeferred(isPermissionDeferred('exact_alarms'));
    };
    loadPerms();
  }, []);

  const persistAndReschedule = async (next: ReminderSettings, requireNotifCheck = false) => {
    setSettings(next);

    if (requireNotifCheck) {
      const nStatus = await checkSinglePermission('notifications');
      const eStatus = isAndroid ? await checkSinglePermission('exact_alarms') : 'granted';
      const missing: PermissionKey[] = [];
      if (nStatus !== 'granted') missing.push('notifications');
      if (isAndroid && eStatus !== 'granted') missing.push('exact_alarms');
      if (missing.length > 0) {
        setPromptQueue(missing);
      }
    }

    await onSaveReminders(next);
    await rescheduleAllReminders(next);
    setSavedLabel('Reminders updated');
    window.setTimeout(() => setSavedLabel(null), 2000);
  };

  const toggleWorkoutDay = (day: number) => {
    const exists = settings.workout.days.includes(day);
    const nextDays = exists
      ? settings.workout.days.filter((d) => d !== day)
      : [...settings.workout.days, day].sort((a, b) => a - b);
    persistAndReschedule({
      ...settings,
      workout: { ...settings.workout, days: nextDays },
    });
  };

  const currentPromptKey = promptQueue[0] ?? null;

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D0D0D] border border-[#222222] flex items-center justify-center text-white active:scale-95"
            aria-label="Back to profile"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-white">Reminders</h1>
            <p className="text-xs text-[#A1A1AA]">
              Local notifications work offline without phone verification.
            </p>
          </div>
        </div>
        {savedLabel && (
          <span className="text-xs font-medium text-[#22C55E] flex items-center gap-1">
            <Check className="w-3.5 h-3.5" />
            Saved
          </span>
        )}
      </div>

      {/* Deferred / missing permission banners */}
      {(notifDeferred || (notifStatus !== 'granted' && notifStatus !== 'unavailable')) && (
        <PermissionDeferredBanner
          permissionKey="notifications"
          message="Notifications are paused. Enable them to receive reminders."
          onEnable={() => setPromptQueue(['notifications'])}
        />
      )}

      {isAndroid && (exactDeferred || exactStatus !== 'granted') && (
        <PermissionDeferredBanner
          permissionKey="exact_alarms"
          message="Exact alarms are turned off. Enable so reminders arrive on time."
          onEnable={() => setPromptQueue(['exact_alarms'])}
        />
      )}

      {/* 1. Workout Reminder */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center">
              <Dumbbell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Workout reminder</h2>
              <p className="text-xs text-[#A1A1AA]">
                &quot;Time to move! Today&apos;s workout is ready.&quot;
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              persistAndReschedule(
                {
                  ...settings,
                  workout: { ...settings.workout, enabled: !settings.workout.enabled },
                },
                !settings.workout.enabled
              )
            }
            aria-label="Toggle workout reminder"
            className={`min-w-[46px] h-7 rounded-full p-1 transition-colors flex items-center ${
              settings.workout.enabled ? 'bg-[#22C55E] justify-end' : 'bg-[#222222] justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-black" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {WEEKDAYS.map((d) => {
            const active = settings.workout.days.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => toggleWorkoutDay(d.id)}
                className={`min-h-[40px] rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-[#22C55E] border-[#22C55E] text-black'
                    : 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                }`}
              >
                {d.short}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-xs text-[#A1A1AA]">Reminder time</span>
          <input
            type="time"
            value={settings.workout.time}
            onChange={(e) =>
              persistAndReschedule({
                ...settings,
                workout: { ...settings.workout, time: e.target.value || '07:00' },
              })
            }
            className="min-h-[42px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-sm text-white tabular-nums focus:outline-none focus:border-[#22C55E]"
          />
        </div>
      </div>

      {/* 2. Water Reminder */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center">
              <Droplets className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Water reminder</h2>
              <p className="text-xs text-[#A1A1AA]">Repeat every few hours during your day</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              persistAndReschedule(
                {
                  ...settings,
                  water: { ...settings.water, enabled: !settings.water.enabled },
                },
                !settings.water.enabled
              )
            }
            aria-label="Toggle water reminder"
            className={`min-w-[46px] h-7 rounded-full p-1 transition-colors flex items-center ${
              settings.water.enabled ? 'bg-[#22C55E] justify-end' : 'bg-[#222222] justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-black" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {([1, 2, 3] as const).map((hrs) => {
            const active = settings.water.intervalHours === hrs;
            return (
              <button
                key={hrs}
                type="button"
                onClick={() =>
                  persistAndReschedule({
                    ...settings,
                    water: { ...settings.water, intervalHours: hrs },
                  })
                }
                className={`min-h-[42px] rounded-xl text-xs font-semibold border ${
                  active
                    ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                    : 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                }`}
              >
                Every {hrs} {hrs === 1 ? 'hr' : 'hrs'}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-[#A1A1AA] mb-1">Start time</label>
            <input
              type="time"
              value={settings.water.startTime}
              onChange={(e) =>
                persistAndReschedule({
                  ...settings,
                  water: { ...settings.water, startTime: e.target.value || '08:00' },
                })
              }
              className="w-full min-h-[42px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-sm text-white tabular-nums focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#A1A1AA] mb-1">End time</label>
            <input
              type="time"
              value={settings.water.endTime}
              onChange={(e) =>
                persistAndReschedule({
                  ...settings,
                  water: { ...settings.water, endTime: e.target.value || '21:00' },
                })
              }
              className="w-full min-h-[42px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-sm text-white tabular-nums focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
        </div>
      </div>

      {/* 3. Meal Log Reminders */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F97316]/15 text-[#F97316] flex items-center justify-center">
              <Utensils className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Meal log reminders</h2>
              <p className="text-xs text-[#A1A1AA]">Breakfast, lunch, and dinner check-ins</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              persistAndReschedule(
                {
                  ...settings,
                  meals: { ...settings.meals, enabled: !settings.meals.enabled },
                },
                !settings.meals.enabled
              )
            }
            aria-label="Toggle meal reminders"
            className={`min-w-[46px] h-7 rounded-full p-1 transition-colors flex items-center ${
              settings.meals.enabled ? 'bg-[#22C55E] justify-end' : 'bg-[#222222] justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-black" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[11px] text-[#A1A1AA] mb-1">Breakfast</label>
            <input
              type="time"
              value={settings.meals.breakfastTime}
              onChange={(e) =>
                persistAndReschedule({
                  ...settings,
                  meals: { ...settings.meals, breakfastTime: e.target.value || '08:30' },
                })
              }
              className="w-full min-h-[42px] rounded-xl bg-[#161616] border border-[#222222] px-2 text-xs text-white tabular-nums focus:outline-none focus:border-[#F97316]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#A1A1AA] mb-1">Lunch</label>
            <input
              type="time"
              value={settings.meals.lunchTime}
              onChange={(e) =>
                persistAndReschedule({
                  ...settings,
                  meals: { ...settings.meals, lunchTime: e.target.value || '13:00' },
                })
              }
              className="w-full min-h-[42px] rounded-xl bg-[#161616] border border-[#222222] px-2 text-xs text-white tabular-nums focus:outline-none focus:border-[#F97316]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#A1A1AA] mb-1">Dinner</label>
            <input
              type="time"
              value={settings.meals.dinnerTime}
              onChange={(e) =>
                persistAndReschedule({
                  ...settings,
                  meals: { ...settings.meals, dinnerTime: e.target.value || '20:30' },
                })
              }
              className="w-full min-h-[42px] rounded-xl bg-[#161616] border border-[#222222] px-2 text-xs text-white tabular-nums focus:outline-none focus:border-[#F97316]"
            />
          </div>
        </div>
      </div>

      {/* 4. Weekly Weight Check-in */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#A855F7]/15 text-[#A855F7] flex items-center justify-center">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Weight check-in</h2>
              <p className="text-xs text-[#A1A1AA]">Weekly morning reminder</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              persistAndReschedule(
                {
                  ...settings,
                  weight: { ...settings.weight, enabled: !settings.weight.enabled },
                },
                !settings.weight.enabled
              )
            }
            aria-label="Toggle weight check-in reminder"
            className={`min-w-[46px] h-7 rounded-full p-1 transition-colors flex items-center ${
              settings.weight.enabled ? 'bg-[#22C55E] justify-end' : 'bg-[#222222] justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-black" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-[#A1A1AA] mb-1">Day of week</label>
            <select
              value={settings.weight.weekday}
              onChange={(e) =>
                persistAndReschedule({
                  ...settings,
                  weight: { ...settings.weight, weekday: Number(e.target.value) },
                })
              }
              className="w-full min-h-[42px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-xs text-white focus:outline-none focus:border-[#A855F7]"
            >
              {WEEKDAYS.map((d) => (
                <option key={d.id} value={d.id} className="bg-[#0D0D0D]">
                  {d.short}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[#A1A1AA] mb-1">Time</label>
            <input
              type="time"
              value={settings.weight.time}
              onChange={(e) =>
                persistAndReschedule({
                  ...settings,
                  weight: { ...settings.weight, time: e.target.value || '07:30' },
                })
              }
              className="w-full min-h-[42px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-sm text-white tabular-nums focus:outline-none focus:border-[#A855F7]"
            />
          </div>
        </div>
      </div>

      {/* Optional SMS toggle — only when phone verified AND SMS backend configured */}
      {userDoc.phoneVerified && SMS_BACKEND_ENABLED && (
        <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Also remind me by SMS</div>
              <div className="text-xs text-[#A1A1AA] tabular-nums">{userDoc.phoneNumber}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              persistAndReschedule({
                ...settings,
                smsEnabled: !settings.smsEnabled,
              })
            }
            aria-label="Toggle SMS reminders"
            className={`min-w-[46px] h-7 rounded-full p-1 transition-colors flex items-center ${
              settings.smsEnabled ? 'bg-[#22C55E] justify-end' : 'bg-[#222222] justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-black" />
          </button>
        </div>
      )}

      {/* Alarm Tone & Sound */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center">
              <Volume2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Alarm tone</h2>
              <p className="text-xs text-[#A1A1AA]">Built-in chime or your own local audio clip</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => playAlarmTone(alarmTone, userDoc.uid)}
            className="min-h-[38px] px-3 rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-[#22C55E] flex items-center gap-1.5 active:scale-95"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {([
            { id: 'beep', label: 'Beep' },
            { id: 'chime', label: 'Chime' },
            { id: 'pulse', label: 'Pulse' },
          ] as Array<{ id: AlarmToneId; label: string }>).map((opt) => {
            const active = alarmTone === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectTone(opt.id)}
                className={`min-h-[42px] rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-[#22C55E] border-[#22C55E] text-black'
                    : 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="rounded-xl bg-[#161616] border border-[#222222] p-3 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">
              {customAudioName ? customAudioName : 'Custom audio (optional)'}
            </div>
            <div className="text-[11px] text-[#A1A1AA]">
              Stored privately on this device (max 4 MB)
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              onChange={handleUploadCustomAudio}
              className="hidden"
            />
            {customAudioName && (
              <>
                <button
                  type="button"
                  onClick={() => handleSelectTone('custom')}
                  className={`min-h-[36px] px-2.5 rounded-lg text-[11px] font-semibold border ${
                    alarmTone === 'custom'
                      ? 'bg-[#22C55E] border-[#22C55E] text-black'
                      : 'bg-[#0D0D0D] border-[#222222] text-white'
                  }`}
                >
                  Use
                </button>
                <button
                  type="button"
                  onClick={handleRemoveCustomAudio}
                  aria-label="Remove custom alarm tone"
                  className="min-h-[36px] min-w-[36px] rounded-lg bg-[#0D0D0D] border border-[#222222] text-[#A1A1AA] hover:text-red-400 flex items-center justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className="min-h-[36px] px-2.5 rounded-lg bg-[#0D0D0D] border border-[#222222] text-[11px] font-semibold text-[#22C55E] flex items-center gap-1"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{customAudioName ? 'Change' : 'Upload'}</span>
            </button>
          </div>
        </div>

        {audioMsg && (
          <p className="text-[11px] text-[#22C55E] leading-relaxed">{audioMsg}</p>
        )}
      </div>

      {isAndroid && (
        <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 flex items-start gap-2.5 text-xs text-[#A1A1AA]">
          <AlarmClock className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
          <span>
            Reminders reschedule automatically when you update times or restart your phone.
          </span>
        </div>
      )}

      {currentPromptKey && (
        <PermissionPromptCard
          permissionKey={currentPromptKey}
          initialStatus={currentPromptKey === 'notifications' ? notifStatus : exactStatus}
          onAllowed={async () => {
            const completedKey = currentPromptKey;
            setPromptQueue((prev) => prev.slice(1));
            if (completedKey === 'notifications') {
              setNotifStatus('granted');
              setNotifDeferred(false);
            } else {
              setExactStatus('granted');
              setExactDeferred(false);
            }
            await rescheduleAllReminders(settings);
          }}
          onNotNow={() => {
            const skippedKey = currentPromptKey;
            setPromptQueue((prev) => prev.slice(1));
            if (skippedKey === 'notifications') setNotifDeferred(true);
            if (skippedKey === 'exact_alarms') setExactDeferred(true);
          }}
        />
      )}
    </div>
  );
};
