import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Edit3,
  Heart,
  HelpCircle,
  Loader2,
  LogOut,
  MessageSquarePlus,
  Minus,
  Palette,
  Phone,
  Plus,
  Ruler,
  Share2,
  Shield,
  ShieldCheck,
  Timer,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  ReminderSettings,
  UserDocument,
  UserPreferences,
  WorkoutCueAmount,
  WorkoutSettings,
  WorkoutVoiceGender,
  WorkoutVoiceLanguage,
  WorkoutVoiceSpeed,
  WorkoutVoiceStyle,
} from '../types';
import { AvatarPresetId, SoloProgressStats } from '../types/muscleDrive';
import { createDefaultSoloProgress } from '../data/achievements';
import { formatHeight, formatWeight } from '../utils/calculations';
import {
  checkBengaliVoiceAvailable,
  getInstalledVoices,
  InstalledVoiceOption,
  resolveWorkoutSettings,
  speakSequence,
  unlockSpeechAndAudio,
} from '../services/workoutFeedbackService';
import { PWAInstallButton } from './PWAControls';
import { SupportScreen } from './SupportScreen';
import { PermissionsScreen } from './PermissionsScreen';
import { PhoneVerifyScreen } from './PhoneVerifyScreen';
import { RemindersScreen } from './RemindersScreen';
import { HelpScreen } from './HelpScreen';
import { FeedbackSheet } from './FeedbackSheet';
import { AchievementsSection } from './AchievementsSection';
import { TransformationVault } from './TransformationVault';
import { AvatarPickerModal, getAvatarPreset } from './AvatarPickerModal';

