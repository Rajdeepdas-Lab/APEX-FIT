import React from 'react';
import { Check, X } from 'lucide-react';
import { AvatarPresetId } from '../types/muscleDrive';

export interface AvatarPresetOption {
  id: AvatarPresetId;
  label: string;
  bg: string;
  accent: string;
  svg: React.ReactNode;
}

export const AVATAR_PRESETS: AvatarPresetOption[] = [
  {
    id: 'photo',
    label: 'Portrait',
    bg: '#121417',
    accent: '#22C55E',
    svg: null,
  },
  {
    id: 'apex-emerald',
    label: 'Apex Peak',
    bg: '#0C1F14',
    accent: '#22C55E',
    svg: (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" rx="18" fill="#0C1F14" />
        <path d="M12 46 L32 14 L52 46 Z" fill="none" stroke="#22C55E" strokeWidth="4" strokeLinejoin="round" />
        <path d="M22 46 L32 28 L42 46" fill="#22C55E" fillOpacity="0.35" />
      </svg>
    ),
  },
  {
    id: 'slate-runner',
    label: 'Stride',
    bg: '#12161F',
    accent: '#38BDF8',
    svg: (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" rx="18" fill="#12161F" />
        <circle cx="38" cy="18" r="6" fill="#38BDF8" />
        <path d="M20 46 L31 32 L40 36 L47 26" fill="none" stroke="#22C55E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M22 28 L34 26 L36 38" fill="none" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'iron-hex',
    label: 'Iron Hex',
    bg: '#161619',
    accent: '#22C55E',
    svg: (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" rx="18" fill="#161619" />
        <polygon points="32,12 50,22 50,42 32,52 14,42 14,22" fill="none" stroke="#22C55E" strokeWidth="3.5" />
        <rect x="21" y="29" width="22" height="6" rx="3" fill="#22C55E" />
        <rect x="17" y="24" width="5" height="16" rx="2" fill="#4ADE80" />
        <rect x="42" y="24" width="5" height="16" rx="2" fill="#4ADE80" />
      </svg>
    ),
  },
  {
    id: 'pulse-wave',
    label: 'Pulse',
    bg: '#19141C',
    accent: '#A855F7',
    svg: (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" rx="18" fill="#19141C" />
        <path d="M8 34 H20 L26 20 L34 44 L40 28 L46 34 H56" fill="none" stroke="#A855F7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'summit-peak',
    label: 'Horizon',
    bg: '#1C1610',
    accent: '#F97316',
    svg: (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" rx="18" fill="#1C1610" />
        <circle cx="32" cy="30" r="12" fill="#F97316" fillOpacity="0.85" />
        <path d="M10 44 Q32 30 54 44 L54 52 L10 52 Z" fill="#0F1114" stroke="#F97316" strokeWidth="2.5" />
      </svg>
    ),
  },
  {
    id: 'core-ring',
    label: 'Focus Ring',
    bg: '#0E1917',
    accent: '#22C55E',
    svg: (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" rx="18" fill="#0E1917" />
        <circle cx="32" cy="32" r="18" fill="none" stroke="#1F2937" strokeWidth="5" />
        <circle cx="32" cy="32" r="18" fill="none" stroke="#22C55E" strokeWidth="5" strokeDasharray="84 113" strokeLinecap="round" transform="rotate(-90 32 32)" />
        <circle cx="32" cy="32" r="6" fill="#4ADE80" />
      </svg>
    ),
  },
  {
    id: 'bolt-fit',
    label: 'Momentum',
    bg: '#121912',
    accent: '#4ADE80',
    svg: (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" rx="18" fill="#121912" />
        <path d="M36 12 L18 35 H31 L27 52 L46 29 H33 Z" fill="#22C55E" stroke="#4ADE80" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'zen-flow',
    label: 'Balance',
    bg: '#11161C',
    accent: '#38BDF8',
    svg: (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" rx="18" fill="#11161C" />
        <circle cx="32" cy="32" r="16" fill="none" stroke="#38BDF8" strokeWidth="3.5" />
        <path d="M16 32 Q24 20 32 32 T48 32" fill="none" stroke="#22C55E" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    ),
  },
];

export function getAvatarPreset(id?: AvatarPresetId): AvatarPresetOption {
  return AVATAR_PRESETS.find((p) => p.id === id) ?? AVATAR_PRESETS[0];
}

interface AvatarPickerModalProps {
  currentPreset: AvatarPresetId;
  photoSrc: string;
  onSelect: (id: AvatarPresetId) => void;
  onClose: () => void;
}

export const AvatarPickerModal: React.FC<AvatarPickerModalProps> = ({
  currentPreset,
  photoSrc,
  onSelect,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Choose free avatar"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#0F1114] border border-[#1F2937] p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Choose Your Avatar</h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5">All presets are 100% free.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close avatar picker"
            className="w-9 h-9 rounded-xl bg-[#121417] border border-[#1F2937] flex items-center justify-center text-[#A1A1AA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {AVATAR_PRESETS.map((preset) => {
            const active = currentPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onSelect(preset.id);
                  onClose();
                }}
                className={`rounded-2xl p-2 border flex flex-col items-center gap-1.5 transition-all active:scale-95 ${
                  active
                    ? 'bg-[#22C55E]/10 border-[#22C55E]'
                    : 'bg-[#121417] border-[#1F2937]'
                }`}
              >
                <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-black">
                  {preset.id === 'photo' ? (
                    <img
                      src={photoSrc}
                      alt="Default athlete portrait"
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    preset.svg
                  )}
                  {active && (
                    <div className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#22C55E] text-black flex items-center justify-center">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  )}
                </div>
                <span className="text-[11px] font-semibold text-white truncate max-w-full">
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
