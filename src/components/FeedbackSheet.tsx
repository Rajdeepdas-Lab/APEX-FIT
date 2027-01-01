import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  ImagePlus,
  Loader2,
  MessageSquarePlus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { FeedbackType } from '../types';
import { submitBetaFeedback } from '../services/firestoreService';

const RAW_FEEDBACK_FORM_URL = String(import.meta.env.VITE_FEEDBACK_FORM_URL || '').trim();
export const FEEDBACK_FORM_URL =
  RAW_FEEDBACK_FORM_URL.startsWith('https://') &&
  !RAW_FEEDBACK_FORM_URL.includes('1FAIpQLSf_APEXFIT_BETA_FEEDBACK')
    ? RAW_FEEDBACK_FORM_URL
    : '';

const APP_VERSION = '1.2.0-beta';

const SCREEN_OPTIONS = [
  'Home',
  'Activity / Steps',
  'Sleep',
  'Workout Plan',
  'Workout Mode',
  'Exercise Library',
  'Food Tracker',
  'Food Scanner',
  'AI Coach',
  'Profile',
  'Permissions',
  'Other',
];

const TYPE_OPTIONS: Array<{ id: FeedbackType; label: string }> = [
  { id: 'bug', label: 'Bug' },
  { id: 'confusing', label: 'Confusing' },
  { id: 'idea', label: 'Idea' },
  { id: 'love_it', label: 'Love it' },
];

function getDeviceMetadata(): { appVersion: string; deviceModel: string; androidVersion: string } {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const androidMatch = ua.match(/Android\s([0-9.]+)/i);
  const platform = Capacitor.getPlatform();
  const androidVersion = androidMatch
    ? `Android ${androidMatch[1]}`
    : platform === 'android'
      ? 'Android'
      : platform === 'ios'
        ? 'iOS'
        : 'Web browser';
  const modelMatch = ua.match(/;\s*([^;)]+)\sBuild\//);
  const deviceModel = modelMatch?.[1]?.trim() || ua.slice(0, 80) || 'Unknown device';
  return { appVersion: APP_VERSION, deviceModel, androidVersion };
}

async function compressScreenshotToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read screenshot file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid screenshot image.'));
      img.onload = () => {
        const maxDim = 900;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process screenshot.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.68));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

interface FeedbackSheetProps {
  userId: string;
  initialScreen?: string;
  onClose: () => void;
}

