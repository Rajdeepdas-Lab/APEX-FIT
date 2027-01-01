import React from 'react';
import { EXERCISE_VIDEO_ID_ALIASES, normalizeExerciseVideoId } from '../data/exerciseVideos';

// ---------------------------------------------------------------------------
// Public catalog metadata (preserved for WorkoutTab, CustomPlanSection, etc.)
// ---------------------------------------------------------------------------
export type Exercise = {
  id: string;
  name: string;
  category: string;
  muscles: string;
  tip: string;
  eq?: number;
  hang?: number;
  z?: number;
  props?: { bench?: number[]; bar?: number };
  frames?: Array<Record<string, number>>;
};

export const EXERCISES: Exercise[] = [
  { id: 'arm-circles', name: 'Arm circles', category: 'Cardio', muscles: 'Shoulders, upper back', tip: 'Keep arms straight and draw smooth controlled circles.' },
  { id: 'jumping-jack', name: 'Jumping jack', category: 'Cardio', muscles: 'Full body', tip: 'Land softly and keep a steady rhythm.' },
  { id: 'high-knees', name: 'High knees', category: 'Cardio', muscles: 'Legs, heart', tip: 'Lift the knees to hip height.' },
  { id: 'butt-kicks', name: 'Butt kicks', category: 'Cardio', muscles: 'Hamstrings, calves', tip: 'Kick heels lightly toward your glutes.' },
  { id: 'squat', name: 'Bodyweight squat', category: 'Legs', muscles: 'Quads, glutes', tip: 'Sit back, chest up, knees over toes.' },
  { id: 'sumo-squat', name: 'Sumo squat', category: 'Legs', muscles: 'Inner thighs, glutes', tip: 'Take a wide stance with toes turned out.' },
  { id: 'lunges', name: 'Lunge', category: 'Legs', muscles: 'Quads, glutes, balance', tip: 'Drop straight down, front knee over ankle.' },
  { id: 'lateral-lunge', name: 'Lateral lunge', category: 'Legs', muscles: 'Quads, glutes, adductors', tip: 'Push hips back and keep the trailing leg straight.' },
  { id: 'step-ups', name: 'Step-up', category: 'Legs', muscles: 'Quads, glutes', tip: 'Drive through the heel of the top foot.' },
  { id: 'skaters', name: 'Skaters', category: 'Cardio', muscles: 'Glutes, legs, balance', tip: 'Bound side to side and stick each landing softly.' },
  { id: 'calf-raises', name: 'Calf raises', category: 'Legs', muscles: 'Calves', tip: 'Pause briefly at the top and lower with control.' },
  { id: 'wall-sit', name: 'Wall sit', category: 'Legs', muscles: 'Quads, glutes', tip: 'Press your back flat against the wall at 90 degrees.' },
  { id: 'inchworm', name: 'Inchworm', category: 'Full', muscles: 'Hamstrings, core, shoulders', tip: 'Keep legs long as you walk hands out to plank.' },
  { id: 'push-up', name: 'Push-up', category: 'Upper', muscles: 'Chest, triceps, core', tip: 'Keep your body in one straight line.' },
  { id: 'diamond-push-up', name: 'Diamond push-up', category: 'Upper', muscles: 'Triceps, chest', tip: 'Form a diamond under your chest and keep elbows tucked.' },
  { id: 'pike-push-up', name: 'Pike push-up', category: 'Upper', muscles: 'Shoulders, triceps', tip: 'Hips high, lower crown of head smoothly between hands.' },
  { id: 'bench-dips', name: 'Bench dips', category: 'Upper', muscles: 'Triceps, chest', tip: 'Elbows point back, shoulders stay down.' },
  { id: 'plank', name: 'Plank', category: 'Core', muscles: 'Core, shoulders', tip: 'Hips level, breathe steadily.' },
  { id: 'plank-shoulder-taps', name: 'Plank shoulder taps', category: 'Core', muscles: 'Core, shoulders', tip: 'Tap opposite shoulder without rocking your hips.' },
  { id: 'side-plank', name: 'Side plank', category: 'Core', muscles: 'Obliques, core', tip: 'Stack hips and lift your waist away from the floor.' },
  { id: 'burpees', name: 'Burpee', category: 'Full', muscles: 'Full body', tip: 'Move smoothly and land softly on the jump.' },
  { id: 'mountain-climbers', name: 'Mountain climber', category: 'Cardio', muscles: 'Core, shoulders, legs', tip: 'Hips low, drive the knees quickly.' },
  { id: 'bicycle-crunches', name: 'Bicycle crunch', category: 'Core', muscles: 'Abs, obliques', tip: 'Slow turns, elbow toward the opposite knee.' },
  { id: 'russian-twist', name: 'Russian twist', category: 'Core', muscles: 'Obliques, abs', tip: 'Rotate through your ribcage, keep chest tall.' },
  { id: 'leg-raises', name: 'Leg raise', category: 'Core', muscles: 'Lower abs', tip: 'Press your lower back into the floor.' },
  { id: 'flutter-kicks', name: 'Flutter kicks', category: 'Core', muscles: 'Lower abs, hip flexors', tip: 'Small fast kicks, lower back flat.' },
  { id: 'reverse-crunch', name: 'Reverse crunch', category: 'Core', muscles: 'Lower abs', tip: 'Curl hips smoothly off the floor using your core.' },
  { id: 'glute-bridge', name: 'Glute bridge', category: 'Legs', muscles: 'Glutes, hamstrings', tip: 'Squeeze at the top, ribs down.' },
  { id: 'superman', name: 'Superman', category: 'Core', muscles: 'Lower back, glutes', tip: 'Lift arms and legs together, look at the floor.' },
  { id: 'childs-pose', name: "Child's pose", category: 'Stretch', muscles: 'Lower back, shoulders', tip: 'Sit hips onto heels and breathe into your back.' },
  { id: 'cobra-stretch', name: 'Cobra stretch', category: 'Stretch', muscles: 'Abs, chest, spine', tip: 'Keep shoulders relaxed down away from ears.' },
  { id: 'chest-doorway-stretch', name: 'Chest doorway stretch', category: 'Stretch', muscles: 'Chest, front shoulders', tip: 'Step gently forward until you feel a mild chest stretch.' },
  { id: 'overhead-tricep-stretch', name: 'Overhead tricep stretch', category: 'Stretch', muscles: 'Triceps, lats', tip: 'Keep ribs down and gently draw the elbow inward.' },
  { id: 'hamstring-stretch', name: 'Hamstring stretch', category: 'Stretch', muscles: 'Hamstrings, lower back', tip: 'Hinge from the hips with a long spine.' },
  { id: 'quad-stretch', name: 'Quad stretch', category: 'Stretch', muscles: 'Quads, hip flexors', tip: 'Keep knees close together and stand tall.' },
  { id: 'shoulder-stretch', name: 'Cross-body shoulder stretch', category: 'Stretch', muscles: 'Shoulders, upper back', tip: 'Keep the stretched shoulder dropped down.' },
  { id: 'hip-flexor-stretch', name: 'Hip flexor stretch', category: 'Stretch', muscles: 'Hip flexors, glutes', tip: 'Tuck your pelvis slightly and glide hips forward.' },
  { id: 'cat-cow', name: 'Cat-cow stretch', category: 'Stretch', muscles: 'Spine, core, neck', tip: 'Move smoothly with your breath from tailbone to neck.' },
];

