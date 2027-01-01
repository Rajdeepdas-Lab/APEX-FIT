import React, { useEffect, useState } from 'react';
import { CloudOff, Download, Smartphone, WifiOff, X } from 'lucide-react';
import {
  clearPendingLocalSync,
  getPendingLocalSyncCount,
  PENDING_SYNC_EVENT,
} from '../services/firestoreService';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'full' }> = ({
  variant = 'full',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'compact'
            ? 'min-h-[44px] px-3 rounded-xl bg-[#161616] border border-[#222222] text-[#22C55E] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap active:scale-[0.98] transition-transform'
            : 'w-full min-h-[48px] px-4 rounded-2xl bg-[#161616] border border-[#222222] text-white text-sm font-medium flex items-center justify-between active:scale-[0.98] transition-transform'
        }
      >
        <span className="flex items-center gap-2.5">
          <Download className="w-4 h-4 text-[#22C55E]" />
          <span>Install APEX FIT App</span>
        </span>
        {variant === 'full' && <span className="text-xs text-[#22C55E]">Install</span>}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'compact'
              ? 'min-h-[44px] px-3 rounded-xl bg-[#161616] border border-[#222222] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap'
              : 'w-full min-h-[48px] px-4 rounded-2xl bg-[#161616] border border-[#222222] text-white text-sm font-medium flex items-center justify-between'
          }
        >
          <span className="flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 text-[#22C55E]" />
            <span>Install on iPhone</span>
          </span>
          {variant === 'full' && <span className="text-xs text-[#A1A1AA]">Guide</span>}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5">
            <div className="w-full max-w-sm rounded-[20px] bg-[#121212] border border-[#222222] p-6">
              <h3 className="text-base font-bold text-white">Add APEX FIT to Home Screen</h3>
              <p className="mt-2 text-sm text-[#A1A1AA] leading-relaxed">
                1. Tap the Share button in Safari.<br />
                2. Scroll down and select <span className="text-white font-medium">Add to Home Screen</span>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[48px] rounded-2xl bg-[#22C55E] text-black font-semibold text-sm active:scale-[0.98] transition-transform"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [pendingCount, setPendingCount] = useState<number>(() => getPendingLocalSyncCount());

  useEffect(() => {
    const onPendingChange = (event: Event) => {
      const detail = (event as CustomEvent<{ count?: number }>).detail;
      setPendingCount(typeof detail?.count === 'number' ? detail.count : getPendingLocalSyncCount());
    };
    window.addEventListener(PENDING_SYNC_EVENT, onPendingChange);
    return () => window.removeEventListener(PENDING_SYNC_EVENT, onPendingChange);
  }, []);

  if (!isOnline) {
    return (
      <div className="bg-[#161616] border-b border-[#222222] px-4 py-2 text-xs text-[#A1A1AA] flex items-center justify-center gap-2">
        <WifiOff className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
        <span>
          Offline mode — {pendingCount > 0 ? 'Changes saved locally' : 'Food database & current plan cached locally'}
        </span>
      </div>
    );
  }

  if (pendingCount > 0) {
    return (
      <div className="bg-[#161616] border-b border-[#222222] px-4 py-2 text-xs text-[#A1A1AA] flex items-center justify-between gap-2">
        <div className="flex items-center justify-center gap-2 flex-1 min-w-0">
          <CloudOff className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
          <span className="truncate">
            Saved locally ({pendingCount}) — cloud sync will resume when connected
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            clearPendingLocalSync();
            setPendingCount(0);
          }}
          className="p-1 text-[#A1A1AA] hover:text-white shrink-0"
          aria-label="Dismiss local save notice"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return null;
};