export const FeedbackSheet: React.FC<FeedbackSheetProps> = ({
  userId,
  initialScreen = 'Home',
  onClose,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<FeedbackType>('bug');
  const [screen, setScreen] = useState(
    SCREEN_OPTIONS.includes(initialScreen) ? initialScreen : 'Home'
  );
  const [rating, setRating] = useState<number>(5);
  const [text, setText] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = getDeviceMetadata();

  const handleScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const url = await compressScreenshotToDataUrl(file);
      if (url.length > 420000) {
        setError('Screenshot is still too large after compression. Try a smaller crop.');
        return;
      }
      setScreenshotDataUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not attach screenshot.');
    } finally {
      e.target.value = '';
    }
  };

  const buildWhatsappSummary = () => {
    return [
      `APEX FIT Beta Feedback (${meta.appVersion})`,
      `Type: ${type.replace('_', ' ').toUpperCase()}`,
      `Screen: ${screen}`,
      `Rating: ${rating}/5`,
      `Device: ${meta.deviceModel} (${meta.androidVersion})`,
      `Notes: ${text.trim() || '(no details entered)'}`,
    ].join('\n');
  };

  const handleCopySummary = async () => {
    const summary = buildWhatsappSummary();
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = summary;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!text.trim()) {
      setError('Please describe the issue or idea before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      await submitBetaFeedback({
        userId,
        screen,
        type,
        rating,
        text: text.trim(),
        appVersion: meta.appVersion,
        deviceModel: meta.deviceModel,
        androidVersion: meta.androidVersion,
        screenshotDataUrl,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit feedback right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#0D0D0D] border border-[#222222] p-5 max-h-[90vh] overflow-y-auto space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">Report Bug / Give Feedback</h2>
            <p className="text-xs text-[#A1A1AA]">
              {meta.appVersion} · {meta.androidVersion}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center text-[#A1A1AA]"
            aria-label="Close feedback"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#22C55E]/15 border border-[#22C55E] text-[#22C55E] flex items-center justify-center mx-auto">
              <Check className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Thank you for your feedback!</h3>
              <p className="text-xs text-[#A1A1AA] mt-1 leading-relaxed">
                Your note has been saved securely for the developer.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopySummary}
                className="min-h-[46px] rounded-2xl bg-[#161616] border border-[#222222] text-xs font-semibold text-white flex items-center justify-center gap-1.5"
              >
                {copied ? <Check className="w-4 h-4 text-[#22C55E]" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Copy summary'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] rounded-2xl bg-[#22C55E] text-black text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-3 flex items-start gap-2 text-xs text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            {/* Type */}
            <div>
              <div className="text-xs font-semibold text-[#A1A1AA] mb-2">Type</div>
              <div className="grid grid-cols-4 gap-1.5">
                {TYPE_OPTIONS.map((t) => {
                  const active = type === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setType(t.id)}
                      className={`min-h-[42px] rounded-xl text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-[#22C55E] border-[#22C55E] text-black'
                          : 'bg-[#161616] border-[#222222] text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Screen dropdown */}
            <div>
              <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                Screen
              </label>
              <select
                value={screen}
                onChange={(e) => setScreen(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-sm text-white focus:outline-none focus:border-[#22C55E]"
              >
                {SCREEN_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Rating 1-5 */}
            <div>
              <div className="text-xs font-semibold text-[#A1A1AA] mb-1.5">Rating</div>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center"
                    aria-label={`${star} stars`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= rating ? 'text-[#22C55E] fill-[#22C55E]' : 'text-[#A1A1AA]/40'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Details */}
            <div>
              <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                What happened or what would you like?
              </label>
              <textarea
                rows={4}
                required
                maxLength={2500}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Tell us what happened, what felt confusing, or what feature would help you most..."
                className="w-full rounded-2xl bg-[#161616] border border-[#222222] p-3.5 text-sm text-white placeholder-[#A1A1AA]/60 focus:outline-none focus:border-[#22C55E]"
              />
            </div>

            {/* Optional Screenshot */}
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleScreenshot}
                className="hidden"
              />
              {screenshotDataUrl ? (
                <div className="rounded-2xl bg-[#161616] border border-[#222222] p-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={screenshotDataUrl}
                      alt="Attached screenshot"
                      className="w-12 h-12 rounded-lg object-cover border border-[#222222]"
                    />
                    <span className="text-xs text-[#22C55E] font-medium truncate">
                      Screenshot attached
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setScreenshotDataUrl(undefined)}
                    className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#A1A1AA] hover:text-red-400"
                    aria-label="Remove screenshot"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full min-h-[44px] rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-[#A1A1AA] flex items-center justify-center gap-2"
                >
                  <ImagePlus className="w-4 h-4 text-[#22C55E]" />
                  <span>Attach screenshot (optional)</span>
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[50px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Submitting...' : 'Submit Feedback'}</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCopySummary}
                className="min-h-[44px] rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-white flex items-center justify-center gap-1.5"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#22C55E]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied for WhatsApp' : 'Copy feedback summary'}</span>
              </button>

              {FEEDBACK_FORM_URL ? (
                <a
                  href={FEEDBACK_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#22C55E]" />
                  <span>Open feedback form</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="min-h-[44px] rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-[#A1A1AA] flex items-center justify-center gap-1.5 opacity-60 cursor-not-allowed"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  <span>Form coming soon</span>
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

interface Day7CheckInCardProps {
  userId: string;
  onCompleted: () => Promise<void>;
  onDismiss: () => Promise<void>;
}

export const Day7CheckInCard: React.FC<Day7CheckInCardProps> = ({
  userId,
  onCompleted,
  onDismiss,
}) => {
  const [confused, setConfused] = useState('');
  const [broke, setBroke] = useState('');
  const [addIdea, setAddIdea] = useState('');
  const [rating, setRating] = useState(5);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = getDeviceMetadata();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const combined = [
      confused.trim() ? `Confusing: ${confused.trim()}` : '',
      broke.trim() ? `Broke: ${broke.trim()}` : '',
      addIdea.trim() ? `Would add: ${addIdea.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    if (!combined) {
      setError('Please answer at least one question before sending.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await submitBetaFeedback({
        userId,
        screen: 'Day 7 Check-in',
        type: broke.trim() ? 'bug' : 'idea',
        rating,
        text: combined,
        appVersion: meta.appVersion,
        deviceModel: meta.deviceModel,
        androidVersion: meta.androidVersion,
      });
      await onCompleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send check-in.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[20px] bg-[#0D0D0D] border border-[#22C55E]/40 p-5 space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquarePlus className="w-4 h-4 text-[#22C55E]" />
          <div>
            <h3 className="text-sm font-bold text-white">Day 7 Check-in</h3>
            <p className="text-xs text-[#A1A1AA]">
              How has your first week on APEX FIT felt?
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs text-[#A1A1AA] min-h-[36px] px-2"
        >
          Dismiss
        </button>
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      <input
        type="text"
        value={confused}
        onChange={(e) => setConfused(e.target.value)}
        placeholder="1. Anything confusing?"
        maxLength={500}
        className="w-full min-h-[42px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-xs text-white placeholder-[#A1A1AA]/70 focus:outline-none focus:border-[#22C55E]"
      />
      <input
        type="text"
        value={broke}
        onChange={(e) => setBroke(e.target.value)}
        placeholder="2. Anything that broke or felt slow?"
        maxLength={500}
        className="w-full min-h-[42px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-xs text-white placeholder-[#A1A1AA]/70 focus:outline-none focus:border-[#22C55E]"
      />
      <input
        type="text"
        value={addIdea}
        onChange={(e) => setAddIdea(e.target.value)}
        placeholder="3. What feature would you add?"
        maxLength={500}
        className="w-full min-h-[42px] rounded-xl bg-[#161616] border border-[#222222] px-3 text-xs text-white placeholder-[#A1A1AA]/70 focus:outline-none focus:border-[#22C55E]"
      />

      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              className="min-h-[38px] min-w-[34px] flex items-center justify-center"
              aria-label={`Rate ${star} stars`}
            >
              <Star
                className={`w-4 h-4 ${
                  star <= rating ? 'text-[#22C55E] fill-[#22C55E]' : 'text-[#A1A1AA]/40'
                }`}
              />
            </button>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[42px] px-4 rounded-xl bg-[#22C55E] text-black font-bold text-xs flex items-center gap-1.5"
        >
          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>Send check-in</span>
        </button>
      </div>
    </form>
  );
};
