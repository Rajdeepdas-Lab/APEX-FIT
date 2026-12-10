import React from 'react';
import {
  getMuscleMappingForExercise,
  MUSCLE_LABELS,
  MuscleId,
} from '../data/muscleMap';

interface MuscleMapProps {
  exerciseId?: string;
  compact?: boolean;
}

const PRIMARY_COLOR = '#16a34a';
const SECONDARY_COLOR = '#86efac';
const UNUSED_COLOR = '#6b7280';

export const MuscleMap: React.FC<MuscleMapProps> = ({ exerciseId, compact = false }) => {
  const mapping = getMuscleMappingForExercise(exerciseId);
  const primarySet = new Set<MuscleId>(mapping.primary);
  const secondarySet = new Set<MuscleId>(mapping.secondary);

  const getFill = (id: MuscleId): string => {
    if (primarySet.has(id)) return PRIMARY_COLOR;
    if (secondarySet.has(id)) return SECONDARY_COLOR;
    return UNUSED_COLOR;
  };

  const getOpacity = (id: MuscleId): number => {
    if (primarySet.has(id)) return 0.96;
    if (secondarySet.has(id)) return 0.9;
    return 0.58;
  };

  const muscleStroke = '#161616';

  return (
    <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#22C55E]">Muscles worked</span>
        <div className="flex items-center gap-3 text-[10px] text-[#A1A1AA]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#16a34a] inline-block" />
            Primary
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#86efac] inline-block" />
            Secondary
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#6b7280]/70 inline-block" />
            Unused
          </span>
        </div>
      </div>

      {/* Anatomical Front & Back Body Diagrams */}
      <div className={`grid grid-cols-2 gap-2 ${compact ? 'max-h-[210px]' : ''}`}>
        {/* FRONT VIEW */}
        <div className="flex flex-col items-center">
          <svg
            viewBox="0 0 220 380"
            className={compact ? 'h-44 w-auto' : 'h-56 w-auto'}
            role="img"
            aria-label="Front muscle diagram"
          >
            {/* Head, Neck, Hands & Feet Base */}
            <g fill="#52525B" stroke={muscleStroke} strokeWidth="1.4" strokeLinejoin="round">
              {/* Head & Jaw */}
              <path d="M110 10 C98 10 92 20 93 33 C94 46 101 56 110 56 C119 56 126 46 127 33 C128 20 122 10 110 10 Z" />
              {/* Neck */}
              <path d="M99 54 Q110 58 121 54 L124 68 Q110 74 96 68 Z" />
              {/* Left & Right Hands */}
              <path d="M27 181 L19 194 L14 206 L18 207 L24 198 L20 212 L24 213 L29 200 L28 214 L32 214 L34 200 L37 211 L40 210 L39 194 L35 182 Z" />
              <path d="M193 181 L201 194 L206 206 L202 207 L196 198 L200 212 L196 213 L191 200 L192 214 L188 214 L186 200 L183 211 L180 210 L181 194 L185 182 Z" />
              {/* Groin & Kneecaps */}
              <path d="M95 189 Q110 198 125 189 L115 212 L110 215 L105 212 Z" />
              <ellipse cx="83" cy="268" rx="9" ry="7" />
              <ellipse cx="137" cy="268" rx="9" ry="7" />
              {/* Left & Right Feet */}
              <path d="M77 346 L89 346 L90 364 Q83 372 72 368 Q67 363 73 353 Z" />
              <path d="M131 346 L143 346 L147 353 Q153 363 148 368 Q137 372 130 364 Z" />
            </g>

            {/* Front Shoulders (Anterior Deltoid) */}
            <path
              id="front-shoulders"
              d="M74 68 Q57 70 50 86 Q57 92 71 86 L77 73 Z M146 68 Q163 70 170 86 Q163 92 149 86 L143 73 Z"
              fill={getFill('front-shoulders')}
              fillOpacity={getOpacity('front-shoulders')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Side Shoulders (Lateral Deltoid) */}
            <path
              id="side-shoulders"
              d="M50 86 Q41 96 44 114 Q53 113 59 98 Q56 91 50 86 Z M170 86 Q179 96 176 114 Q167 113 161 98 Q164 91 170 86 Z"
              fill={getFill('side-shoulders')}
              fillOpacity={getOpacity('side-shoulders')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Chest (Pectorals L & R) */}
            <path
              id="chest"
              d="M78 72 L108 75 L108 107 Q84 110 70 98 Q69 84 78 72 Z M142 72 L112 75 L112 107 Q136 110 150 98 Q151 84 142 72 Z"
              fill={getFill('chest')}
              fillOpacity={getOpacity('chest')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Biceps */}
            <path
              id="biceps"
              d="M44 115 Q54 113 62 104 L65 130 Q54 140 43 137 Z M176 115 Q166 113 158 104 L155 130 Q166 140 177 137 Z"
              fill={getFill('biceps')}
              fillOpacity={getOpacity('biceps')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Forearms */}
            <path
              id="forearms"
              d="M43 139 L59 138 L47 179 L31 180 Z M177 139 L161 138 L173 179 L189 180 Z"
              fill={getFill('forearms')}
              fillOpacity={getOpacity('forearms')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Abs (6-pack + Lower Abs) */}
            <path
              id="abs"
              d="M95 110 L108 110 L108 125 L94 125 Z M112 110 L125 110 L126 125 L112 125 Z M94 127 L108 127 L108 142 L94 142 Z M112 127 L126 127 L126 142 L112 142 Z M94 144 L108 144 L108 160 L96 160 Z M112 144 L126 144 L124 160 L112 160 Z M96 162 L124 162 L116 189 L104 189 Z"
              fill={getFill('abs')}
              fillOpacity={getOpacity('abs')}
              stroke={muscleStroke}
              strokeWidth="1.3"
              strokeLinejoin="round"
            />

            {/* Obliques & Serratus */}
            <path
              id="obliques"
              d="M74 108 Q83 114 91 114 L92 166 Q79 162 76 140 Z M146 108 Q137 114 129 114 L128 166 Q141 162 144 140 Z"
              fill={getFill('obliques')}
              fillOpacity={getOpacity('obliques')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Adductors (Inner Thighs) */}
            <path
              id="adductors"
              d="M90 192 L102 215 L96 254 L87 246 Z M130 192 L118 215 L124 254 L133 246 Z"
              fill={getFill('adductors')}
              fillOpacity={getOpacity('adductors')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Quads (Rectus Femoris + Vastus Heads) */}
            <path
              id="quads"
              d="M72 182 Q63 214 70 254 L84 258 L89 204 Z M89 194 L95 256 L84 258 Z M148 182 Q157 214 150 254 L136 258 L131 204 Z M131 194 L125 256 L136 258 Z"
              fill={getFill('quads')}
              fillOpacity={getOpacity('quads')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Front Lower Legs / Calves & Tibialis */}
            <path
              id="calves"
              d="M72 276 Q66 306 76 342 L89 342 Q94 310 90 278 Z M148 276 Q154 306 144 342 L131 342 Q126 310 130 278 Z"
              fill={getFill('calves')}
              fillOpacity={getOpacity('calves')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-[10px] font-medium text-[#A1A1AA] mt-1">Front</span>
        </div>

        {/* BACK VIEW */}
        <div className="flex flex-col items-center">
          <svg
            viewBox="0 0 220 380"
            className={compact ? 'h-44 w-auto' : 'h-56 w-auto'}
            role="img"
            aria-label="Back muscle diagram"
          >
            {/* Head, Hands & Heels Base */}
            <g fill="#52525B" stroke={muscleStroke} strokeWidth="1.4" strokeLinejoin="round">
              <path d="M110 10 C98 10 92 20 93 33 C94 46 101 53 110 53 C119 53 126 46 127 33 C128 20 122 10 110 10 Z" />
              {/* Left & Right Hands */}
              <path d="M27 181 L19 194 L14 206 L18 207 L24 198 L20 212 L24 213 L29 200 L28 214 L32 214 L34 200 L37 211 L40 210 L39 194 L35 182 Z" />
              <path d="M193 181 L201 194 L206 206 L202 207 L196 198 L200 212 L196 213 L191 200 L192 214 L188 214 L186 200 L183 211 L180 210 L181 194 L185 182 Z" />
              {/* Heels */}
              <path d="M77 346 L89 346 L88 369 Q81 372 75 366 Z" />
              <path d="M131 346 L143 346 L145 366 Q139 372 132 369 Z" />
            </g>

            {/* Traps (Upper & Middle Trapezius) */}
            <path
              id="traps"
              d="M99 48 L121 48 L142 71 L110 112 L78 71 Z"
              fill={getFill('traps')}
              fillOpacity={getOpacity('traps')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Rear Shoulders */}
            <path
              id="rear-shoulders"
              d="M74 71 Q56 72 52 90 Q62 97 75 88 Z M146 71 Q164 72 168 90 Q158 97 145 88 Z"
              fill={getFill('rear-shoulders')}
              fillOpacity={getOpacity('rear-shoulders')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Side Shoulders */}
            <path
              id="side-shoulders"
              d="M52 86 Q42 96 44 113 Q53 111 58 97 Z M168 86 Q178 96 176 113 Q167 111 162 97 Z"
              fill={getFill('side-shoulders')}
              fillOpacity={getOpacity('side-shoulders')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Triceps */}
            <path
              id="triceps"
              d="M44 114 Q54 110 64 100 L66 134 Q54 141 43 138 Z M176 114 Q166 110 156 100 L154 134 Q166 141 177 138 Z"
              fill={getFill('triceps')}
              fillOpacity={getOpacity('triceps')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Forearms */}
            <path
              id="forearms"
              d="M43 140 L59 138 L47 179 L31 180 Z M177 140 L161 138 L173 179 L189 180 Z"
              fill={getFill('forearms')}
              fillOpacity={getOpacity('forearms')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Lats (Upper & Outer Back Wings L & R) */}
            <path
              id="lats"
              d="M73 92 L108 114 L106 145 L82 155 Q70 128 73 92 Z M147 92 L112 114 L114 145 L138 155 Q150 128 147 92 Z"
              fill={getFill('lats')}
              fillOpacity={getOpacity('lats')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Lower Back (Erector Spinae / Thoracolumbar) */}
            <path
              id="lower-back"
              d="M84 146 L108 139 L136 146 L124 176 L110 180 L96 176 Z"
              fill={getFill('lower-back')}
              fillOpacity={getOpacity('lower-back')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Glutes (Left & Right) */}
            <path
              id="glutes"
              d="M76 174 Q94 172 108 182 L107 216 Q84 222 71 206 Q70 188 76 174 Z M144 174 Q126 172 112 182 L113 216 Q136 222 149 206 Q150 188 144 174 Z"
              fill={getFill('glutes')}
              fillOpacity={getOpacity('glutes')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Hamstrings (Back Thighs) */}
            <path
              id="hamstrings"
              d="M72 212 Q89 221 106 218 L100 268 L74 266 Q66 238 72 212 Z M148 212 Q131 221 114 218 L120 268 L146 266 Q154 238 148 212 Z"
              fill={getFill('hamstrings')}
              fillOpacity={getOpacity('hamstrings')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Calves (Gastrocnemius & Soleus) */}
            <path
              id="calves"
              d="M74 274 Q87 270 98 278 Q100 308 89 344 L76 344 Q67 308 74 274 Z M146 274 Q133 270 122 278 Q120 308 131 344 L144 344 Q153 308 146 274 Z"
              fill={getFill('calves')}
              fillOpacity={getOpacity('calves')}
              stroke={muscleStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-[10px] font-medium text-[#A1A1AA] mt-1">Back</span>
        </div>
      </div>

      {/* Primary & Secondary Muscle Labels */}
      <div className="space-y-1.5 pt-1 border-t border-[#222222]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-[#16a34a]">Primary:</span>
          {mapping.primary.length > 0 ? (
            mapping.primary.map((m) => (
              <span
                key={m}
                className="text-[11px] px-2 py-0.5 rounded-md bg-[#16a34a]/15 border border-[#16a34a]/40 text-[#86efac]"
              >
                {MUSCLE_LABELS[m]}
              </span>
            ))
          ) : (
            <span className="text-[11px] text-[#A1A1AA]">Full body</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-[#86efac]">Secondary:</span>
          {mapping.secondary.length > 0 ? (
            mapping.secondary.map((m) => (
              <span
                key={m}
                className="text-[11px] px-2 py-0.5 rounded-md bg-[#86efac]/10 border border-[#86efac]/30 text-white/90"
              >
                {MUSCLE_LABELS[m]}
              </span>
            ))
          ) : (
            <span className="text-[11px] text-[#A1A1AA]">None</span>
          )}
        </div>
      </div>
    </div>
  );
};
