import React from 'react';
import {
  Award,
  Calendar,
  Crown,
  Dumbbell,
  Flame,
  Footprints,
  GraduationCap,
  Lock,
  MapPin,
  RotateCcw,
  Trophy,
  Zap,
} from 'lucide-react';
import { ACHIEVEMENT_BADGES, computeLevelFromXp } from '../data/achievements';
import { SoloProgressStats } from '../types/muscleDrive';

interface AchievementsSectionProps {
  stats: SoloProgressStats;
}

function BadgeIcon({ name, unlocked }: { name: string; unlocked: boolean }) {
  const cls = `w-5 h-5 ${unlocked ? 'text-[#22C55E]' : 'text-[#52525B]'}`;
  switch (name) {
    case 'Dumbbell':
      return <Dumbbell className={cls} />;
    case 'Flame':
      return <Flame className={cls} />;
    case 'Crown':
      return <Crown className={cls} />;
    case 'Award':
      return <Award className={cls} />;
    case 'Trophy':
      return <Trophy className={cls} />;
    case 'Zap':
      return <Zap className={cls} />;
    case 'MapPin':
      return <MapPin className={cls} />;
    case 'Footprints':
      return <Footprints className={cls} />;
    case 'RotateCcw':
      return <RotateCcw className={cls} />;
    case 'Calendar':
      return <Calendar className={cls} />;
    case 'GraduationCap':
      return <GraduationCap className={cls} />;
    default:
      return <Award className={cls} />;
  }
}

export const AchievementsSection: React.FC<AchievementsSectionProps> = ({ stats }) => {
  const levelInfo = computeLevelFromXp(stats.xpTotal);
  const unlockedSet = new Set(stats.unlockedBadgeIds || []);

  return (
    <div className="rounded-[20px] bg-[#0F1114] border border-[#1F2937] p-4 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#22C55E]">
            Personal Progress · Solo &amp; Private
          </div>
          <h3 className="text-lg font-bold text-white mt-0.5 tabular-nums">
            Level {levelInfo.level} · {levelInfo.title}
          </h3>
          <p className="text-xs text-[#A1A1AA] tabular-nums">
            {stats.xpTotal.toLocaleString()} XP total
            {levelInfo.xpForNextLevel > 0
              ? ` · ${levelInfo.xpForNextLevel} XP to Level ${levelInfo.level + 1}`
              : ' · Max Level Reached'}
          </p>
        </div>
        <div className="text-right tabular-nums shrink-0">
          <div className="text-xs text-[#A1A1AA]">Streak</div>
          <div className="text-base font-bold text-[#F97316] flex items-center justify-end gap-1">
            <Flame className="w-4 h-4" />
            <span>{stats.currentStreakDays}d</span>
          </div>
        </div>
      </div>

      {/* Level Progress Bar */}
      <div className="space-y-1">
        <div className="h-2.5 w-full rounded-full bg-[#121417] border border-[#1F2937] overflow-hidden">
          <div
            className="h-full bg-[#22C55E] rounded-full transition-all duration-300"
            style={{ width: `${levelInfo.progressPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#A1A1AA] tabular-nums">
          <span>{stats.workoutsCompleted} workouts</span>
          <span>{stats.totalRunKm.toFixed(1)} km run</span>
          <span>{unlockedSet.size}/{ACHIEVEMENT_BADGES.length} badges</span>
        </div>
      </div>

      {/* 12 Free Digital Badges Grid */}
      <div className="grid grid-cols-3 gap-2">
        {ACHIEVEMENT_BADGES.map((badge) => {
          const unlocked = unlockedSet.has(badge.id);
          return (
            <div
              key={badge.id}
              title={badge.description}
              className={`rounded-2xl p-2.5 border text-center flex flex-col items-center gap-1.5 ${
                unlocked
                  ? 'bg-[#22C55E]/10 border-[#22C55E]/40'
                  : 'bg-[#121417] border-[#1F2937] opacity-65'
              }`}
            >
              <div className="relative w-9 h-9 rounded-xl bg-black/50 border border-[#1F2937] flex items-center justify-center">
                <BadgeIcon name={badge.iconName} unlocked={unlocked} />
                {!unlocked && (
                  <Lock className="w-3 h-3 text-[#71717A] absolute -bottom-1 -right-1 bg-[#0F1114] rounded-full p-0.5" />
                )}
              </div>
              <div className="text-[11px] font-bold text-white leading-tight line-clamp-1">
                {badge.title}
              </div>
              <div className="text-[10px] text-[#A1A1AA] leading-tight line-clamp-1">
                {badge.thresholdLabel}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
