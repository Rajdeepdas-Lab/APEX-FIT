import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Trash2,
  Loader2,
  AlertCircle,
  MessageSquare,
  WifiOff,
  Lock,
  Mic,
  MicOff,
  ImagePlus,
  X,
} from 'lucide-react';
import {
  CalculatedTargets,
  CoachMessageRecord,
  DailyLog,
  UserProfileAnswers,
} from '../types';
import { sendCoachMessage } from '../services/apiService';
import { useOnlineStatus } from './PWAControls';

interface CoachTabProps {
  profile: UserProfileAnswers;
  targets: CalculatedTargets;
  todayLog: DailyLog;
  messages: CoachMessageRecord[];
  loading: boolean;
  isGuestMode?: boolean;
  prefillPrompt?: string | null;
  onConsumePrefill?: () => void;
  onPersistMessage: (role: 'user' | 'assistant', text: string) => Promise<void>;
  onClearHistory: () => Promise<void>;
}

const SUGGESTION_CHIPS = [
  '₹50/day 70g protein plan',
  'Beginner home push day',
  'Fix my consistency',
  'Suggest a high-protein Bengali dinner',
];

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export const CoachTab: React.FC<CoachTabProps> = ({
  profile,
  targets,
  todayLog,
  messages,
  loading,
  isGuestMode = false,
  prefillPrompt,
  onConsumePrefill,
  onPersistMessage,
  onClearHistory,
}) => {
  const isOnline = useOnlineStatus();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [attachedImage, setAttachedImage] = useState<{
    dataUrl: string;
    base64: string;
    mimeType: string;
  } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const aiUnavailable = isGuestMode || !isOnline;

  useEffect(() => {
    if (prefillPrompt && prefillPrompt.trim()) {
      setInput(prefillPrompt);
      onConsumePrefill?.();
    }
  }, [prefillPrompt, onConsumePrefill]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const handleToggleVoice = () => {
    if (aiUnavailable) return;
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    const SpeechCtor = (
      window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      }
    ).SpeechRecognition || (
      window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance }
    ).webkitSpeechRecognition;

    if (!SpeechCtor) {
      setError('Voice input is not supported on this browser. Please type your message instead.');
      return;
    }

    setError(null);
    try {
      const rec = new SpeechCtor();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInput((prev) => (prev ? `${prev.trim()} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => {
        setListening(false);
        setError('Could not capture voice input. Please try again or type your message.');
      };
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setError('Voice input could not start on this device.');
    }
  };

  const handleImagePick = (file?: File | null) => {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setError('Please choose a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Please choose an image under 4 MB.');
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
      if (base64) {
        setAttachedImage({ dataUrl, base64, mimeType: file.type });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async (textOverride?: string) => {
    const rawText = (textOverride ?? input).trim();
    const imgSnapshot = attachedImage;
    if ((!rawText && !imgSnapshot) || sending) return;
    if (isGuestMode) {
      setError('Please sign in with Google to use AI features.');
      return;
    }
    if (!isOnline) {
      setError('You are offline. Reconnect to the internet to message your AI Coach.');
      return;
    }

    const trimmed =
      rawText || 'Please review this photo and give practical fitness or nutrition tips.';

    setError(null);
    if (!textOverride) setInput('');
    setAttachedImage(null);
    setSending(true);

    const userLabel = imgSnapshot ? `[Photo attached] ${trimmed}` : trimmed;

    const historySnapshot: CoachMessageRecord[] = [
      ...messages,
      {
        id: `pending_${Date.now()}`,
        ownerId: todayLog.ownerId || '',
        role: 'user',
        text: userLabel,
        createdAt: new Date().toISOString(),
      },
    ];

    try {
      await onPersistMessage('user', userLabel);
      const reply = await sendCoachMessage(
        trimmed,
        historySnapshot,
        profile,
        targets,
        todayLog,
        imgSnapshot ? { base64: imgSnapshot.base64, mimeType: imgSnapshot.mimeType } : undefined
      );
      await onPersistMessage('assistant', reply);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach AI Coach right now. Please try again.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-148px)] min-h-[420px]">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-1 pb-3">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Coach</h1>
          <p className="text-xs text-[#A1A1AA]">
            Voice, photo &amp; chat · Knows your targets &amp; today&apos;s logs
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#0F1114] border border-[#1F2937] flex items-center justify-center text-[#A1A1AA] hover:text-white"
            aria-label="Clear chat history"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Inline Guest / Offline Notice */}
      {isGuestMode && (
        <div className="mb-3 rounded-2xl bg-[#121417] border border-[#F97316]/40 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#A1A1AA] shrink-0">
          <Lock className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
          <span>
            You&apos;re in local Guest mode. <strong className="text-white">Sign in with Google</strong> from Profile to use live AI Coach features.
          </span>
        </div>
      )}

      {!isGuestMode && !isOnline && (
        <div className="mb-3 rounded-2xl bg-[#121417] border border-[#F97316]/40 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#A1A1AA] shrink-0">
          <WifiOff className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
          <span>
            You&apos;re offline. Your past chat stays visible, and live AI Coach replies will resume once you reconnect.
          </span>
        </div>
      )}

      {/* Quick Prompt Chips */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-3 shrink-0">
        {SUGGESTION_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={sending || aiUnavailable}
            onClick={() => handleSend(chip)}
            className="min-h-[38px] px-3.5 rounded-xl bg-[#0F1114] border border-[#1F2937] text-xs font-medium text-white whitespace-nowrap shrink-0 active:scale-[0.98] disabled:opacity-45"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {loading ? (
          <div className="py-12 flex flex-col items-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#22C55E]" />
            <p className="mt-2 text-xs text-[#A1A1AA]">Loading conversation...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="rounded-[20px] bg-[#0F1114] border border-[#1F2937] p-6 text-center mt-4">
            <MessageSquare className="w-8 h-8 text-[#22C55E] mx-auto mb-3" />
            <h2 className="text-base font-bold text-white">Ask your coach anything</h2>
            <p className="mt-1.5 text-xs text-[#A1A1AA] leading-relaxed">
              Type, speak, or attach a meal/form photo for practical advice tailored to your {targets.calories} kcal and {targets.proteinG}g protein target.
            </p>
            <p className="mt-3 text-[11px] text-[#A1A1AA]">
              Note: Coach does not give medical diagnoses. Consult a doctor for medical issues.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-[18px] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-[#22C55E] text-black font-medium'
                      : 'bg-[#0F1114] border border-[#1F2937] text-white'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}

        {sending && (
          <div className="flex justify-start">
            <div className="rounded-[18px] bg-[#0F1114] border border-[#1F2937] px-4 py-3 text-xs text-[#A1A1AA] flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#22C55E]" />
              <span>Coach is thinking...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Attached Photo Preview */}
      {attachedImage && (
        <div className="pt-2 flex items-center gap-2 shrink-0">
          <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-[#22C55E]/50">
            <img
              src={attachedImage.dataUrl}
              alt="Attached for coach"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => setAttachedImage(null)}
              aria-label="Remove attached photo"
              className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/80 text-white flex items-center justify-center"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          <span className="text-[11px] text-[#A1A1AA]">Photo ready to send</span>
        </div>
      )}

      {/* Input Bar with Voice & Image Attachment */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="pt-3 flex items-center gap-1.5 shrink-0"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            handleImagePick(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={aiUnavailable || sending}
          aria-label="Attach photo"
          className="min-h-[46px] min-w-[42px] rounded-2xl bg-[#0F1114] border border-[#1F2937] text-[#A1A1AA] hover:text-[#22C55E] flex items-center justify-center disabled:opacity-40 shrink-0"
        >
          <ImagePlus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleToggleVoice}
          disabled={aiUnavailable || sending}
          aria-label={listening ? 'Stop voice input' : 'Start voice input'}
          className={`min-h-[46px] min-w-[42px] rounded-2xl border flex items-center justify-center disabled:opacity-40 shrink-0 ${
            listening
              ? 'bg-red-500/20 border-red-500 text-red-400 animate-pulse'
              : 'bg-[#0F1114] border-[#1F2937] text-[#A1A1AA] hover:text-[#22C55E]'
          }`}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={aiUnavailable}
          placeholder={
            isGuestMode
              ? 'Sign in with Google to chat...'
              : !isOnline
                ? 'Reconnect to chat...'
                : listening
                  ? 'Listening...'
                  : 'Ask your coach anything...'
          }
          maxLength={1500}
          className="flex-1 min-w-0 min-h-[46px] rounded-2xl bg-[#0F1114] border border-[#1F2937] px-3.5 text-sm text-white placeholder-[#A1A1AA]/70 focus:outline-none focus:border-[#22C55E] disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={(!input.trim() && !attachedImage) || sending || aiUnavailable}
          className="min-h-[46px] min-w-[46px] rounded-2xl bg-[#22C55E] text-black flex items-center justify-center disabled:opacity-40 active:scale-95 transition-transform shrink-0"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
