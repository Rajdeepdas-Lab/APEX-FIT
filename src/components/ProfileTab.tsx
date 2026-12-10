import React, { useState } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  ChevronRight,
  Edit3,
  Heart,
  HelpCircle,
  Languages,
  Loader2,
  LogOut,
  MessageSquarePlus,
  Phone,
  Ruler,
  Shield,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  FoodNameDisplayMode,
  ReminderSettings,
  UserDocument,
  UserPreferences,
} from '../types';
import { formatHeight, formatWeight } from '../utils/calculations';
import { PWAInstallButton } from './PWAControls';
import { SupportScreen } from './SupportScreen';
import { PermissionsScreen } from './PermissionsScreen';
import { PhoneVerifyScreen } from './PhoneVerifyScreen';
import { RemindersScreen } from './RemindersScreen';
import { HelpScreen } from './HelpScreen';
import { FeedbackSheet } from './FeedbackSheet';

interface ProfileTabProps {
  userDoc: UserDocument;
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
  const [showFeedback, setShowFeedback] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { profile, preferences, targets } = userDoc;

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

  const handleChangeFoodDisplay = async (mode: FoodNameDisplayMode) => {
    setSavingPrefs(true);
    try {
      await onUpdatePreferences({
        ...preferences,
        foodNameDisplay: mode,
      });
    } finally {
      setSavingPrefs(false);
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

  const currentFoodDisplay: FoodNameDisplayMode = preferences.foodNameDisplay ?? 'both';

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
          <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">
                {profile.name || userDoc.displayName}
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                {userDoc.email || 'Beta Guest · Saved on this device'}
              </p>
            </div>
            <div className="text-right tabular-nums bg-black/75 border border-[#222222] rounded-xl px-2.5 py-1">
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

      {/* Units & Food Names Setting */}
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

        <div className="px-4 py-3.5 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <Languages className="w-4 h-4 text-[#22C55E]" />
            <span className="text-sm font-medium text-white">Food names</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'both', label: 'Bengali + EN' },
                { id: 'en', label: 'English only' },
                { id: 'bn', label: 'Bengali only' },
              ] as const
            ).map((opt) => {
              const active = currentFoodDisplay === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={savingPrefs}
                  onClick={() => handleChangeFoodDisplay(opt.id)}
                  className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[#22C55E]/15 border-[#22C55E] text-[#22C55E]'
                      : 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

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
