import React, { useState } from 'react';
import {
  AlarmClock,
  Bell,
  Camera,
  ExternalLink,
  Footprints,
  Image as ImageIcon,
  RefreshCw,
  ShieldAlert,
  Watch,
} from 'lucide-react';
import { PermissionKey, PermissionStatusState } from '../types';
import { Capacitor } from '@capacitor/core';
import {
  PERMISSION_DEFINITIONS,
  checkSinglePermission,
  enableInAppNotificationsFallback,
  markPermissionDeferred,
  openSystemAppSettings,
  requestSinglePermission,
} from '../services/permissionsService';

export function getPermissionIcon(key: PermissionKey) {
  switch (key) {
    case 'camera':
      return Camera;
    case 'photos':
      return ImageIcon;
    case 'notifications':
      return Bell;
    case 'exact_alarms':
      return AlarmClock;
    case 'activity':
      return Footprints;
    case 'health_connect':
      return Watch;
  }
}

interface PermissionPromptCardProps {
  permissionKey: PermissionKey;
  initialStatus?: PermissionStatusState;
  onAllowed: () => void;
  onNotNow: () => void;
}

export const PermissionPromptCard: React.FC<PermissionPromptCardProps> = ({
  permissionKey,
  initialStatus = 'prompt',
  onAllowed,
  onNotNow,
}) => {
  const def = PERMISSION_DEFINITIONS.find((d) => d.key === permissionKey)!;
  const Icon = getPermissionIcon(permissionKey);
  const [status, setStatus] = useState<PermissionStatusState>(initialStatus);
  const [requesting, setRequesting] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState<string | null>(null);

  const handleAllow = async () => {
    setRequesting(true);
    setSettingsMessage(null);
    try {
      const nextStatus = await requestSinglePermission(permissionKey);
      setStatus(nextStatus);
      if (nextStatus === 'granted') {
        onAllowed();
      }
    } finally {
      setRequesting(false);
    }
  };

  const handleNotNow = () => {
    markPermissionDeferred(permissionKey);
    onNotNow();
  };

  const handleOpenSettings = async () => {
    const res = await openSystemAppSettings(permissionKey);
    setSettingsMessage(res.instructions);
  };

  const handleRecheck = async () => {
    const next = await checkSinglePermission(permissionKey);
    setStatus(next);
    if (next === 'granted') {
      onAllowed();
    }
  };

  const handleUseInAppFallback = () => {
    enableInAppNotificationsFallback();
    onAllowed();
  };

  const isPermanent = status === 'permanently_denied';
  const showInAppFallback =
    permissionKey === 'notifications' &&
    !Capacitor.isNativePlatform() &&
    (isPermanent || status === 'unavailable' || status === 'denied');

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-6 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] flex items-center justify-center mx-auto">
          <Icon className="w-7 h-7" />
        </div>

        <div>
          <h2 className="text-lg font-bold text-white">{def.title}</h2>
          <p className="mt-1.5 text-sm text-[#A1A1AA] leading-relaxed">{def.reason}</p>
        </div>

        {isPermanent && (
          <div className="rounded-2xl bg-[#161616] border border-[#F97316]/40 p-3.5 text-left space-y-2">
            <div className="flex items-start gap-2 text-xs text-[#F97316] font-semibold">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Permission is turned off in system settings.</span>
            </div>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              {settingsMessage ||
                'Open your browser or app settings to allow this permission, then tap Refresh status.'}
            </p>
          </div>
        )}

        {status === 'denied' && (
          <p className="text-xs text-[#F97316]">
            Permission was not granted. You can try again or tap Not now to continue without it.
          </p>
        )}

        {status === 'unavailable' && (
          <p className="text-xs text-[#A1A1AA]">
            System notifications are unavailable in this browser view. You can enable in-app reminders instead.
          </p>
        )}

        <div className="space-y-2.5 pt-1">
          {isPermanent ? (
            <>
              <button
                type="button"
                onClick={handleOpenSettings}
                className="w-full min-h-[50px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open settings</span>
              </button>
              <button
                type="button"
                onClick={handleRecheck}
                className="w-full min-h-[46px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-xs flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh status</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleAllow}
              disabled={requesting}
              className="w-full min-h-[52px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center active:scale-[0.98] disabled:opacity-60"
            >
              {requesting ? 'Requesting...' : 'Allow'}
            </button>
          )}

          {showInAppFallback && (
            <button
              type="button"
              onClick={handleUseInAppFallback}
              className="w-full min-h-[46px] rounded-2xl bg-[#161616] border border-[#22C55E]/40 text-[#22C55E] font-semibold text-xs active:scale-[0.98]"
            >
              Use in-app reminders instead
            </button>
          )}

          <button
            type="button"
            onClick={handleNotNow}
            className="w-full min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] text-[#A1A1AA] font-semibold text-sm active:scale-[0.98]"
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
};

interface PermissionDeferredBannerProps {
  permissionKey: PermissionKey;
  message: string;
  onEnable: () => void;
}

export const PermissionDeferredBanner: React.FC<PermissionDeferredBannerProps> = ({
  permissionKey,
  message,
  onEnable,
}) => {
  const Icon = getPermissionIcon(permissionKey);
  return (
    <div className="rounded-2xl bg-[#121212] border border-[#222222] px-3.5 py-2.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <Icon className="w-4 h-4 text-[#F97316] shrink-0" />
        <span className="text-xs text-[#A1A1AA] leading-snug">{message}</span>
      </div>
      <button
        type="button"
        onClick={onEnable}
        className="min-h-[38px] px-3.5 rounded-xl bg-[#22C55E] text-black font-bold text-xs shrink-0 active:scale-95"
      >
        Enable
      </button>
    </div>
  );
};
