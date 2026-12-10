import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Trash2,
  Loader2,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';
import {
  CalculatedTargets,
  CoachMessageRecord,
  DailyLog,
  UserProfileAnswers,
} from '../types';
import { sendCoachMessage } from '../services/apiService';

interface CoachTabProps {
  profile: UserProfileAnswers;
  targets: CalculatedTargets;
  todayLog: DailyLog;
  messages: CoachMessageRecord[];
  loading: boolean;
  onPersistMessage: (role: 'user' | 'assistant', text: string) => Promise<void>;
  onClearHistory: () => Promise<void>;
}

const SUGGESTION_CHIPS = [
  'Why am I not losing weight?',
  'রাতের জন্য প্রোটিনযুক্ত বাঙালি খাবার বলো',
  'Suggest a high-protein Bengali dinner',
  'Swap this exercise',
  'Fix my plan',
];

export const CoachTab: React.FC<CoachTabProps> = ({
  profile,
  targets,
  todayLog,
  messages,
  loading,
  onPersistMessage,
  onClearHistory,
}) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const handleSend = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || sending) return;
    setError(null);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      await onPersistMessage('user', trimmed);
      const reply = await sendCoachMessage(
        trimmed,
        messages,
        profile,
        targets,
        todayLog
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
            English, বাংলা or हिन्दी · Knows your targets &amp; today&apos;s logs
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#0D0D0D] border border-[#222222] flex items-center justify-center text-[#A1A1AA] hover:text-white"
            aria-label="Clear chat history"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Suggestion Chips */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-3 shrink-0">
        {SUGGESTION_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={sending}
            onClick={() => handleSend(chip)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#0D0D0D] border border-[#222222] text-xs font-medium text-white whitespace-nowrap shrink-0 active:scale-[0.98]"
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
          <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-6 text-center mt-4">
            <MessageSquare className="w-8 h-8 text-[#22C55E] mx-auto mb-3" />
            <h2 className="text-base font-bold text-white">Ask your coach anything</h2>
            <p className="mt-1.5 text-xs text-[#A1A1AA] leading-relaxed">
              Get meal swaps with West Bengal dishes, workout adjustments, or plateau advice tailored to your {targets.calories} kcal and {targets.proteinG}g protein target.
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
                      : 'bg-[#0D0D0D] border border-[#222222] text-white'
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
            <div className="rounded-[18px] bg-[#0D0D0D] border border-[#222222] px-4 py-3 text-xs text-[#A1A1AA] flex items-center gap-2">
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

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="pt-3 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask in English, বাংলা or हिन्दी..."
          maxLength={1500}
          className="flex-1 min-h-[48px] rounded-2xl bg-[#0D0D0D] border border-[#222222] px-4 text-sm text-white placeholder-[#A1A1AA]/70 focus:outline-none focus:border-[#22C55E]"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="min-h-[48px] min-w-[48px] rounded-2xl bg-[#22C55E] text-black flex items-center justify-center disabled:opacity-40 active:scale-95 transition-transform"
          aria-label="Send message"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};