interface ProfileTabProps {
  userDoc: UserDocument;
  soloProgress?: SoloProgressStats;
  onSelectAvatarPreset?: (preset: AvatarPresetId) => void;
  onEditAnswers: () => void;
  onUpdatePreferences: (prefs: UserPreferences) => Promise<void>;
  onSavePhoneVerification: (phoneNumber: string) => Promise<void>;
  onSaveReminders: (reminders: ReminderSettings) => Promise<void>;
  onGoHome: () => void;
  onLogout: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

type ProfileSubView =
  | 'main'
  | 'support'
  | 'permissions'
  | 'phone'
  | 'reminders'
  | 'help';

export const ProfileTab: React.FC<ProfileTabProps> = ({
  userDoc,
  soloProgress,
  onSelectAvatarPreset,
  onEditAnswers,
  onUpdatePreferences,
  onSavePhoneVerification,
  onSaveReminders,
  onGoHome,
  onLogout,
  onDeleteAccount,
}) => {
  const [subView, setSubView] = useState<ProfileSubView>('main');
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [bengaliAvailable, setBengaliAvailable] = useState<boolean | null>(null);
  const [installedVoices, setInstalledVoices] = useState<InstalledVoiceOption[]>([]);
  const [voicePickerOpen, setVoicePickerOpen] = useState(false);
  const [voiceFallbackNotice, setVoiceFallbackNotice] = useState<string | null>(null);
  const [testingVoice, setTestingVoice] = useState(false);
  const [voiceTestStatus, setVoiceTestStatus] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { profile, preferences, targets } = userDoc;
  const workoutSettings = resolveWorkoutSettings(preferences.workoutSettings);
  const effectiveSoloProgress = soloProgress ?? createDefaultSoloProgress();
  const activePresetId: AvatarPresetId = effectiveSoloProgress.avatarPresetId ?? 'photo';
  const activePreset = getAvatarPreset(activePresetId);
  const appOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const shareText = `Train solo with APEX FIT — free workouts, West Bengal food guide, and private progress tracking: ${appOrigin}`;

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'APEX FIT',
          text: 'Train solo with APEX FIT — free workouts and private fitness tracking.',
          url: appOrigin,
        });
        return;
      } catch {
        // User cancelled or unavailable — fall back to copy
      }
    }
    handleCopyShareLink();
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(appOrigin);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2200);
    } catch {
      setShareCopied(false);
    }
  };

  useEffect(() => {
    checkBengaliVoiceAvailable().then((ok) => setBengaliAvailable(ok));
  }, []);

  useEffect(() => {
    getInstalledVoices(
      workoutSettings.voiceLanguage,
      workoutSettings.voiceGender ?? 'male'
    ).then((list) => setInstalledVoices(list));
  }, [workoutSettings.voiceLanguage, workoutSettings.voiceGender]);

  if (subView === 'support') {
    return (
      <SupportScreen
        onBack={() => setSubView('main')}
        onBackToHome={() => {
          setSubView('main');
          onGoHome();
        }}
      />
    );
  }

  if (subView === 'help') {
    return <HelpScreen onBack={() => setSubView('main')} />;
  }

  if (subView === 'permissions') {
    return (
      <PermissionsScreen
        mode="settings"
        onBack={() => setSubView('main')}
      />
    );
  }

  if (subView === 'phone') {
    return (
      <PhoneVerifyScreen
        currentPhoneNumber={userDoc.phoneNumber}
        isCurrentlyVerified={Boolean(userDoc.phoneVerified)}
        onBack={() => setSubView('main')}
        onVerified={onSavePhoneVerification}
      />
    );
  }

  if (subView === 'reminders') {
    return (
      <RemindersScreen
        userDoc={userDoc}
        onBack={() => setSubView('main')}
        onSaveReminders={onSaveReminders}
      />
    );
  }

  const toggleWeightUnit = async () => {
    setSavingPrefs(true);
    try {
      await onUpdatePreferences({
        ...preferences,
        weightUnit: preferences.weightUnit === 'kg' ? 'lb' : 'kg',
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  const toggleHeightUnit = async () => {
    setSavingPrefs(true);
    try {
      await onUpdatePreferences({
        ...preferences,
        heightUnit: preferences.heightUnit === 'cm' ? 'ft' : 'cm',
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  const saveWorkoutSettingsPatch = async (patch: Partial<WorkoutSettings>) => {
    const nextWorkout = resolveWorkoutSettings({
      ...workoutSettings,
      ...patch,
    });
    setSavingPrefs(true);
    try {
      await onUpdatePreferences({
        ...preferences,
        workoutSettings: nextWorkout,
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleSelectVoiceLanguage = async (lang: WorkoutVoiceLanguage) => {
    setVoiceFallbackNotice(null);
    if (lang === 'bn-IN') {
      const hasBn = await checkBengaliVoiceAvailable(true);
      setBengaliAvailable(hasBn);
      if (!hasBn) {
        setVoiceFallbackNotice(
          'Bengali voice is not installed on this device. APEX FIT will automatically use English instead.'
        );
        await saveWorkoutSettingsPatch({ voiceLanguage: 'en-IN', preferredVoiceURI: '' });
        return;
      }
    }
    await saveWorkoutSettingsPatch({ voiceLanguage: lang, preferredVoiceURI: '' });
  };

  const handleTestVoice = async () => {
    unlockSpeechAndAudio(false);
    setVoiceFallbackNotice(null);
    setVoiceTestStatus(null);
    setTestingVoice(true);
    try {
      const isMotivated =
        workoutSettings.voiceStyle === 'motivational' ||
        workoutSettings.voiceStyle === 'energetic';
      const result = await speakSequence(
        [
          isMotivated
            ? 'Let’s go! Lock in your form, push the pace, and finish every rep strong!'
            : 'Nice and easy. Breathe steadily and move gently at your own pace.',
        ],
        {
          voiceEnabled: true,
          voiceCueAmount: 'full',
          voiceStyle: workoutSettings.voiceStyle,
          voiceSpeed: workoutSettings.voiceSpeed,
          voiceGender: workoutSettings.voiceGender ?? 'male',
          voiceLanguage: workoutSettings.voiceLanguage,
          preferredVoiceURI: workoutSettings.preferredVoiceURI,
          bypassEnabledCheck: true,
          onLanguageFallback: (msg) => setVoiceFallbackNotice(msg),
        }
      );
      if (result.spoken) {
        setVoiceTestStatus(
          result.voiceLabel
            ? `Played with ${result.voiceLabel}`
            : 'Voice test played.'
        );
      } else {
        setVoiceTestStatus(
          'No audio output from browser TTS. Check device volume or pick another Phone voice below.'
        );
      }
    } finally {
      setTestingVoice(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      await onDeleteAccount();
      setShowDeleteConfirm(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not delete account.';
      if (msg.toLowerCase().includes('requires-recent-login')) {
        setDeleteError(
          'For security, please log out, sign back in with Google, and tap Delete again.'
        );
      } else {
        setDeleteError(msg);
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  const avatarStyle =
    userDoc.avatarStyle ?? (profile.gender === 'female' ? 'female' : 'male');
  const coverSrc =
    avatarStyle === 'female'
      ? '/assets/avatars/female-back.webp'
      : '/assets/avatars/male-back.webp';

  const enabledReminderCount = userDoc.reminders
    ? [
        userDoc.reminders.workout.enabled,
        userDoc.reminders.water.enabled,
        userDoc.reminders.meals.enabled,
        userDoc.reminders.weight.enabled,
      ].filter(Boolean).length
    : 4;

  return (
    <div className="space-y-4 pb-8">
      <h1 className="text-2xl font-bold text-white px-1">Profile</h1>

      {/* User Summary Card with 9:16 Portrait Cover */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] overflow-hidden">
        <div className="relative h-40 overflow-hidden">
          <img
            src={coverSrc}
            alt="Profile cover portrait"
            className="w-full h-full object-cover object-[center_42%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D] via-black/45 to-black/20" />
          {onSelectAvatarPreset && (
            <button
              type="button"
              onClick={() => setShowAvatarPicker(true)}
              className="absolute top-3 right-3 min-h-[34px] px-2.5 rounded-xl bg-black/75 border border-[#222222] text-[11px] font-semibold text-white flex items-center gap-1.5 active:scale-95"
            >
              <Palette className="w-3.5 h-3.5 text-[#22C55E]" />
              <span>Avatar</span>
            </button>
          )}
          <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {activePresetId !== 'photo' && activePreset.svg && (
                <div className="w-12 h-12 rounded-2xl overflow-hidden border border-[#22C55E]/40 shrink-0">
                  {activePreset.svg}
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-white truncate">
                  {profile.name || userDoc.displayName}
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-0.5 truncate">
                  {userDoc.email || 'Beta Guest · Saved on this device'}
                </p>
              </div>
            </div>
            <div className="text-right tabular-nums bg-black/75 border border-[#222222] rounded-xl px-2.5 py-1 shrink-0">
              <div className="text-[10px] text-[#A1A1AA]">BMI</div>
              <div className="text-sm font-bold text-[#22C55E]">{targets.bmi}</div>
            </div>
          </div>
        </div>

        <div className="p-5 pt-3">
          <div className="grid grid-cols-3 gap-3 text-center tabular-nums pb-4 border-b border-[#222222]">
            <div>
              <div className="text-[11px] text-[#A1A1AA]">Height</div>
              <div className="text-sm font-bold text-white mt-0.5">
                {formatHeight(profile.heightCm, preferences.heightUnit)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#A1A1AA]">Current</div>
              <div className="text-sm font-bold text-white mt-0.5">
                {formatWeight(profile.weightKg, preferences.weightUnit)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#A1A1AA]">Target</div>
              <div className="text-sm font-bold text-[#A855F7] mt-0.5">
                {formatWeight(profile.targetWeightKg, preferences.weightUnit)}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onEditAnswers}
            className="mt-4 w-full min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <Edit3 className="w-4 h-4 text-[#22C55E]" />
            <span>Edit answers &amp; regenerate plan</span>
          </button>
        </div>
      </div>

      {/* Solo Achievements & Level (Private — Zero Rankings) */}
      <AchievementsSection stats={effectiveSoloProgress} />

      {/* Private Local Transformation Photo Vault */}
      <TransformationVault uid={userDoc.uid} />

      {/* Units Setting */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] divide-y divide-[#222222]">
        <div className="px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Ruler className="w-4 h-4 text-[#22C55E]" />
            <span className="text-sm font-medium text-white">Weight unit</span>
          </div>
          <button
            type="button"
            disabled={savingPrefs}
            onClick={toggleWeightUnit}
            className="min-h-[40px] px-4 rounded-xl bg-[#161616] border border-[#222222] text-xs font-bold text-[#22C55E] uppercase"
          >
            {preferences.weightUnit}
          </button>
        </div>

        <div className="px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Ruler className="w-4 h-4 text-[#22C55E]" />
            <span className="text-sm font-medium text-white">Height unit</span>
          </div>
          <button
            type="button"
            disabled={savingPrefs}
            onClick={toggleHeightUnit}
            className="min-h-[40px] px-4 rounded-xl bg-[#161616] border border-[#222222] text-xs font-bold text-[#22C55E] uppercase"
          >
            {preferences.heightUnit === 'ft' ? 'ft / in' : 'cm'}
          </button>
        </div>
      </div>

      {/* Workout Settings */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Timer className="w-4 h-4 text-[#22C55E]" />
            <h2 className="text-sm font-bold text-white">Workout settings</h2>
          </div>
          <button
            type="button"
            onClick={handleTestVoice}
            disabled={testingVoice}
            className="min-h-[38px] px-3 rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-[#22C55E] flex items-center gap-1.5 disabled:opacity-60"
          >
            {testingVoice ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
            <span>{testingVoice ? 'Speaking...' : 'Test voice'}</span>
          </button>
        </div>

        {voiceTestStatus && (
          <p className="text-[11px] text-[#22C55E] leading-relaxed">{voiceTestStatus}</p>
        )}

        {/* Default Rest Time (10-120s) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#A1A1AA]">Default rest time</span>
            <span className="font-bold text-white tabular-nums">
              {workoutSettings.defaultRestSeconds}s
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={savingPrefs || workoutSettings.defaultRestSeconds <= 10}
              onClick={() =>
                saveWorkoutSettingsPatch({
                  defaultRestSeconds: Math.max(10, workoutSettings.defaultRestSeconds - 5),
                })
              }
              aria-label="Decrease default rest time"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center text-white disabled:opacity-40"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="range"
              min={10}
              max={120}
              step={5}
              value={workoutSettings.defaultRestSeconds}
              onChange={(e) =>
                saveWorkoutSettingsPatch({ defaultRestSeconds: Number(e.target.value) })
              }
              aria-label="Default rest seconds"
              className="flex-1 accent-[#22C55E]"
            />
            <button
              type="button"
              disabled={savingPrefs || workoutSettings.defaultRestSeconds >= 120}
              onClick={() =>
                saveWorkoutSettingsPatch({
                  defaultRestSeconds: Math.min(120, workoutSettings.defaultRestSeconds + 5),
                })
              }
              aria-label="Increase default rest time"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center text-white disabled:opacity-40"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Auto-end set & Auto-start next set toggles */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#222222]">
          <div>
            <div className="text-xs font-semibold text-white">Auto-end set at estimated time</div>
            <div className="text-[11px] text-[#A1A1AA]">
              Softly chime and move into rest when timer finishes
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={workoutSettings.autoEndSet}
            aria-label="Auto-end set at estimated time"
            disabled={savingPrefs}
            onClick={() => saveWorkoutSettingsPatch({ autoEndSet: !workoutSettings.autoEndSet })}
            className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
              workoutSettings.autoEndSet ? 'bg-[#22C55E]' : 'bg-[#222222]'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                workoutSettings.autoEndSet ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#222222]">
          <div>
            <div className="text-xs font-semibold text-white">Auto-start next set</div>
            <div className="text-[11px] text-[#A1A1AA]">
              Count down 3-2-1 at end of rest and begin automatically
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={workoutSettings.autoStartNextSet}
            aria-label="Auto-start next set"
            disabled={savingPrefs}
            onClick={() =>
              saveWorkoutSettingsPatch({ autoStartNextSet: !workoutSettings.autoStartNextSet })
            }
            className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
              workoutSettings.autoStartNextSet ? 'bg-[#22C55E]' : 'bg-[#222222]'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                workoutSettings.autoStartNextSet ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Voice On / Off */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#222222]">
          <div>
            <div className="text-xs font-semibold text-white">Voice guidance</div>
            <div className="text-[11px] text-[#A1A1AA]">
              Form &amp; coaching cues spoken during your sets
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={workoutSettings.voiceEnabled}
            aria-label="Toggle voice guidance"
            disabled={savingPrefs}
            onClick={() =>
              saveWorkoutSettingsPatch({ voiceEnabled: !workoutSettings.voiceEnabled })
            }
            className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
              workoutSettings.voiceEnabled ? 'bg-[#22C55E]' : 'bg-[#222222]'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                workoutSettings.voiceEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Voice Gender */}
        <div className="space-y-1.5 pt-2 border-t border-[#222222]">
          <div className="text-xs font-semibold text-white">Coach voice</div>
          <div className="grid grid-cols-3 gap-2">
            {(['male', 'female', 'auto'] as WorkoutVoiceGender[]).map((genderOpt) => {
              const active = (workoutSettings.voiceGender ?? 'male') === genderOpt;
              return (
                <button
                  key={genderOpt}
                  type="button"
                  disabled={savingPrefs}
                  onClick={() =>
                    saveWorkoutSettingsPatch({ voiceGender: genderOpt, preferredVoiceURI: '' })
                  }
                  className={`min-h-[42px] rounded-xl text-xs font-semibold capitalize border transition-colors ${
                    active
                      ? 'bg-[#22C55E] border-[#22C55E] text-black'
                      : 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                  }`}
                >
                  {genderOpt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Voice Cue Amount */}
        <div className="space-y-1.5 pt-2 border-t border-[#222222]">
          <div className="text-xs font-semibold text-white">Voice cue amount</div>
          <div className="grid grid-cols-3 gap-2">
            {(['full', 'fewer', 'off'] as WorkoutCueAmount[]).map((amt) => {
              const active = workoutSettings.voiceCueAmount === amt;
              return (
                <button
                  key={amt}
                  type="button"
                  disabled={savingPrefs}
                  onClick={() => saveWorkoutSettingsPatch({ voiceCueAmount: amt })}
                  className={`min-h-[42px] rounded-xl text-xs font-semibold capitalize border transition-colors ${
                    active
                      ? 'bg-[#22C55E] border-[#22C55E] text-black'
                      : 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                  }`}
                >
                  {amt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Voice Style */}
        <div className="space-y-1.5 pt-2 border-t border-[#222222]">
          <div className="text-xs font-semibold text-white">Voice style</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(['motivational', 'energetic', 'normal', 'gentle'] as WorkoutVoiceStyle[]).map(
              (styleOpt) => {
                const active = workoutSettings.voiceStyle === styleOpt;
                return (
                  <button
                    key={styleOpt}
                    type="button"
                    disabled={savingPrefs}
                    onClick={() => saveWorkoutSettingsPatch({ voiceStyle: styleOpt })}
                    className={`min-h-[42px] rounded-xl text-xs font-semibold capitalize border transition-colors ${
                      active
                        ? 'bg-[#22C55E] border-[#22C55E] text-black'
                        : 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                    }`}
                  >
                    {styleOpt}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* Voice Speed */}
        <div className="space-y-1.5 pt-2 border-t border-[#222222]">
          <div className="text-xs font-semibold text-white">Voice speed</div>
          <div className="grid grid-cols-3 gap-2">
            {(['slow', 'normal', 'fast'] as WorkoutVoiceSpeed[]).map((spd) => {
              const active = workoutSettings.voiceSpeed === spd;
              return (
                <button
                  key={spd}
                  type="button"
                  disabled={savingPrefs}
                  onClick={() => saveWorkoutSettingsPatch({ voiceSpeed: spd })}
                  className={`min-h-[42px] rounded-xl text-xs font-semibold capitalize border transition-colors ${
                    active
                      ? 'bg-[#22C55E] border-[#22C55E] text-black'
                      : 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                  }`}
                >
                  {spd}
                </button>
              );
            })}
          </div>
        </div>

        {/* Voice Language */}
        <div className="space-y-1.5 pt-2 border-t border-[#222222]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-white">Voice language</span>
            {bengaliAvailable === false && (
              <span className="text-[11px] text-[#A1A1AA]">Bengali voice not installed</span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'en-IN' as WorkoutVoiceLanguage, label: 'English (en-IN)' },
              { id: 'bn-IN' as WorkoutVoiceLanguage, label: 'Bengali (bn-IN)' },
            ].map((langOpt) => {
              const active = workoutSettings.voiceLanguage === langOpt.id;
              return (
                <button
                  key={langOpt.id}
                  type="button"
                  disabled={savingPrefs}
                  onClick={() => handleSelectVoiceLanguage(langOpt.id)}
                  className={`min-h-[42px] rounded-xl text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[#22C55E] border-[#22C55E] text-black'
                      : 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                  }`}
                >
                  {langOpt.label}
                </button>
              );
            })}
          </div>
          {voiceFallbackNotice && (
            <p className="text-[11px] text-[#22C55E] leading-relaxed pt-1">
              {voiceFallbackNotice}
            </p>
          )}
        </div>

        {/* Installed Voice Picker (Custom Dark Sheet for WebView reliability) */}
        <div className="space-y-1.5 pt-2 border-t border-[#222222]">
          <div className="block text-xs font-semibold text-white">Phone voice</div>
          <button
            type="button"
            disabled={savingPrefs}
            onClick={() => setVoicePickerOpen(true)}
            className="w-full min-h-[44px] rounded-xl bg-[#161616] border border-[#222222] px-3 flex items-center justify-between gap-2 text-xs text-white focus:outline-none focus:border-[#22C55E] disabled:opacity-60"
          >
            <span className="truncate">
              {(() => {
                const selected = installedVoices.find(
                  (v) => v.id === (workoutSettings.preferredVoiceURI || '')
                );
                if (selected) return `${selected.name} (${selected.lang})`;
                return `Auto (Recommended ${workoutSettings.voiceGender ?? 'male'} voice)`;
              })()}
            </span>
            <ChevronDown className="w-4 h-4 text-[#A1A1AA] shrink-0" />
          </button>
        </div>
      </div>

      {voicePickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setVoicePickerOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Choose phone voice"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#0D0D0D] border border-[#222222] p-4 max-h-[75vh] flex flex-col"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#222222]">
              <div>
                <h3 className="text-sm font-bold text-white">Choose phone voice</h3>
                <p className="text-[11px] text-[#A1A1AA]">
                  Uses voices installed on this device
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVoicePickerOpen(false)}
                className="min-h-[38px] min-w-[38px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center text-[#A1A1AA]"
                aria-label="Close voice picker"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 overflow-y-auto space-y-1.5 pr-1">
              <button
                type="button"
                onClick={() => {
                  saveWorkoutSettingsPatch({ preferredVoiceURI: '' });
                  setVoicePickerOpen(false);
                }}
                className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                  !(workoutSettings.preferredVoiceURI || '')
                    ? 'bg-[#22C55E]/10 border-[#22C55E] text-white'
                    : 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    Auto (Recommended {workoutSettings.voiceGender ?? 'male'} voice)
                  </div>
                  <div className="text-[11px] text-[#A1A1AA]">
                    Best match for {workoutSettings.voiceLanguage}
                  </div>
                </div>
                {!(workoutSettings.preferredVoiceURI || '') && (
                  <Check className="w-4 h-4 text-[#22C55E] shrink-0" />
                )}
              </button>

              {installedVoices.map((v) => {
                const active = (workoutSettings.preferredVoiceURI || '') === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      saveWorkoutSettingsPatch({ preferredVoiceURI: v.id });
                      setVoicePickerOpen(false);
                    }}
                    className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-[#22C55E]/10 border-[#22C55E] text-white'
                        : 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {v.name}
                      </div>
                      <div className="text-[11px] text-[#A1A1AA]">{v.lang}</div>
                    </div>
                    {active && <Check className="w-4 h-4 text-[#22C55E] shrink-0" />}
                  </button>
                );
              })}

              {installedVoices.length === 0 && (
                <div className="rounded-xl bg-[#161616] border border-[#222222] p-3 text-xs text-[#A1A1AA] text-center">
                  No extra voices listed on this device. Auto mode will use the default voice.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Phone Verification, Reminders & Permissions */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] divide-y divide-[#222222]">
        <button
          type="button"
          onClick={() => setSubView('phone')}
          className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-[#161616] transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Phone className="w-4 h-4 text-[#22C55E] shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-medium text-white">Verify phone number</div>
              <div className="text-xs text-[#A1A1AA] truncate tabular-nums">
                {userDoc.phoneVerified && userDoc.phoneNumber
                  ? userDoc.phoneNumber
                  : 'Optional · Link mobile to your Google account'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {userDoc.phoneVerified && (
              <span className="text-xs font-semibold text-[#22C55E] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Verified
              </span>
            )}
            <ChevronRight className="w-4 h-4 text-[#A1A1AA]" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSubView('reminders')}
          className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-[#161616] transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Bell className="w-4 h-4 text-[#38BDF8] shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-medium text-white">Reminders</div>
              <div className="text-xs text-[#A1A1AA]">
                {enabledReminderCount} of 4 active · Workout, water, meals &amp; weight
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => setSubView('permissions')}
          className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-[#161616] transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Shield className="w-4 h-4 text-[#A855F7] shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-medium text-white">Permissions</div>
              <div className="text-xs text-[#A1A1AA]">
                Camera, photos, notifications, alarms, steps &amp; Health Connect
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
        </button>
      </div>

      {/* PWA Install, Support, Help & Feedback */}
      <div className="space-y-2.5">
        <PWAInstallButton variant="full" />

        <button
          type="button"
          onClick={() => setSubView('support')}
          className="w-full min-h-[54px] rounded-2xl bg-[#0D0D0D] border border-[#222222] px-4 flex items-center justify-between gap-3 active:scale-[0.98]"
        >
          <span className="flex items-center gap-2.5 text-sm font-medium text-white">
            <Heart className="w-4 h-4 text-[#22C55E]" />
            <span>Support APEX FIT</span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#A1A1AA]" />
        </button>

        <button
          type="button"
          onClick={() => setSubView('help')}
          className="w-full min-h-[54px] rounded-2xl bg-[#0D0D0D] border border-[#222222] px-4 flex items-center justify-between gap-3 active:scale-[0.98]"
        >
          <span className="flex items-center gap-2.5 text-sm font-medium text-white">
            <HelpCircle className="w-4 h-4 text-[#38BDF8]" />
            <span>Help &amp; FAQ</span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#A1A1AA]" />
        </button>

        <button
          type="button"
          onClick={() => setShowFeedback(true)}
          className="w-full min-h-[54px] rounded-2xl bg-[#0D0D0D] border border-[#222222] px-4 flex items-center justify-between gap-3 active:scale-[0.98]"
        >
          <span className="flex items-center gap-2.5 text-sm font-medium text-white">
            <MessageSquarePlus className="w-4 h-4 text-[#22C55E]" />
            <span>Report Bug / Give Feedback</span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#A1A1AA]" />
        </button>
      </div>

      {/* Invite Friend & Share App */}
      <div className="rounded-[20px] bg-[#0F1114] border border-[#1F2937] p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center shrink-0">
            <Share2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Invite a friend &amp; share app</h3>
            <p className="text-xs text-[#A1A1AA]">100% free, solo, and private — no sign-up walls</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleNativeShare}
            className="min-h-[42px] rounded-xl bg-[#22C55E] text-black text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="min-h-[42px] rounded-xl bg-[#121417] border border-[#1F2937] text-white text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95"
          >
            {shareCopied ? (
              <Check className="w-3.5 h-3.5 text-[#22C55E]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#22C55E]" />
            )}
            <span>{shareCopied ? 'Copied!' : 'Copy'}</span>
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] rounded-xl bg-[#121417] border border-[#1F2937] text-[#22C55E] text-xs font-semibold flex items-center justify-center gap-1 active:scale-95"
          >
            <span>WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Privacy Note */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#22C55E] shrink-0 mt-0.5" />
        <div>
          <h3 className="text-xs font-bold text-white">Privacy &amp; Data Ownership</h3>
          <p className="text-xs text-[#A1A1AA] mt-1 leading-relaxed">
            Your health profile, meals, weight logs, activity records, and workout history are
            stored privately for your own account only. We never sell data or show ads.
          </p>
        </div>
      </div>

      {/* Log Out & Delete Account */}
      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={onLogout}
          className="w-full min-h-[50px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <LogOut className="w-4 h-4 text-[#A1A1AA]" />
          <span>Log out</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setDeleteError(null);
            setShowDeleteConfirm(true);
          }}
          className="w-full min-h-[50px] rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete my account and data</span>
        </button>
      </div>

      {showFeedback && (
        <FeedbackSheet
          userId={userDoc.uid}
          initialScreen="Profile"
          onClose={() => setShowFeedback(false)}
        />
      )}

      {showAvatarPicker && onSelectAvatarPreset && (
        <AvatarPickerModal
          currentPreset={activePresetId}
          photoSrc={coverSrc}
          onSelect={(preset) => {
            onSelectAvatarPreset(preset);
            setShowAvatarPicker(false);
          }}
          onClose={() => setShowAvatarPicker(false)}
        />
      )}

      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !deletingAccount && setShowDeleteConfirm(false)}
        >
          <div
            className="w-full max-w-sm rounded-[24px] bg-[#0D0D0D] border border-red-500/40 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">Delete account permanently?</h2>
                <p className="text-xs text-[#A1A1AA] mt-0.5">This cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              This will permanently erase your profile, meal logs, workout history, activity data,
              custom workouts, and AI coach messages from Firebase.
            </p>

            {deleteError && (
              <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-3 flex items-start gap-2 text-xs text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setShowDeleteConfirm(false)}
                className="min-h-[46px] rounded-2xl bg-[#161616] border border-[#222222] text-sm font-semibold text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={handleConfirmDeleteAccount}
                className="min-h-[46px] rounded-2xl bg-red-500 text-black text-sm font-bold flex items-center justify-center gap-1.5"
              >
                {deletingAccount && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Delete all</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
