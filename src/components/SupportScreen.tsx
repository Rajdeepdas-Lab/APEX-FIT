import React, { useEffect, useMemo, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Heart,
  Info,
} from 'lucide-react';
import { motion } from 'motion/react';

interface SupportScreenProps {
  onBack: () => void;
  onBackToHome?: () => void;
}

export const QR_IMAGE_URL = '/assets/aistudio/upi_1796751593457_14ca6e8e.png';
export const UPI_ID = '9749567023@fam';
const BASE_UPI_URL =
  'upi://pay?pa=9749567023@fam&pn=APEX%20FIT&cu=INR&tn=Support%20APEX%20FIT';

const PRESET_AMOUNTS = [10, 20, 50, 100] as const;

const CONFETTI_PARTICLES = [
  { x: -72, y: -64, delay: 0.05, size: 6 },
  { x: 68, y: -58, delay: 0.1, size: 7 },
  { x: -90, y: -12, delay: 0.12, size: 5 },
  { x: 92, y: -16, delay: 0.08, size: 6 },
  { x: -56, y: 54, delay: 0.15, size: 5 },
  { x: 60, y: 50, delay: 0.18, size: 7 },
  { x: -18, y: -88, delay: 0.06, size: 6 },
  { x: 24, y: -84, delay: 0.14, size: 5 },
];