const CORE_38_IDS = new Set(EXERCISES.map((e) => e.id));

// Extra legacy catalog IDs mapped onto our crisp 38 vector animations
const LEGACY_VECTOR_ALIASES: Record<string, string> = {
  'bodyweight-squat': 'squat',
  'jump-squat': 'squat',
  'goblet-squat': 'squat',
  'standing-knee-raise': 'high-knees',
  'run-in-place': 'high-knees',
  crunch: 'reverse-crunch',
  'sit-up': 'reverse-crunch',
  'v-up': 'leg-raises',
  'dead-bug': 'bicycle-crunches',
  'bird-dog': 'cat-cow',
  'pull-up': 'overhead-tricep-stretch',
  'bent-over-row': 'inchworm',
  'dumbbell-curl': 'arm-circles',
  'dumbbell-deadlift': 'hamstring-stretch',
  'dumbbell-front-raise': 'arm-circles',
  'shoulder-press': 'overhead-tricep-stretch',
  'triceps-extension': 'overhead-tricep-stretch',
  ...EXERCISE_VIDEO_ID_ALIASES,
};

export function resolveVectorExerciseId(id?: string | null): string {
  const clean = (id || '').trim().toLowerCase();
  if (!clean) return 'jumping-jack';
  if (CORE_38_IDS.has(clean)) return clean;
  const fromVideoHelper = normalizeExerciseVideoId(clean);
  if (fromVideoHelper && CORE_38_IDS.has(fromVideoHelper)) return fromVideoHelper;
  const fromLegacy = LEGACY_VECTOR_ALIASES[clean];
  if (fromLegacy && CORE_38_IDS.has(fromLegacy)) return fromLegacy;
  return 'jumping-jack';
}

export function isKnownAnimationId(id: string): boolean {
  const clean = (id || '').trim().toLowerCase();
  return CORE_38_IDS.has(clean) || Boolean(LEGACY_VECTOR_ALIASES[clean]);
}

// ---------------------------------------------------------------------------
// Palette (strictly matching APEX FIT dark theme & user visual spec)
// ---------------------------------------------------------------------------
const C = {
  bg: '#121417',
  shadow: '#080A0C',
  skin: '#E5B391',
  skinBack: '#CA9674',
  hair: '#2A2D34',
  tank: '#22C55E',
  tankBack: '#16A34A',
  shorts: '#1F2937',
  shortsBack: '#151D28',
  shoe: '#D1D5DB',
  shoeBack: '#A7B0BC',
  sole: '#374151',
  arrow: '#4ADE80',
  prop: '#252B36',
  propLine: '#323A48',
};

// ---------------------------------------------------------------------------
// Reusable Flat-2D Athletic Silhouette Primitives (NO hinge dots, NO face!)
// ---------------------------------------------------------------------------
const GroundShadow: React.FC<{ cx?: number; cy?: number; rx?: number; ry?: number; className?: string }> = ({
  cx = 120,
  cy = 204,
  rx = 42,
  ry = 5.5,
  className = '',
}) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={C.shadow} opacity="0.58" className={className} />
);

const ArrowDef: React.FC<{ uid: string }> = ({ uid }) => (
  <defs>
    <marker
      id={`af-ah-${uid}`}
      viewBox="0 0 10 10"
      refX="7"
      refY="5"
      markerWidth="5.2"
      markerHeight="5.2"
      orient="auto-start-reverse"
    >
      <path d="M 1.5 1.5 L 8.5 5 L 1.5 8.5 z" fill={C.arrow} fillOpacity="0.82" />
    </marker>
  </defs>
);

const ArrowPath: React.FC<{ d: string; uid: string; both?: boolean; className?: string }> = ({
  d,
  uid,
  both = false,
  className = 'af-pulse',
}) => (
  <path
    d={d}
    fill="none"
    stroke={C.arrow}
    strokeOpacity="0.75"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    markerEnd={`url(#af-ah-${uid})`}
    markerStart={both ? `url(#af-ah-${uid})` : undefined}
    className={`af-arrow ${className}`}
  />
);

/** Smooth faceless athletic male head — front view */
const HeadFront: React.FC<{ cx?: number; cy?: number }> = ({ cx = 120, cy = 48 }) => (
  <g transform={`translate(${cx}, ${cy})`}>
    {/* Neck base */}
    <rect x="-5.5" y="10" width="11" height="14" rx="5" fill={C.skin} />
    {/* Ears */}
    <ellipse cx="-11.5" cy="0" rx="2.4" ry="3.8" fill={C.skinBack} />
    <ellipse cx="11.5" cy="0" rx="2.4" ry="3.8" fill={C.skinBack} />
    {/* Faceless oval head */}
    <ellipse cx="0" cy="-1" rx="11.5" ry="13.8" fill={C.skin} />
    {/* Clean hair cap */}
    <path
      d="M -11.6 -2 C -12.2 -12 -6.5 -16.8 0 -16.8 C 6.8 -16.8 12.2 -12 11.6 -2 C 10.6 -7.2 6.8 -9.8 0 -9.8 C -6.8 -9.8 -10.6 -7.2 -11.6 -2 Z"
      fill={C.hair}
    />
  </g>
);

/** Smooth faceless athletic male head — side profile facing right (+x) */
const HeadSide: React.FC<{ cx?: number; cy?: number; flip?: boolean }> = ({
  cx = 0,
  cy = -62,
  flip = false,
}) => (
  <g transform={`translate(${cx}, ${cy})${flip ? ' scale(-1,1)' : ''}`}>
    {/* Neck */}
    <rect x="-5.5" y="8" width="11" height="14" rx="5" fill={C.skin} />
    {/* Head oval */}
    <ellipse cx="1" cy="-2" rx="11.2" ry="13.2" fill={C.skin} />
    {/* Sleek hair cap */}
    <path
      d="M -10.2 -2 C -10.6 -12.2 -4.8 -16.6 2 -16.2 C 8.4 -15.8 11.8 -11.2 11.2 -6.6 C 6.8 -8.8 1.5 -8.5 -3.4 -5.4 C -5.2 -2 -6.8 1.2 -9.4 2.5 C -10.1 1.2 -10.2 -0.5 -10.2 -2 Z"
      fill={C.hair}
    />
  </g>
);

