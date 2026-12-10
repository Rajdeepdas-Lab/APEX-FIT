import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { PermissionKey, PermissionStatusState } from '../types';
import {
  PERMISSION_DEFINITIONS,
  checkAllPermissions,
  markPermissionDeferred,
  openSystemAppSettings,
} from '../services/permissionsService';
import { PermissionPromptCard, getPermissionIcon } from './PermissionPromptCard';

interface PermissionsScreenProps {
  mode: 'onboarding' | 'settings';
  onBack?: () => void;
  onCompleteOnboardingFlow?: () => Promise<void>;
}

export const PermissionsScreen: React.FC<PermissionsScreenProps> = ({
  mode,
  onBack,
  onCompleteOnboardingFlow,
}) => {
  const [statuses, setStatuses] = useState<Record<PermissionKey, PermissionStatusState> | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [activePromptKey, setActivePromptKey] = useState<PermissionKey | null>(null);
  const [settingsNotice, setSettingsNotice] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);

  const refreshStatuses = useCallback(async () => {
    setLoading(true);
    try {
      const next = await checkAllPermissions();
      setStatuses(next);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStatuses();
  }, [refreshStatuses]);

  const handleContinueOnboarding = async () => {
    if (!onCompleteOnboardingFlow) return;
    setFinishing(true);
    try {
      await onCompleteOnboardingFlow();
    } finally {
      setFinishing(false);
    }
  };

  const handleOpenSettings = async (key: PermissionKey) => {
    const res = await openSystemAppSettings(key);
    setSettingsNotice(res.instructions);
    await refreshStatuses();
  };

  return (
    <div className={mode === 'onboarding' ? 'min-h-screen bg-black text-white px-4 py-6 max-w-md mx-auto flex flex-col' : 'space-y-5 pb-8'}>
      {/* Header */}
      <div className="flex items-center gap-3">
        {mode === 'settings' && onBack && (
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D0D0D] border border-[#222222] flex items-center justify-center text-white active:scale-95"
            aria-label="Back to profile"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <div>
          <h1 className="text-xl font-bold text-white">App Permissions</h1>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            {mode === 'onboarding'
              ? 'Optional access — enable only what you plan to use. Each permission asks individually.'
              : 'Review and update permissions anytime. Location is never requested.'}
          </p>
        </div>
      </div>

      {mode === 'onboarding' && (
        <div className="mt-4 rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#22C55E] shrink-0 mt-0.5" />
          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            You stay in full control. Tap any item below to allow it now, or continue and enable permissions later right when you use each feature.
          </p>
        </div>
      )}

      {settingsNotice && (
        <div className="mt-3 rounded-2xl bg-[#121212] border border-[#222222] p-3.5 text-xs text-[#A1A1AA] leading-relaxed">
          {settingsNotice}
        </div>
      )}

      {/* List */}
      <div className={mode === 'onboarding' ? 'mt-4 flex-1 space-y-3' : 'space-y-3'}>
        {loading || !statuses ? (
          <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-10 flex flex-col items-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#22C55E]" />
            <p className="mt-2.5 text-xs text-[#A1A1AA]">Checking permission status...</p>
          </div>
        ) : (
          PERMISSION_DEFINITIONS.map((def) => {
            const Icon = getPermissionIcon(def.key);
            const state = statuses[def.key];
            const isAllowed = state === 'granted';
            const isPermanent = state === 'permanently_denied';

            return (
              <div
                key={def.key}
                className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isAllowed
                        ? 'bg-[#22C55E]/15 text-[#22C55E]'
                        : 'bg-[#161616] text-[#A1A1AA]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-bold text-white">{def.title}</h2>
                      {def.optional && (
                        <span className="text-[11px] text-[#A1A1AA]">Optional</span>
                      )}
                    </div>
                    <p className="text-xs text-[#A1A1AA] mt-0.5 leading-snug">{def.reason}</p>
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium">
                      {isAllowed ? (
                        <span className="text-[#22C55E] flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Allowed
                        </span>
                      ) : (
                        <span className="text-[#A1A1AA] flex items-center gap-1">
                          <XCircle className="w-3.5 h-3.5 text-[#F97316]" />
                          Not allowed
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {!isAllowed && (
                  <button
                    type="button"
                    onClick={() =>
                      isPermanent ? handleOpenSettings(def.key) : setActivePromptKey(def.key)
                    }
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#22C55E] text-black font-bold text-xs shrink-0 flex items-center gap-1.5 active:scale-95"
                  >
                    {isPermanent ? (
                      <>
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open settings</span>
                      </>
                    ) : (
                      <span>{mode === 'settings' ? 'Fix' : 'Allow'}</span>
                    )}
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {mode === 'onboarding' && (
        <div className="pt-6 space-y-2.5">
          <button
            type="button"
            disabled={finishing}
            onClick={handleContinueOnboarding}
            className="w-full min-h-[54px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            {finishing && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Continue to APEX FIT</span>
          </button>
        </div>
      )}

      {activePromptKey && statuses && (
        <PermissionPromptCard
          permissionKey={activePromptKey}
          initialStatus={statuses[activePromptKey]}
          onAllowed={async () => {
            setActivePromptKey(null);
            await refreshStatuses();
          }}
          onNotNow={() => {
            markPermissionDeferred(activePromptKey);
            setActivePromptKey(null);
          }}
        />
      )}
    </div>
  );
};
