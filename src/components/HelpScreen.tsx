import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HelpCircle,
  Instagram,
  Youtube,
} from 'lucide-react';

interface HelpScreenProps {
  onBack: () => void;
}

const YOUTUBE_URL = 'https://youtube.com/@rajdeep_das_hub?si=5NtRmgyNsasDhTlT';
const INSTAGRAM_URL = 'https://www.instagram.com/rajdeepdashub?hvrq=YjBxYnA5bWltZW40';

const FAQ_ITEMS: Array<{ q: string; a: string }> = [
  {
    q: 'How does the plan work?',
    a: 'APEX FIT calculates your BMR, TDEE, safe calorie floor, protein, carbs, fat, and daily water target from your onboarding answers using standard nutrition math. Then your weekly workout schedule and West Bengal meal plan are matched to your equipment, injuries, diet type, and calorie targets.',
  },
  {
    q: 'How do I sync my watch?',
    a: 'On Android phones, install Google Health Connect and allow your watch app (Samsung Health, Fitbit, Garmin, or Zepp) to write Steps and Sleep to Health Connect. Then tap "Connect watch" in the Activity section. On iPhone or browser preview, empty rings appear until you add real data manually or tap "Preview with sample data".',
  },
  {
    q: 'How accurate are the calorie numbers?',
    a: 'All food, walking burn, and macro numbers are practical estimates—not lab measurements. Cooking oil, portion size, and homemade recipes change real food calories, and step calories depend on terrain and pace. Use weekly weight trends as your real guide.',
  },
  {
    q: 'How does the food scanner work?',
    a: 'When you snap or pick a meal photo, APEX FIT identifies the dishes on your plate and matches them against our 110-food West Bengal nutrition database whenever possible (or estimates macros when not listed). You can adjust portion multipliers before logging.',
  },
  {
    q: 'Why are steps not updating?',
    a: 'First check that your watch app is syncing into Google Health Connect and that Health Connect read permission is enabled for APEX FIT (Profile > Permissions). On web browser previews or phones without Health Connect, you can tap "Add steps manually" anytime.',
  },
  {
    q: 'How do I change my goal?',
    a: 'Go to Profile and tap "Edit answers & regenerate plan". Update your target weight, goal, pace, or weekly workout days, then tap "Generate my plan" to recalculate your targets.',
  },
  {
    q: 'Is my data private?',
    a: 'Yes. Your profile, meals, activity logs, custom workouts, and coach chat are stored privately in your own Firebase account and protected by strict security rules so no other user can read or modify them. APEX FIT has zero ads or third-party trackers.',
  },
  {
    q: 'How do I delete my account and data?',
    a: 'Open the Profile tab, scroll to the bottom, and tap "Delete my account and data". Confirm the prompt to permanently erase your workout logs, nutrition history, activity data, and Firebase account.',
  },
];

export const HelpScreen: React.FC<HelpScreenProps> = ({ onBack }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-5 pb-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D0D0D] border border-[#222222] flex items-center justify-center text-white active:scale-95"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-white">Help &amp; FAQ</h1>
          <p className="text-xs text-[#A1A1AA]">Quick answers &amp; developer links</p>
        </div>
      </div>

      {/* FAQ Accordion */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] divide-y divide-[#222222] overflow-hidden">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q}>
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full min-h-[54px] px-4 py-3.5 flex items-center justify-between gap-3 text-left active:bg-[#161616] transition-colors"
              >
                <span className="flex items-center gap-2.5 text-sm font-semibold text-white">
                  <HelpCircle className="w-4 h-4 text-[#22C55E] shrink-0" />
                  <span>{item.q}</span>
                </span>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                )}
              </button>
              {isOpen && (
                <div className="px-4 pb-4 pl-10 text-xs text-[#A1A1AA] leading-relaxed">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Developer Section */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#22C55E]">
            Developer
          </div>
          <h2 className="text-lg font-bold text-white mt-0.5">Made by Rajdeep Das Hub</h2>
          <p className="text-xs text-[#A1A1AA] mt-1 leading-relaxed">
            Follow for fitness builds, West Bengal nutrition updates, and new feature releases.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a
            href={YOUTUBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] px-4 flex items-center justify-between gap-2 text-sm font-semibold text-white active:scale-[0.98] transition-transform"
          >
            <span className="flex items-center gap-2.5">
              <Youtube className="w-5 h-5 text-[#EF4444]" />
              <span>YouTube</span>
            </span>
            <ExternalLink className="w-4 h-4 text-[#A1A1AA]" />
          </a>

          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] px-4 flex items-center justify-between gap-2 text-sm font-semibold text-white active:scale-[0.98] transition-transform"
          >
            <span className="flex items-center gap-2.5">
              <Instagram className="w-5 h-5 text-[#EC4899]" />
              <span>Instagram</span>
            </span>
            <ExternalLink className="w-4 h-4 text-[#A1A1AA]" />
          </a>
        </div>
      </div>
    </div>
  );
};