/** Contoured sleeveless athletic tank top — front view centered at hip y=118 */
const TorsoFront: React.FC<{ cx?: number; shoulderY?: number; hipY?: number }> = ({
  cx = 120,
  shoulderY = 70,
  hipY = 118,
}) => (
  <g>
    {/* Skin shoulder caps connecting cleanly under tank cutout */}
    <path
      d={`M ${cx - 21} ${shoulderY + 5} Q ${cx} ${shoulderY - 2} ${cx + 21} ${shoulderY + 5} L ${cx + 18} ${shoulderY + 22} L ${cx - 18} ${shoulderY + 22} Z`}
      fill={C.skin}
    />
    {/* Emerald contoured tank top */}
    <path
      d={`M ${cx - 16} ${shoulderY + 2}
          Q ${cx - 9} ${shoulderY - 1} ${cx - 8} ${shoulderY + 2}
          Q ${cx} ${shoulderY + 12} ${cx + 8} ${shoulderY + 2}
          Q ${cx + 9} ${shoulderY - 1} ${cx + 16} ${shoulderY + 2}
          Q ${cx + 15} ${shoulderY + 15} ${cx + 17.5} ${shoulderY + 20}
          L ${cx + 14} ${hipY}
          Q ${cx} ${hipY + 3} ${cx - 14} ${hipY}
          L ${cx - 17.5} ${shoulderY + 20}
          Q ${cx - 15} ${shoulderY + 15} ${cx - 16} ${shoulderY + 2} Z`}
      fill={C.tank}
    />
    {/* Athletic shorts waistband */}
    <path
      d={`M ${cx - 14.5} ${hipY - 2} Q ${cx} ${hipY + 1} ${cx + 14.5} ${hipY - 2} L ${cx + 16} ${hipY + 12} Q ${cx} ${hipY + 15} ${cx - 16} ${hipY + 12} Z`}
      fill={C.shorts}
    />
  </g>
);

/** Contoured sleeveless athletic tank top — side view anchored at hip (0, 0), shoulders at (0, -48) */
const TorsoSide: React.FC = () => (
  <g>
    {/* Skin shoulder root */}
    <ellipse cx="0" cy="-42" rx="10.5" ry="9" fill={C.skin} />
    {/* Emerald tank */}
    <path
      d="M -11 -42 C -11 -49 -4 -51 3 -49 C 9 -47 12 -39 11 -30 L 10 0 Q 0 3 -10 0 L -11.5 -24 Z"
      fill={C.tank}
    />
    {/* Subtle chest athletic highlight edge */}
    <path
      d="M 8 -40 C 10.5 -34 10.5 -25 9 -10"
      fill="none"
      stroke="#4ADE80"
      strokeOpacity="0.28"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Shorts pelvis wrap */}
    <path d="M -11 -4 Q 0 -1 11 -4 L 12 9 Q 0 12 -12 9 Z" fill={C.shorts} />
  </g>
);

/** Minimal sneaker facing right (+x), ankle anchored at (0,0) */
const ShoeSide: React.FC<{ back?: boolean; flip?: boolean }> = ({ back = false, flip = false }) => (
  <g transform={flip ? 'scale(-1,1)' : undefined}>
    <path
      d="M -7 -1 C -7 -4.5 -3 -5.5 2 -5 L 13 -1 C 16.5 -0.2 17 4.2 13.5 5.2 L -6.5 5.2 C -8.2 5.2 -8.2 1 -7 -1 Z"
      fill={back ? C.shoeBack : C.shoe}
    />
    <path d="M -7 3.2 L 15 3.2 C 15.2 4.8 14 5.8 12.5 5.8 L -6.2 5.8 C -7.5 5.8 -7.8 4.4 -7 3.2 Z" fill={C.sole} />
  </g>
);

/** Minimal sneaker — front view, ankle anchored at (0,0) */
const ShoeFront: React.FC<{ side?: 'l' | 'r'; back?: boolean }> = ({ side = 'l', back = false }) => {
  const dir = side === 'l' ? -1 : 1;
  return (
    <g transform={`scale(${dir},1)`}>
      <path
        d="M -5.5 -2.5 L 5.5 -2.5 C 7.5 1 10 2.5 9.5 5.2 L -6.5 5.2 C -7.2 2.2 -6.5 -0.5 -5.5 -2.5 Z"
        fill={back ? C.shoeBack : C.shoe}
      />
      <rect x="-6.8" y="3.8" width="16.4" height="2.4" rx="1.2" fill={C.sole} />
    </g>
  );
};

/** Seamless rounded arm segment chain anchored at shoulder (0,0) pointing DOWN (+y) at 0deg */
const ArmChain: React.FC<{
  x: number;
  y: number;
  upperAngle?: number;
  forearmAngle?: number;
  upperLen?: number;
  foreLen?: number;
  back?: boolean;
  upperClass?: string;
  foreClass?: string;
  children?: React.ReactNode;
}> = ({
  x,
  y,
  upperAngle = 0,
  forearmAngle = 0,
  upperLen = 26,
  foreLen = 24,
  back = false,
  upperClass = '',
  foreClass = '',
  children,
}) => {
  const skin = back ? C.skinBack : C.skin;
  return (
    <g transform={`translate(${x}, ${y})`}>
      <g className={`af-joint ${upperClass}`} style={{ transform: `rotate(${upperAngle}deg)` }}>
        <line x1="0" y1="0" x2="0" y2={upperLen} stroke={skin} strokeWidth="9.8" strokeLinecap="round" />
        <g transform={`translate(0, ${upperLen})`}>
          <g className={`af-joint ${foreClass}`} style={{ transform: `rotate(${forearmAngle}deg)` }}>
            <line x1="0" y1="0" x2="0" y2={foreLen} stroke={skin} strokeWidth="8.6" strokeLinecap="round" />
            <circle cx="0" cy={foreLen + 1} r="4.3" fill={skin} />
            {children}
          </g>
        </g>
      </g>
    </g>
  );
};