export const SupportScreen: React.FC<SupportScreenProps> = ({
  onBack,
  onBackToHome,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<number | 'custom' | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [copiedId, setCopiedId] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [noUpiAppNotice, setNoUpiAppNotice] = useState(false);

  const [showConfirmSheet, setShowConfirmSheet] = useState(false);
  const [showThankYou, setShowThankYou] = useState(false);

  // Track a single pending UPI tap so return triggers bottom sheet at most once
  const awaitingUpiReturnRef = useRef(false);
  const thankYouShownForTapRef = useRef(false);
  const leftAppDuringUpiRef = useRef(false);
  const fallbackTimerRef = useRef<number | null>(null);

  const resolvedAmount = useMemo(() => {
    if (selectedPreset === 'custom') {
      const parsed = Number(customAmount);
      return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) / 100 : null;
    }
    return selectedPreset;
  }, [selectedPreset, customAmount]);

  const upiDeepLink = useMemo(() => {
    if (resolvedAmount && resolvedAmount > 0) {
      return `${BASE_UPI_URL}&am=${resolvedAmount}`;
    }
    return BASE_UPI_URL;
  }, [resolvedAmount]);

  useEffect(() => {
    const handleReturnToApp = () => {
      if (!awaitingUpiReturnRef.current || thankYouShownForTapRef.current) return;
      awaitingUpiReturnRef.current = false;
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      setShowConfirmSheet(true);
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (awaitingUpiReturnRef.current) {
          leftAppDuringUpiRef.current = true;
          if (fallbackTimerRef.current !== null) {
            window.clearTimeout(fallbackTimerRef.current);
            fallbackTimerRef.current = null;
          }
        }
      } else if (leftAppDuringUpiRef.current) {
        leftAppDuringUpiRef.current = false;
        handleReturnToApp();
      }
    };

    const onFocus = () => {
      if (leftAppDuringUpiRef.current) {
        leftAppDuringUpiRef.current = false;
        handleReturnToApp();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);

    let capHandle: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener('appStateChange', (state) => {
        if (!state.isActive && awaitingUpiReturnRef.current) {
          leftAppDuringUpiRef.current = true;
          if (fallbackTimerRef.current !== null) {
            window.clearTimeout(fallbackTimerRef.current);
            fallbackTimerRef.current = null;
          }
        } else if (state.isActive && leftAppDuringUpiRef.current) {
          leftAppDuringUpiRef.current = false;
          handleReturnToApp();
        }
      })
        .then((h) => {
          capHandle = h;
        })
        .catch(() => {
          // Ignore native listener error
        });
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
      if (capHandle) capHandle.remove();
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  const handleCopyUpiId = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = UPI_ID;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2200);
    }
  };

  const handleSaveToGallery = async () => {
    try {
      const response = await fetch(QR_IMAGE_URL);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = 'APEX-FIT-Support-QR.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2500);
    } catch {
      const link = document.createElement('a');
      link.href = QR_IMAGE_URL;
      link.download = 'APEX-FIT-Support-QR.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2500);
    }
  };

  const handlePayWithUpiApp = () => {
    setNoUpiAppNotice(false);
    awaitingUpiReturnRef.current = true;
    thankYouShownForTapRef.current = false;
    leftAppDuringUpiRef.current = false;

    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
    }

    try {
      const anchor = document.createElement('a');
      anchor.href = upiDeepLink;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } catch {
      // Fallback handled by timer below
    }

    fallbackTimerRef.current = window.setTimeout(() => {
      if (!document.hidden && !leftAppDuringUpiRef.current) {
        awaitingUpiReturnRef.current = false;
        setNoUpiAppNotice(true);
      }
    }, 1350);
  };

  const openThankYouOnce = () => {
    if (thankYouShownForTapRef.current) return;
    thankYouShownForTapRef.current = true;
    awaitingUpiReturnRef.current = false;
    setShowConfirmSheet(false);
    setShowThankYou(true);
  };

  if (showThankYou) {
    return (
      <div className="fixed inset-0 z-50 bg-black text-white flex flex-col items-center justify-center px-6 text-center">
        <div className="relative flex items-center justify-center mb-8">
          {CONFETTI_PARTICLES.map((p, idx) => (
            <motion.span
              key={idx}
              initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
              animate={{ opacity: [0, 1, 0], scale: [0.4, 1.1, 0.8], x: p.x, y: p.y }}
              transition={{ duration: 1.1, delay: p.delay, ease: 'easeOut' }}
              style={{ width: p.size, height: p.size }}
              className="absolute rounded-full bg-[#22C55E]"
            />
          ))}

          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className="w-24 h-24 rounded-full bg-[#22C55E]/15 border-2 border-[#22C55E] flex items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.15, type: 'spring', stiffness: 300, damping: 18 }}
            >
              <Check className="w-12 h-12 text-[#22C55E]" strokeWidth={3} />
            </motion.div>
          </motion.div>
        </div>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-2xl font-bold text-white max-w-xs"
        >
          Thank you for supporting APEX FIT
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-3 text-sm text-[#A1A1AA] leading-relaxed max-w-xs"
        >
          Your support keeps this app free and helps us build more features. Keep training. Keep growing.
        </motion.p>

        <motion.button
          type="button"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          onClick={() => {
            setShowThankYou(false);
            if (onBackToHome) {
              onBackToHome();
            } else {
              onBack();
            }
          }}
          className="mt-8 w-full max-w-xs min-h-[52px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm active:scale-[0.98] transition-transform"
        >
          Back to Home
        </motion.button>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D0D0D] border border-[#222222] flex items-center justify-center text-white active:scale-95"
          aria-label="Back to profile"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-white">Support APEX FIT</h1>
      </div>

      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5 flex flex-col items-center text-center">
        <div className="w-10 h-10 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center mb-4">
          <Heart className="w-5 h-5" />
        </div>

        {/* Rounded white-bordered QR card on pure black background */}
        <div className="rounded-[20px] bg-white border-4 border-white p-2 overflow-hidden">
          <img
            src={QR_IMAGE_URL}
            alt="Support APEX FIT UPI QR Code"
            referrerPolicy="no-referrer"
            className="w-60 max-w-full rounded-2xl object-contain"
          />
        </div>

        {/* UPI ID + Copy button */}
        <div className="mt-4 w-full max-w-xs rounded-2xl bg-[#161616] border border-[#222222] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-white tracking-wide select-all truncate">
            {UPI_ID}
          </span>
          <button
            type="button"
            onClick={handleCopyUpiId}
            className="min-h-[38px] px-3 rounded-xl bg-[#0D0D0D] border border-[#222222] text-xs font-semibold text-[#22C55E] flex items-center gap-1.5 shrink-0 active:scale-95"
          >
            {copiedId ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy UPI ID</span>
              </>
            )}
          </button>
        </div>

        <p className="mt-4 text-xs text-[#A1A1AA] leading-relaxed max-w-xs">
          APEX FIT is free for everyone. If it helps you, you can support the app with any amount.
        </p>

        {/* Quick Amount Chips */}
        <div className="mt-4 w-full">
          <div className="text-[11px] font-medium text-[#A1A1AA] mb-2 text-left">
            Optional amount
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {PRESET_AMOUNTS.map((amt) => {
              const active = selectedPreset === amt;
              return (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setSelectedPreset(active ? null : amt)}
                  className={`min-h-[42px] rounded-xl text-xs font-semibold border tabular-nums transition-colors ${
                    active
                      ? 'bg-[#22C55E]/15 border-[#22C55E] text-[#22C55E]'
                      : 'bg-[#161616] border-[#222222] text-white'
                  }`}
                >
                  Rs {amt}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() =>
                setSelectedPreset(selectedPreset === 'custom' ? null : 'custom')
              }
              className={`min-h-[42px] rounded-xl text-xs font-semibold border transition-colors ${
                selectedPreset === 'custom'
                  ? 'bg-[#22C55E]/15 border-[#22C55E] text-[#22C55E]'
                  : 'bg-[#161616] border-[#222222] text-white'
              }`}
            >
              Custom
            </button>
          </div>

          {selectedPreset === 'custom' && (
            <div className="mt-2.5 flex items-center gap-2">
              <span className="text-sm font-semibold text-[#A1A1AA]">Rs</span>
              <input
                type="number"
                min={1}
                step="1"
                inputMode="numeric"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                placeholder="Enter amount (INR)"
                className="flex-1 min-h-[46px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-sm tabular-nums text-white focus:outline-none focus:border-[#22C55E]"
              />
            </div>
          )}
        </div>

        {/* Pay with UPI app CTA */}
        <button
          type="button"
          onClick={handlePayWithUpiApp}
          className="mt-5 w-full min-h-[52px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
        >
          <ExternalLink className="w-4 h-4" />
          <span>
            {resolvedAmount ? `Pay Rs ${resolvedAmount} with UPI app` : 'Pay with UPI app'}
          </span>
        </button>

        {noUpiAppNotice && (
          <div className="mt-3 w-full rounded-2xl bg-[#161616] border border-[#222222] p-3 text-left flex items-start gap-2.5 text-xs text-[#A1A1AA] leading-relaxed">
            <Info className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
            <span>
              No UPI app opened on this device. Scan the QR code above or copy{' '}
              <strong className="text-white">{UPI_ID}</strong> into GPay, PhonePe, Paytm, or BHIM.
            </span>
          </div>
        )}

        {/* Secondary actions */}
        <div className="mt-2.5 w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleSaveToGallery}
            className="min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-xs flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            {savedNotice ? (
              <>
                <Check className="w-4 h-4 text-[#22C55E]" />
                <span className="text-[#22C55E]">QR Saved</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Save QR to gallery</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              thankYouShownForTapRef.current = false;
              openThankYouOnce();
            }}
            className="min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] text-[#A1A1AA] font-semibold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98]"
          >
            <Check className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>I scanned the QR and paid</span>
          </button>
        </div>

        <p className="mt-4 text-[11px] text-[#A1A1AA]/80 leading-relaxed max-w-xs">
          Payments are optional and processed by your UPI app. APEX FIT does not store any payment details.
        </p>
      </div>

      {/* Bottom Sheet after returning from UPI app */}
      {showConfirmSheet && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-end justify-center p-4">
          <div className="w-full max-w-md rounded-[24px] bg-[#0D0D0D] border border-[#222222] p-6 space-y-4">
            <h2 className="text-lg font-bold text-white text-center">
              Did you complete the payment?
            </h2>
            <p className="text-xs text-[#A1A1AA] text-center leading-relaxed">
              Every contribution is completely optional and goes directly to keeping APEX FIT free.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  awaitingUpiReturnRef.current = false;
                  setShowConfirmSheet(false);
                }}
                className="min-h-[50px] rounded-2xl bg-[#161616] border border-[#222222] text-[#A1A1AA] font-semibold text-sm active:scale-[0.98]"
              >
                No, I didn&apos;t
              </button>
              <button
                type="button"
                onClick={openThankYouOnce}
                className="min-h-[50px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm active:scale-[0.98]"
              >
                Yes, I paid
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