/** Seamless rounded leg segment chain anchored at hip (0,0) pointing DOWN (+y) at 0deg */
const LegChain: React.FC<{
  x: number;
  y: number;
  thighAngle?: number;
  shinAngle?: number;
  footAngle?: number;
  thighLen?: number;
  shinLen?: number;
  frontView?: boolean;
  shoeSide?: 'l' | 'r';
  back?: boolean;
  thighClass?: string;
  shinClass?: string;
  footClass?: string;
  shortsLen?: number;
}> = ({
  x,
  y,
  thighAngle = 0,
  shinAngle = 0,
  footAngle = 0,
  thighLen = 38,
  shinLen = 38,
  frontView = false,
  shoeSide = 'l',
  back = false,
  thighClass = '',
  shinClass = '',
  footClass = '',
  shortsLen = 21,
}) => {
  const skin = back ? C.skinBack : C.skin;
  const shorts = back ? C.shortsBack : C.shorts;
  return (
    <g transform={`translate(${x}, ${y})`}>
      <g className={`af-joint ${thighClass}`} style={{ transform: `rotate(${thighAngle}deg)` }}>
        <line x1="0" y1="0" x2="0" y2={thighLen} stroke={skin} strokeWidth="14" strokeLinecap="round" />
        {/* Shorts cuff overlapping thigh smoothly */}
        <line x1="0" y1="-2" x2="0" y2={shortsLen} stroke={shorts} strokeWidth="16.8" strokeLinecap="round" />
        <g transform={`translate(0, ${thighLen})`}>
          <g className={`af-joint ${shinClass}`} style={{ transform: `rotate(${shinAngle}deg)` }}>
            <line x1="0" y1="0" x2="0" y2={shinLen} stroke={skin} strokeWidth="11.2" strokeLinecap="round" />
            <g transform={`translate(0, ${shinLen})`}>
              <g className={`af-joint ${footClass}`} style={{ transform: `rotate(${footAngle}deg)` }}>
                {frontView ? <ShoeFront side={shoeSide} back={back} /> : <ShoeSide back={back} />}
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Complete 38 Flat-2D Vector Animations
// ---------------------------------------------------------------------------
const renderExerciseScene = (id: string, uid: string): React.ReactNode => {
  switch (id) {
    // 1. ARM CIRCLES (Front view)
    case 'arm-circles':
      return (
        <>
          <GroundShadow rx={36} />
          <LegChain x={109} y={122} frontView shoeSide="l" thighAngle={2} />
          <LegChain x={131} y={122} frontView shoeSide="r" thighAngle={-2} />
          <ArmChain x={99} y={76} upperAngle={90} foreLen={25} upperClass="af-arm-circle-l">
            <g transform="translate(0, 26)">
              <g className="af-spin-cw">
                <circle r="13" fill="none" stroke={C.arrow} strokeOpacity="0.72" strokeWidth="2.2" strokeDasharray="56 26" strokeLinecap="round" />
                <path d="M 10 -8 L 15 -4 L 9 -1 Z" fill={C.arrow} fillOpacity="0.85" />
              </g>
            </g>
          </ArmChain>
          <ArmChain x={141} y={76} upperAngle={-90} foreLen={25} upperClass="af-arm-circle-r">
            <g transform="translate(0, 26)">
              <g className="af-spin-ccw">
                <circle r="13" fill="none" stroke={C.arrow} strokeOpacity="0.72" strokeWidth="2.2" strokeDasharray="56 26" strokeLinecap="round" />
                <path d="M -10 -8 L -15 -4 L -9 -1 Z" fill={C.arrow} fillOpacity="0.85" />
              </g>
            </g>
          </ArmChain>
          <TorsoFront />
          <HeadFront />
        </>
      );

    // 2. JUMPING JACK (Front view)
    case 'jumping-jack':
      return (
        <>
          <GroundShadow rx={42} className="af-jj-shadow" />
          <ArrowPath uid={uid} d="M 52 120 Q 34 78 66 44" />
          <ArrowPath uid={uid} d="M 188 120 Q 206 78 174 44" />
          <g className="af-jj-body">
            <LegChain x={110} y={120} frontView shoeSide="l" thighClass="af-jj-leg-l" />
            <LegChain x={130} y={120} frontView shoeSide="r" thighClass="af-jj-leg-r" />
            <ArmChain x={99} y={76} upperClass="af-jj-arm-l" />
            <ArmChain x={141} y={76} upperClass="af-jj-arm-r" />
            <TorsoFront />
            <HeadFront />
          </g>
        </>
      );

    // 3. HIGH KNEES (Side view)
    case 'high-knees':
      return (
        <>
          <GroundShadow cx={120} rx={36} />
          <ArrowPath uid={uid} d="M 176 146 L 176 108" className="af-bob-up" />
          <g transform="translate(116, 120)" className="af-hk-bob">
            <LegChain x={0} y={0} back thighClass="af-hk-thigh-b" shinClass="af-hk-shin-b" />
            <ArmChain x={0} y={-42} back upperClass="af-hk-arm-b" forearmAngle={-82} />
            <TorsoSide />
            <HeadSide />
            <LegChain x={0} y={0} thighClass="af-hk-thigh-a" shinClass="af-hk-shin-a" />
            <ArmChain x={0} y={-42} upperClass="af-hk-arm-a" forearmAngle={-82} />
          </g>
        </>
      );

    // 4. BUTT KICKS (Side view)
    case 'butt-kicks':
      return (
        <>
          <GroundShadow cx={120} rx={36} />
          <ArrowPath uid={uid} d="M 78 182 Q 62 152 84 128" className="af-pulse" />
          <g transform="translate(120, 120)" className="af-hk-bob">
            <LegChain x={0} y={0} back thighClass="af-bk-thigh-b" shinClass="af-bk-shin-b" />
            <ArmChain x={0} y={-42} back upperClass="af-hk-arm-b" forearmAngle={-76} />
            <g transform="rotate(8)">
              <TorsoSide />
              <HeadSide />
            </g>
            <LegChain x={0} y={0} thighClass="af-bk-thigh-a" shinClass="af-bk-shin-a" />
            <ArmChain x={0} y={-42} upperClass="af-hk-arm-a" forearmAngle={-76} />
          </g>
        </>
      );

    // 5. SQUAT (Side view)
    case 'squat':
      return (
        <>
          <GroundShadow cx={116} rx={42} />
          <ArrowPath uid={uid} d="M 182 96 L 182 140" className="af-bob-down" />
          <g transform="translate(122, 122)">
            <g className="af-sq-hip-pos">
              <LegChain x={-2} y={0} back thighClass="af-sq-thigh" shinClass="af-sq-shin" />
              <ArmChain x={0} y={-42} back upperClass="af-sq-arm" />
              <g className="af-joint af-sq-torso">
                <TorsoSide />
                <HeadSide />
              </g>
              <LegChain x={0} y={0} thighClass="af-sq-thigh" shinClass="af-sq-shin" />
              <ArmChain x={0} y={-42} upperClass="af-sq-arm" />
            </g>
          </g>
        </>
      );

    // 6. SUMO SQUAT (Front view)
    case 'sumo-squat':
      return (
        <>
          <GroundShadow rx={54} />
          <ArrowPath uid={uid} d="M 192 94 L 192 138" className="af-bob-down" />
          <g className="af-sumo-body">
            <LegChain x={106} y={122} frontView shoeSide="l" thighClass="af-sumo-thigh-l" shinClass="af-sumo-shin-l" />
            <LegChain x={134} y={122} frontView shoeSide="r" thighClass="af-sumo-thigh-r" shinClass="af-sumo-shin-r" />
            <TorsoFront />
            <ArmChain x={101} y={76} upperAngle={-32} forearmAngle={-88} upperLen={24} foreLen={20} />
            <ArmChain x={139} y={76} upperAngle={32} forearmAngle={88} upperLen={24} foreLen={20} />
            <HeadFront />
          </g>
        </>
      );

    // 7. LUNGES (Side view)
    case 'lunges':
      return (
        <>
          <GroundShadow cx={120} rx={50} />
          <ArrowPath uid={uid} d="M 186 96 L 186 142" className="af-bob-down" />
          <g transform="translate(114, 122)" className="af-lunge-body">
            <LegChain x={0} y={0} back thighClass="af-lunge-bthigh" shinClass="af-lunge-bshin" />
            <ArmChain x={0} y={-42} back upperAngle={16} forearmAngle={-76} />
            <TorsoSide />
            <HeadSide />
            <LegChain x={0} y={0} thighClass="af-lunge-fthigh" shinClass="af-lunge-fshin" />
            <ArmChain x={0} y={-42} upperAngle={-12} forearmAngle={-72} />
          </g>
        </>
      );

    // 8. LATERAL LUNGE (Front view)
    case 'lateral-lunge':
      return (
        <>
          <GroundShadow rx={58} />
          <ArrowPath uid={uid} d="M 102 44 L 154 44" className="af-pulse" />
          <g className="af-lat-body">
            <LegChain x={108} y={120} frontView shoeSide="l" thighClass="af-lat-thigh-l" shinClass="af-lat-shin-l" />
            <LegChain x={132} y={120} frontView shoeSide="r" thighClass="af-lat-thigh-r" shinClass="af-lat-shin-r" />
            <TorsoFront />
            <ArmChain x={101} y={76} upperAngle={-24} forearmAngle={-82} upperLen={24} foreLen={20} />
            <ArmChain x={139} y={76} upperAngle={24} forearmAngle={82} upperLen={24} foreLen={20} />
            <HeadFront />
          </g>
        </>
      );

    // 9. STEP-UPS (Side view with minimal dark step box)
    case 'step-ups':
      return (
        <>
          <rect x="130" y="168" width="54" height="36" rx="6" fill={C.prop} stroke={C.propLine} strokeWidth="1.5" />
          <GroundShadow cx={112} rx={44} />
          <ArrowPath uid={uid} d="M 64 128 L 94 92" className="af-bob-up" />
          <g transform="translate(106, 122)" className="af-step-body">
            <LegChain x={0} y={0} back thighClass="af-step-bthigh" shinClass="af-step-bshin" />
            <ArmChain x={0} y={-42} back upperClass="af-hk-arm-b" forearmAngle={-78} />
            <TorsoSide />
            <HeadSide />
            <LegChain x={0} y={0} thighClass="af-step-fthigh" shinClass="af-step-fshin" />
            <ArmChain x={0} y={-42} upperClass="af-hk-arm-a" forearmAngle={-78} />
          </g>
        </>
      );

    // 10. SKATERS (Front view)
    case 'skaters':
      return (
        <>
          <GroundShadow rx={52} />
          <ArrowPath uid={uid} d="M 68 58 Q 120 34 172 58" both className="af-pulse" />
          <g className="af-skater-body">
            <LegChain x={110} y={120} frontView shoeSide="l" thighClass="af-skater-leg-l" shinAngle={-18} />
            <LegChain x={130} y={120} frontView shoeSide="r" back thighClass="af-skater-leg-r" shinAngle={28} />
            <TorsoFront />
            <ArmChain x={100} y={76} upperAngle={36} forearmAngle={-58} />
            <ArmChain x={140} y={76} upperAngle={-42} forearmAngle={62} />
            <HeadFront />
          </g>
        </>
      );

    // 11. CALF RAISES (Side view)
    case 'calf-raises':
      return (
        <>
          <GroundShadow cx={120} rx={30} />
          <ArrowPath uid={uid} d="M 78 194 L 78 164" className="af-bob-up" />
          <ArrowPath uid={uid} d="M 164 194 L 164 164" className="af-bob-up" />
          <g transform="translate(120, 122)" className="af-calf-body">
            <LegChain x={-2} y={0} back footClass="af-calf-foot" />
            <ArmChain x={0} y={-42} back upperAngle={10} />
            <TorsoSide />
            <HeadSide />
            <LegChain x={2} y={0} footClass="af-calf-foot" />
            <ArmChain x={0} y={-42} upperAngle={6} />
          </g>
        </>
      );

    // 12. WALL SIT (Side view with subtle vertical wall)
    case 'wall-sit':
      return (
        <>
          <rect x="64" y="42" width="12" height="162" rx="4" fill={C.prop} />
          <GroundShadow cx={136} rx={34} />
          <ArrowPath uid={uid} d="M 122 108 L 122 132" className="af-pulse" />
          <g transform="translate(92, 134)" className="af-breathe-subtle">
            <LegChain x={0} y={0} back thighAngle={-88} shinAngle={88} thighLen={42} shinLen={42} />
            <ArmChain x={0} y={-42} back upperAngle={-12} forearmAngle={-68} />
            <TorsoSide />
            <HeadSide />
            <LegChain x={0} y={0} thighAngle={-88} shinAngle={88} thighLen={42} shinLen={42} />
            <ArmChain x={0} y={-42} upperAngle={-6} forearmAngle={-76} />
          </g>
        </>
      );

    // 13. INCHWORM (Side view)
    case 'inchworm':
      return (
        <>
          <GroundShadow cx={120} cy={200} rx={68} />
          <ArrowPath uid={uid} d="M 150 182 L 194 182" className="af-pulse" />
          <g transform="translate(86, 124)" className="af-inch-hips">
            <LegChain x={0} y={0} back thighClass="af-inch-leg" thighLen={40} shinLen={36} />
            <g className="af-joint af-inch-torso">
              <TorsoSide />
              <HeadSide />
              <ArmChain x={0} y={-44} back upperClass="af-inch-arm" upperLen={28} foreLen={26} />
              <ArmChain x={0} y={-44} upperClass="af-inch-arm" upperLen={28} foreLen={26} />
            </g>
            <LegChain x={0} y={0} thighClass="af-inch-leg" thighLen={40} shinLen={36} />
          </g>
        </>
      );

    // 14. PUSH-UP (Side view)
    case 'push-up':
      return (
        <>
          <GroundShadow cx={122} cy={196} rx={72} />
          <ArrowPath uid={uid} d="M 176 96 L 176 138" both className="af-bob-down" />
          <g transform="translate(64, 184)">
            <g className="af-joint af-pu-body">
              <LegChain x={0} y={-10} back thighAngle={180} shinAngle={0} thighLen={38} shinLen={36} shortsLen={16} />
              <g transform="translate(0, -52)">
                <TorsoSide />
                <HeadSide />
                <ArmChain x={0} y={-42} back upperClass="af-pu-arm" foreClass="af-pu-forearm" upperLen={26} foreLen={24} />
                <ArmChain x={0} y={-42} upperClass="af-pu-arm" foreClass="af-pu-forearm" upperLen={26} foreLen={24} />
              </g>
            </g>
          </g>
        </>
      );

    // 15. DIAMOND PUSH-UP (Front-angled close-grip view)
    case 'diamond-push-up':
      return (
        <>
          <GroundShadow cx={120} cy={192} rx={62} />
          <ArrowPath uid={uid} d="M 186 92 L 186 136" both className="af-bob-down" />
          {/* Legs tapering behind in perspective */}
          <line x1="106" y1="150" x2="96" y2="188" stroke={C.skinBack} strokeWidth="10" strokeLinecap="round" />
          <line x1="134" y1="150" x2="144" y2="188" stroke={C.skinBack} strokeWidth="10" strokeLinecap="round" />
          <g className="af-dpu-body">
            {/* Close diamond hands anchored on floor */}
            <ArmChain x={92} y={108} upperAngle={-32} foreClass="af-dpu-elbow-l" upperLen={28} foreLen={30} />
            <ArmChain x={148} y={108} upperAngle={32} foreClass="af-dpu-elbow-r" upperLen={28} foreLen={30} />
            <ellipse cx="120" cy="118" rx="31" ry="18" fill={C.tank} />
            <path d="M 98 130 L 142 130 L 138 152 Q 120 156 102 152 Z" fill={C.shorts} />
            <HeadFront cx={120} cy={92} />
          </g>
          {/* Subtle emerald diamond cue on floor between hands */}
          <polygon points="120,164 128,172 120,180 112,172" fill="none" stroke={C.arrow} strokeOpacity="0.65" strokeWidth="2" />
        </>
      );

    // 16. PIKE PUSH-UP (Side inverted-V view)
    case 'pike-push-up':
      return (
        <>
          <GroundShadow cx={122} cy={196} rx={68} />
          <ArrowPath uid={uid} d="M 184 124 L 194 166" both className="af-bob-down" />
          <g transform="translate(116, 86)" className="af-pike-body">
            <LegChain x={0} y={0} back thighAngle={32} shinAngle={-4} thighLen={50} shinLen={50} />
            <LegChain x={0} y={0} thighAngle={32} shinAngle={-4} thighLen={50} shinLen={50} />
            <g className="af-joint af-pike-torso">
              <TorsoSide />
              <HeadSide />
              <ArmChain x={0} y={-42} upperClass="af-pike-arm" foreClass="af-pike-forearm" upperLen={26} foreLen={25} />
            </g>
          </g>
        </>
      );

    // 17. BENCH DIPS (Side view with minimal dark slate bench)
    case 'bench-dips':
      return (
        <>
          <rect x="44" y="138" width="46" height="64" rx="6" fill={C.prop} stroke={C.propLine} strokeWidth="1.5" />
          <GroundShadow cx={136} cy={202} rx={52} />
          <ArrowPath uid={uid} d="M 118 82 L 118 118" both className="af-bob-down" />
          <g transform="translate(106, 146)" className="af-dip-hips">
            <LegChain x={0} y={0} back thighAngle={-74} shinAngle={38} thighLen={44} shinLen={42} />
            <ArmChain x={0} y={-42} back upperClass="af-dip-arm" foreClass="af-dip-forearm" upperLen={26} foreLen={26} />
            <TorsoSide />
            <HeadSide />
            <LegChain x={0} y={0} thighAngle={-74} shinAngle={38} thighLen={44} shinLen={42} />
            <ArmChain x={0} y={-42} upperClass="af-dip-arm" foreClass="af-dip-forearm" upperLen={26} foreLen={26} />
          </g>
        </>
      );

    // 18. PLANK (Side forearm plank)
    case 'plank':
      return (
        <>
          <GroundShadow cx={120} cy={186} rx={78} />
          <ArrowPath uid={uid} d="M 102 126 L 138 126" both className="af-pulse" />
          <g transform="translate(64, 166)" className="af-breathe-subtle">
            <g transform="rotate(84)">
              <LegChain x={0} y={0} thighAngle={0} shinAngle={0} thighLen={38} shinLen={36} shortsLen={16} />
              <g transform="translate(0, -48)">
                <TorsoSide />
                <HeadSide />
                <ArmChain x={0} y={-40} upperAngle={-82} forearmAngle={88} upperLen={24} foreLen={24} />
              </g>
            </g>
          </g>
        </>
      );

    // 19. PLANK SHOULDER TAPS (Front/3/4 view)
    case 'plank-shoulder-taps':
      return (
        <>
          <GroundShadow cx={120} cy={190} rx={64} />
          <ArrowPath uid={uid} d="M 92 128 Q 120 100 148 128" both className="af-pulse" />
          <g className="af-pst-sway">
            <line x1="104" y1="150" x2="94" y2="184" stroke={C.skinBack} strokeWidth="9.5" strokeLinecap="round" />
            <line x1="136" y1="150" x2="146" y2="184" stroke={C.skinBack} strokeWidth="9.5" strokeLinecap="round" />
            <ArmChain x={92} y={114} upperAngle={4} foreLen={34} upperLen={30} upperClass="af-pst-arm-l" />
            <ArmChain x={148} y={114} upperAngle={-4} foreLen={34} upperLen={30} upperClass="af-pst-arm-r" />
            <ellipse cx="120" cy="116" rx="31" ry="18" fill={C.tank} />
            <path d="M 98 128 L 142 128 L 138 150 Q 120 154 102 150 Z" fill={C.shorts} />
            <HeadFront cx={120} cy={90} />
          </g>
        </>
      );

    // 20. SIDE PLANK (Front-angled view)
    case 'side-plank':
      return (
        <>
          <GroundShadow cx={120} cy={190} rx={78} />
          <ArrowPath uid={uid} d="M 118 168 L 118 138" className="af-bob-up" />
          <g transform="translate(120, 0)" className="af-breathe-subtle">
            {/* Supporting forearm */}
            <line x1="-58" y1="126" x2="-62" y2="176" stroke={C.skin} strokeWidth="10" strokeLinecap="round" />
            <line x1="-62" y1="176" x2="-40" y2="176" stroke={C.skin} strokeWidth="9" strokeLinecap="round" />
            {/* Straight elevated body line */}
            <g transform="translate(52, 174) rotate(-66)">
              <LegChain x={0} y={0} thighAngle={180} shinAngle={0} thighLen={42} shinLen={38} shortsLen={18} />
              <g transform="translate(0, -48)">
                <TorsoSide />
                <HeadSide />
              </g>
            </g>
            {/* Top arm pointing skyward */}
            <line x1="-42" y1="108" x2="-42" y2="54" stroke={C.skin} strokeWidth="9.2" strokeLinecap="round" />
            <circle cx="-42" cy="52" r="4.2" fill={C.skin} />
          </g>
        </>
      );

    // 21. BURPEES (Smooth stand-jump <-> plank cycle)
    case 'burpees':
      return (
        <>
          <GroundShadow cx={120} cy={202} rx={64} />
          <ArrowPath uid={uid} d="M 182 110 L 182 54" className="af-bob-up" />
          <g className="af-burpee-stand">
            <g transform="translate(120, 120)">
              <LegChain x={-2} y={0} back thighAngle={-6} shinAngle={8} />
              <ArmChain x={0} y={-42} back upperAngle={-158} />
              <TorsoSide />
              <HeadSide />
              <LegChain x={2} y={0} thighAngle={6} shinAngle={-4} />
              <ArmChain x={0} y={-42} upperAngle={-166} />
            </g>
          </g>
          <g className="af-burpee-plank">
            <g transform="translate(64, 184) rotate(78)">
              <LegChain x={0} y={-10} thighAngle={180} thighLen={38} shinLen={36} shortsLen={16} />
              <g transform="translate(0, -52)">
                <TorsoSide />
                <HeadSide />
                <ArmChain x={0} y={-42} upperAngle={-78} upperLen={26} foreLen={24} />
              </g>
            </g>
          </g>
        </>
      );

    // 22. MOUNTAIN CLIMBERS (Side high-plank view)
    case 'mountain-climbers':
      return (
        <>
          <GroundShadow cx={122} cy={194} rx={72} />
          <ArrowPath uid={uid} d="M 104 148 L 146 148" className="af-pulse" />
          <g transform="translate(116, 134)">
            <LegChain x={0} y={0} back thighClass="af-mc-thigh-b" shinClass="af-mc-shin-b" />
            <g transform="rotate(66)">
              <TorsoSide />
              <HeadSide />
              <ArmChain x={0} y={-42} back upperAngle={-66} upperLen={28} foreLen={28} />
              <ArmChain x={0} y={-42} upperAngle={-66} upperLen={28} foreLen={28} />
            </g>
            <LegChain x={0} y={0} thighClass="af-mc-thigh-a" shinClass="af-mc-shin-a" />
          </g>
        </>
      );

    // 23. BICYCLE CRUNCHES (Side supine view)
    case 'bicycle-crunches':
      return (
        <>
          <GroundShadow cx={120} cy={188} rx={74} />
          <ArrowPath uid={uid} d="M 102 104 Q 124 84 146 104" both className="af-pulse" />
          <g transform="translate(106, 174)">
            <LegChain x={0} y={0} back thighClass="af-bc-thigh-b" shinClass="af-bc-shin-b" thighLen={38} shinLen={36} />
            <g className="af-joint af-bc-torso">
              <TorsoSide />
              <HeadSide />
              <ArmChain x={0} y={-42} upperAngle={124} forearmAngle={116} upperLen={22} foreLen={18} />
            </g>
            <LegChain x={0} y={0} thighClass="af-bc-thigh-a" shinClass="af-bc-shin-a" thighLen={38} shinLen={36} />
          </g>
        </>
      );

    // 24. RUSSIAN TWIST (Front V-sit view)
    case 'russian-twist':
      return (
        <>
          <GroundShadow cx={120} cy={186} rx={54} />
          <ArrowPath uid={uid} d="M 74 114 Q 120 132 166 114" both className="af-pulse" />
          <g transform="translate(0, 12)">
            {/* Bent knees hovering slightly in V-sit */}
            <LegChain x={106} y={136} frontView shoeSide="l" thighAngle={26} shinAngle={-42} thighLen={32} shinLen={28} />
            <LegChain x={134} y={136} frontView shoeSide="r" thighAngle={-26} shinAngle={42} thighLen={32} shinLen={28} />
            <g transform="translate(120, 134)" className="af-joint af-rt-torso">
              <g transform="translate(-120, -118)">
                <TorsoFront />
                <HeadFront />
                <g className="af-rt-twist">
                  <ArmChain x={102} y={76} upperAngle={-38} forearmAngle={-78} upperLen={24} foreLen={20} />
                  <ArmChain x={138} y={76} upperAngle={38} forearmAngle={78} upperLen={24} foreLen={20} />
                </g>
              </g>
            </g>
          </g>
        </>
      );

    // 25. LEG RAISES (Side supine view)
    case 'leg-raises':
      return (
        <>
          <GroundShadow cx={120} cy={186} rx={78} />
          <ArrowPath uid={uid} d="M 184 156 Q 178 106 138 92" both className="af-pulse" />
          <g transform="translate(106, 174)">
            <g transform="rotate(-90)">
              <TorsoSide />
              <HeadSide />
              <ArmChain x={0} y={-24} upperAngle={86} upperLen={24} foreLen={22} />
            </g>
            <g className="af-joint af-lr-legs">
              <LegChain x={0} y={0} back thighAngle={-90} thighLen={40} shinLen={38} />
              <LegChain x={0} y={0} thighAngle={-90} thighLen={40} shinLen={38} />
            </g>
          </g>
        </>
      );

    // 26. FLUTTER KICKS (Side supine view)
    case 'flutter-kicks':
      return (
        <>
          <GroundShadow cx={120} cy={186} rx={78} />
          <ArrowPath uid={uid} d="M 184 166 L 184 132" both className="af-pulse" />
          <g transform="translate(104, 174)">
            <g transform="rotate(-84)">
              <TorsoSide />
              <HeadSide />
              <ArmChain x={0} y={-26} upperAngle={80} upperLen={24} foreLen={22} />
            </g>
            <LegChain x={0} y={0} back thighClass="af-fk-b" thighLen={40} shinLen={38} />
            <LegChain x={0} y={0} thighClass="af-fk-a" thighLen={40} shinLen={38} />
          </g>
        </>
      );

    // 27. REVERSE CRUNCH (Side supine view)
    case 'reverse-crunch':
      return (
        <>
          <GroundShadow cx={120} cy={186} rx={76} />
          <ArrowPath uid={uid} d="M 142 128 Q 112 104 94 128" className="af-pulse" />
          <g transform="translate(108, 174)">
            <g transform="rotate(-90)">
              <TorsoSide />
              <HeadSide />
              <ArmChain x={0} y={-22} upperAngle={88} upperLen={24} foreLen={22} />
            </g>
            <g className="af-joint af-rc-hips">
              <LegChain x={0} y={0} back thighAngle={-124} shinAngle={96} thighLen={36} shinLen={34} />
              <LegChain x={0} y={0} thighAngle={-124} shinAngle={96} thighLen={36} shinLen={34} />
            </g>
          </g>
        </>
      );

    // 28. GLUTE BRIDGE (Side supine view)
    case 'glute-bridge':
      return (
        <>
          <GroundShadow cx={120} cy={188} rx={74} />
          <ArrowPath uid={uid} d="M 114 148 L 114 112" className="af-bob-up" />
          <g transform="translate(114, 176)">
            <g className="af-joint af-gb-torso">
              <TorsoSide />
              <HeadSide />
              <ArmChain x={0} y={-24} upperAngle={78} upperLen={24} foreLen={22} />
            </g>
            <LegChain x={0} y={0} back thighClass="af-gb-thigh" shinClass="af-gb-shin" thighLen={38} shinLen={38} />
            <LegChain x={0} y={0} thighClass="af-gb-thigh" shinClass="af-gb-shin" thighLen={38} shinLen={38} />
          </g>
        </>
      );

    // 29. SUPERMAN (Side prone arch view)
    case 'superman':
      return (
        <>
          <GroundShadow cx={120} cy={176} rx={76} />
          <ArrowPath uid={uid} d="M 60 156 L 60 124" className="af-bob-up" />
          <ArrowPath uid={uid} d="M 184 156 L 184 124" className="af-bob-up" />
          <g transform="translate(118, 162)">
            <g className="af-joint af-sup-legs">
              <LegChain x={0} y={0} back thighAngle={-96} thighLen={38} shinLen={36} />
              <LegChain x={0} y={0} thighAngle={-96} thighLen={38} shinLen={36} />
            </g>
            <g className="af-joint af-sup-torso">
              <TorsoSide />
              <HeadSide />
              <ArmChain x={0} y={-44} back upperAngle={160} upperLen={26} foreLen={24} />
              <ArmChain x={0} y={-44} upperAngle={160} upperLen={26} foreLen={24} />
            </g>
          </g>
        </>
      );

    // 30. CHILD'S POSE (Side folded resting stretch)
    case 'childs-pose':
      return (
        <>
          <GroundShadow cx={120} cy={184} rx={74} />
          <ArrowPath uid={uid} d="M 96 116 L 96 142" className="af-pulse" />
          <g transform="translate(88, 166)" className="af-stretch-breathe">
            {/* Knees tucked under hips resting back on heels */}
            <LegChain x={0} y={0} thighAngle={18} shinAngle={-108} thighLen={30} shinLen={34} shortsLen={16} />
            <g transform="rotate(110)">
              <TorsoSide />
              <HeadSide />
              <ArmChain x={0} y={-44} back upperAngle={-30} upperLen={28} foreLen={28} />
              <ArmChain x={0} y={-44} upperAngle={-30} upperLen={28} foreLen={28} />
            </g>
          </g>
        </>
      );

    // 31. COBRA STRETCH (Side prone chest lift)
    case 'cobra-stretch':
      return (
        <>
          <GroundShadow cx={120} cy={184} rx={74} />
          <ArrowPath uid={uid} d="M 164 128 L 164 90" className="af-bob-up" />
          <g transform="translate(116, 174)">
            <LegChain x={0} y={0} thighAngle={90} thighLen={40} shinLen={36} shortsLen={18} />
            <g className="af-joint af-cobra-lift">
              <TorsoSide />
              <HeadSide />
              <ArmChain x={0} y={-38} upperAngle={-50} upperLen={24} foreLen={22} />
            </g>
          </g>
        </>
      );

    // 32. CHEST DOORWAY STRETCH (Front view with subtle doorway frame lines)
    case 'chest-doorway-stretch':
      return (
        <>
          {/* Clean minimal doorway vertical lines */}
          <line x1="66" y1="32" x2="66" y2="202" stroke={C.propLine} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="174" y1="32" x2="174" y2="202" stroke={C.propLine} strokeWidth="3.5" strokeLinecap="round" />
          <GroundShadow rx={36} />
          <ArrowPath uid={uid} d="M 88 100 L 110 100" className="af-pulse" />
          <ArrowPath uid={uid} d="M 152 100 L 130 100" className="af-pulse" />
          <g className="af-doorway-lean">
            <LegChain x={109} y={122} frontView shoeSide="l" thighAngle={2} />
            <LegChain x={131} y={122} frontView shoeSide="r" thighAngle={-2} />
            <ArmChain x={98} y={76} upperAngle={90} forearmAngle={-90} upperLen={26} foreLen={24} />
            <ArmChain x={142} y={76} upperAngle={-90} forearmAngle={90} upperLen={26} foreLen={24} />
            <TorsoFront />
            <HeadFront />
          </g>
        </>
      );

    // 33. OVERHEAD TRICEP STRETCH (Front view)
    case 'overhead-tricep-stretch':
      return (
        <>
          <GroundShadow rx={36} />
          <ArrowPath uid={uid} d="M 104 34 L 126 34" className="af-pulse" />
          <g>
            <LegChain x={109} y={122} frontView shoeSide="l" thighAngle={2} />
            <LegChain x={131} y={122} frontView shoeSide="r" thighAngle={-2} />
            {/* Bent arm overhead behind head */}
            <ArmChain x={140} y={76} upperAngle={-172} forearmAngle={142} upperLen={28} foreLen={24} />
            <TorsoFront />
            <HeadFront />
            {/* Opposite hand reaching overhead pulling elbow gently */}
            <g className="af-tricep-pull">
              <ArmChain x={99} y={76} upperAngle={162} forearmAngle={-76} upperLen={28} foreLen={28} />
            </g>
          </g>
        </>
      );

    // 34. HAMSTRING STRETCH (Side forward fold)
    case 'hamstring-stretch':
      return (
        <>
          <GroundShadow cx={120} cy={202} rx={38} />
          <ArrowPath uid={uid} d="M 164 134 L 164 178" className="af-bob-down" />
          <g transform="translate(106, 124)">
            <LegChain x={0} y={0} back thighAngle={-4} shinAngle={4} />
            <LegChain x={0} y={0} thighAngle={4} shinAngle={0} />
            <g className="af-joint af-ham-fold">
              <TorsoSide />
              <HeadSide />
              <ArmChain x={0} y={-44} upperAngle={-18} upperLen={28} foreLen={28} />
            </g>
          </g>
        </>
      );

    // 35. QUAD STRETCH (Side standing ankle pull)
    case 'quad-stretch':
      return (
        <>
          <GroundShadow cx={120} cy={202} rx={30} />
          <ArrowPath uid={uid} d="M 80 162 Q 66 138 86 116" className="af-pulse" />
          <g transform="translate(120, 122)">
            <LegChain x={0} y={0} />
            <g className="af-quad-pull" style={{ transformOrigin: '0px 0px' }}>
              <LegChain x={0} y={0} back thighAngle={10} shinAngle={122} />
            </g>
            <TorsoSide />
            <HeadSide />
            <ArmChain x={0} y={-42} upperAngle={24} forearmAngle={16} upperLen={28} foreLen={26} />
          </g>
        </>
      );

    // 36. CROSS-BODY SHOULDER STRETCH (Front view)
    case 'shoulder-stretch':
      return (
        <>
          <GroundShadow rx={36} />
          <ArrowPath uid={uid} d="M 134 62 L 96 62" className="af-pulse" />
          <g>
            <LegChain x={109} y={122} frontView shoeSide="l" thighAngle={2} />
            <LegChain x={131} y={122} frontView shoeSide="r" thighAngle={-2} />
            <TorsoFront />
            <HeadFront />
            {/* Straight arm pulled gently across chest */}
            <g className="af-shoulder-pull">
              <ArmChain x={140} y={76} upperAngle={86} forearmAngle={-4} upperLen={28} foreLen={26} />
            </g>
            {/* Opposite forearm hooking across gently */}
            <ArmChain x={99} y={76} upperAngle={10} forearmAngle={-122} upperLen={24} foreLen={24} />
          </g>
        </>
      );

    // 37. HIP FLEXOR STRETCH (Side half-kneeling lunge)
    case 'hip-flexor-stretch':
      return (
        <>
          <GroundShadow cx={120} cy={202} rx={52} />
          <ArrowPath uid={uid} d="M 88 122 L 122 122" className="af-pulse" />
          <g transform="translate(114, 138)" className="af-hip-shift">
            <LegChain x={0} y={0} back thighAngle={16} shinAngle={82} thighLen={40} shinLen={36} />
            <TorsoSide />
            <HeadSide />
            <ArmChain x={0} y={-42} upperAngle={-8} forearmAngle={-58} />
            <LegChain x={0} y={0} thighAngle={-86} shinAngle={86} thighLen={42} shinLen={40} />
          </g>
        </>
      );

    // 38. CAT-COW STRETCH (Side quadruped spine wave)
    case 'cat-cow':
    default:
      return (
        <>
          <GroundShadow cx={120} cy={186} rx={68} />
          <ArrowPath uid={uid} d="M 120 98 L 120 132" both className="af-pulse" />
          <g>
            {/* Thighs vertical down to knees */}
            <line x1="86" y1="132" x2="86" y2="176" stroke={C.shorts} strokeWidth="16" strokeLinecap="round" />
            <line x1="86" y1="176" x2="54" y2="178" stroke={C.skin} strokeWidth="11" strokeLinecap="round" />
            <g transform="translate(52, 178)">
              <ShoeSide flip />
            </g>
            {/* Arms vertical down to hands */}
            <line x1="154" y1="132" x2="154" y2="178" stroke={C.skin} strokeWidth="10" strokeLinecap="round" />
            <circle cx="156" cy="179" r="4.2" fill={C.skin} />
            {/* Animated curved emerald spine */}
            <path
              className="af-catcow-spine"
              d="M 86 132 Q 120 112 154 132"
              fill="none"
              stroke={C.tank}
              strokeWidth="22"
              strokeLinecap="round"
            />
            <g transform="translate(166, 126)" className="af-joint af-catcow-head">
              <HeadSide cx={6} cy={-2} />
            </g>
          </g>
        </>
      );
  }
};

export interface ExerciseFigureProps {
  id: string;
  className?: string;
}

export default function ExerciseFigure({ id, className }: ExerciseFigureProps) {
  const resolvedId = resolveVectorExerciseId(id);
  const uid = React.useId().replace(/[:]/g, '');

  return (
    <svg
      viewBox="0 0 240 240"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={EXERCISES.find((e) => e.id === resolvedId)?.name || resolvedId}
      className={`block w-full h-full select-none ${className || ''}`}
      style={{ backgroundColor: C.bg }}
      data-vector-id={resolvedId}
    >
      <ArrowDef uid={uid} />
      <rect width="240" height="240" fill={C.bg} />
      {renderExerciseScene(resolvedId, uid)}
    </svg>
  );
}
