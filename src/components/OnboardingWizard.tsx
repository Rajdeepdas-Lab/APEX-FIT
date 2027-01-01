import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Edit3,
  Loader2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import {
  AvatarStyle,
  EquipmentOption,
  UserProfileAnswers,
} from '../types';

interface OnboardingWizardProps {
  initialAnswers?: Partial<UserProfileAnswers>;
  initialAvatarStyle?: AvatarStyle;
  defaultName?: string;
  onSubmitPlan: (answers: UserProfileAnswers, avatarStyle: AvatarStyle) => Promise<void>;
  onCancelEdit?: () => void;
  isEditing?: boolean;
}

const DEFAULT_ANSWERS: UserProfileAnswers = {
  name: '',
  age: 26,
  gender: 'male',
  heightCm: 170,
  weightKg: 72,
  targetWeightKg: 66,
  goal: 'lose_weight',
  speed: 'moderate',
  activityLevel: 'lightly_active',
  workoutDaysPerWeek: 4,
  workoutPlace: 'home',
  equipment: ['dumbbells'],
  experience: 'beginner',
  dietType: 'non_vegetarian',
  allergies: '',
  injuries: '',
  sleepHours: 7,
  waterGlasses: 8,
  workoutDurationMinutes: 45,
  preferredWorkoutTime: 'morning',
};

const TOTAL_QUESTIONS = 20;

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  initialAnswers,
  initialAvatarStyle,
  defaultName = '',
  onSubmitPlan,
  onCancelEdit,
  isEditing = false,
}) => {
  const [answers, setAnswers] = useState<UserProfileAnswers>({
    ...DEFAULT_ANSWERS,
    name: defaultName,
    ...initialAnswers,
  });
  const [avatarStyle, setAvatarStyle] = useState<AvatarStyle>(
    initialAvatarStyle ?? (initialAnswers?.gender === 'female' ? 'female' : 'male')
  );
  const [step, setStep] = useState<number>(isEditing ? TOTAL_QUESTIONS + 1 : 1);
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>('cm');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = React.useRef<number | null>(null);

  const cancelHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
  };

  React.useEffect(() => () => cancelHold(), []);

  const startHoldToCommit = () => {
    if (submitting || isEditing) return;
    cancelHold();
    const startMs = Date.now();
    const durationMs = 1200;
    holdTimerRef.current = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((Date.now() - startMs) / durationMs) * 100));
      setHoldProgress(pct);
      if (pct >= 100) {
        cancelHold();
        handleGenerate();
      }
    }, 30);
  };

  const isSummary = step === TOTAL_QUESTIONS + 1;
  const progressPct = Math.min(100, Math.round((Math.min(step, TOTAL_QUESTIONS) / TOTAL_QUESTIONS) * 100));

  const validateCurrentStep = (): boolean => {
    setError(null);
    if (step === 1 && !answers.name.trim()) {
      setError('Please enter your name so we can personalize your plan.');
      return false;
    }
    if (step === 2 && (answers.age < 13 || answers.age > 95)) {
      setError('Please select an age between 13 and 95.');
      return false;
    }
    if (step === 4 && (answers.heightCm < 110 || answers.heightCm > 235)) {
      setError('Please select a valid height.');
      return false;
    }
    if (step === 5 && (answers.weightKg < 30 || answers.weightKg > 250)) {
      setError('Please select a valid current weight.');
      return false;
    }
    if (step === 6 && (answers.targetWeightKg < 30 || answers.targetWeightKg > 250)) {
      setError('Please select a valid target weight.');
      return false;
    }
    if (step === 12 && answers.equipment.length === 0) {
      setError('Please select at least one equipment option.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(TOTAL_QUESTIONS + 1, s + 1));
  };

  const handleBack = () => {
    setError(null);
    if (step === 1) {
      onCancelEdit?.();
      return;
    }
    setStep((s) => Math.max(1, s - 1));
  };

  const toggleEquipment = (option: EquipmentOption) => {
    setError(null);
    setAnswers((prev) => {
      if (option === 'none') {
        return { ...prev, equipment: ['none'] };
      }
      const withoutNone = prev.equipment.filter((e) => e !== 'none');
      const exists = withoutNone.includes(option);
      const next = exists
        ? withoutNone.filter((e) => e !== option)
        : [...withoutNone, option];
      return { ...prev, equipment: next.length > 0 ? next : ['none'] };
    });
  };

  const handleGenerate = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onSubmitPlan(
        {
          ...answers,
          name: answers.name.trim() || 'Athlete',
          allergies: answers.allergies.trim(),
          injuries: answers.injuries.trim(),
        },
        avatarStyle
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not generate your plan. Please check your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const cmToFeetInches = (cm: number) => {
    const totalIn = Math.round(cm / 2.54);
    return { feet: Math.floor(totalIn / 12), inches: totalIn % 12 };
  };

  const setFromFeetInches = (feet: number, inches: number) => {
    const cm = Math.round((feet * 12 + inches) * 2.54);
    setAnswers((p) => ({ ...p, heightCm: Math.min(230, Math.max(120, cm)) }));
  };

  const tapCardClass = (selected: boolean) =>
    `w-full min-h-[54px] px-4 py-3.5 rounded-2xl border text-left transition-all active:scale-[0.98] flex items-center justify-between gap-3 ${
      selected
        ? 'bg-[#22C55E]/12 border-[#22C55E] text-white'
        : 'bg-[#0D0D0D] border-[#222222] text-white'
    }`;

  const renderQuestion = () => {
    switch (step) {
      case 1:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">What is your name?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              We will use this to greet you and personalize your daily plan.
            </p>
            <input
              type="text"
              value={answers.name}
              onChange={(e) => setAnswers({ ...answers, name: e.target.value })}
              placeholder="Enter your name"
              maxLength={60}
              autoFocus
              className="mt-6 w-full min-h-[54px] rounded-2xl bg-[#121212] border border-[#222222] px-4 text-base text-white placeholder-[#A1A1AA]/60 focus:outline-none focus:border-[#22C55E]"
            />
          </div>
        );

      case 2:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">How old are you?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Age helps us calculate your daily calorie needs accurately.
            </p>
            <div className="mt-8 rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-6 text-center">
              <div className="text-5xl font-bold tabular-nums text-white">
                {answers.age}
                <span className="text-lg font-medium text-[#A1A1AA] ml-1.5">yrs</span>
              </div>
              <input
                type="range"
                min={14}
                max={85}
                value={answers.age}
                onChange={(e) => setAnswers({ ...answers, age: Number(e.target.value) })}
                className="mt-6 w-full accent-[#22C55E] h-2 cursor-pointer"
              />
              <div className="mt-4 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setAnswers((p) => ({ ...p, age: Math.max(14, p.age - 1) }))}
                  className="min-h-[44px] min-w-[64px] rounded-xl bg-[#161616] border border-[#222222] text-white font-semibold active:scale-95"
                >
                  -1
                </button>
                <button
                  type="button"
                  onClick={() => setAnswers((p) => ({ ...p, age: Math.min(85, p.age + 1) }))}
                  className="min-h-[44px] min-w-[64px] rounded-xl bg-[#161616] border border-[#222222] text-white font-semibold active:scale-95"
                >
                  +1
                </button>
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-bold text-white">Choose your profile</h2>
              <p className="mt-1.5 text-sm text-[#A1A1AA]">
                Select Male or Female for BMR math and your Home &amp; Profile portrait.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  {
                    id: 'male' as const,
                    label: 'Male',
                    img: '/assets/avatars/male-back.webp',
                  },
                  {
                    id: 'female' as const,
                    label: 'Female',
                    img: '/assets/avatars/female-back.webp',
                  },
                ]
              ).map((opt) => {
                const selected = answers.gender === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setAnswers({ ...answers, gender: opt.id });
                      setAvatarStyle(opt.id);
                    }}
                    className={`relative aspect-[9/16] rounded-[20px] overflow-hidden border-2 transition-all active:scale-[0.98] text-left ${
                      selected
                        ? 'border-[#22C55E] ring-2 ring-[#22C55E]/30'
                        : 'border-[#222222]'
                    }`}
                  >
                    <img
                      src={opt.img}
                      alt={`${opt.label} athlete portrait`}
                      className="w-full h-full object-cover object-top"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent" />
                    <div className="absolute top-3 right-3">
                      {selected && (
                        <div className="w-7 h-7 rounded-full bg-[#22C55E] text-black flex items-center justify-center">
                          <Check className="w-4 h-4" strokeWidth={3} />
                        </div>
                      )}
                    </div>
                    <div className="absolute bottom-3 left-3 right-3">
                      <div className="text-base font-bold text-white">{opt.label}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setAnswers({ ...answers, gender: 'other' })}
              className={tapCardClass(answers.gender === 'other')}
            >
              <span className="font-medium text-sm">Prefer not to say</span>
              {answers.gender === 'other' && <Check className="w-5 h-5 text-[#22C55E]" />}
            </button>

            {answers.gender === 'other' && (
              <div className="rounded-2xl bg-[#0D0D0D] border border-[#222222] p-4 space-y-2.5">
                <div className="text-xs font-semibold text-[#A1A1AA]">
                  Choose portrait style for your Home &amp; Profile screens
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['male', 'female'] as const).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setAvatarStyle(style)}
                      className={`min-h-[44px] rounded-xl border text-xs font-semibold capitalize flex items-center justify-center gap-1.5 ${
                        avatarStyle === style
                          ? 'bg-[#22C55E]/15 border-[#22C55E] text-[#22C55E]'
                          : 'bg-[#161616] border-[#222222] text-white'
                      }`}
                    >
                      {avatarStyle === style && <Check className="w-3.5 h-3.5" />}
                      <span>{style} style</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );

      case 4: {
        const { feet, inches } = cmToFeetInches(answers.heightCm);
        return (
          <div>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-2xl font-bold text-white">How tall are you?</h2>
              <div className="flex rounded-xl bg-[#121212] border border-[#222222] p-1">
                {(['cm', 'ft'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setHeightUnit(unit)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                      heightUnit === unit ? 'bg-[#22C55E] text-black' : 'text-[#A1A1AA]'
                    }`}
                  >
                    {unit === 'cm' ? 'cm' : 'ft/in'}
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Slide or adjust your height.
            </p>
            <div className="mt-6 rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-6 text-center">
              {heightUnit === 'cm' ? (
                <>
                  <div className="text-5xl font-bold tabular-nums text-white">
                    {answers.heightCm}
                    <span className="text-lg font-medium text-[#A1A1AA] ml-1.5">cm</span>
                  </div>
                  <input
                    type="range"
                    min={125}
                    max={220}
                    value={answers.heightCm}
                    onChange={(e) => setAnswers({ ...answers, heightCm: Number(e.target.value) })}
                    className="mt-6 w-full accent-[#22C55E] h-2 cursor-pointer"
                  />
                </>
              ) : (
                <>
                  <div className="text-5xl font-bold tabular-nums text-white">
                    {feet}′ {inches}″
                  </div>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
                      <div className="text-xs text-[#A1A1AA] mb-2">Feet</div>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setFromFeetInches(Math.max(4, feet - 1), inches)}
                          className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D0D0D] border border-[#222222] font-bold"
                        >
                          -
                        </button>
                        <span className="text-xl font-bold tabular-nums">{feet}</span>
                        <button
                          type="button"
                          onClick={() => setFromFeetInches(Math.min(7, feet + 1), inches)}
                          className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D0D0D] border border-[#222222] font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3">
                      <div className="text-xs text-[#A1A1AA] mb-2">Inches</div>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setFromFeetInches(feet, Math.max(0, inches - 1))}
                          className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D0D0D] border border-[#222222] font-bold"
                        >
                          -
                        </button>
                        <span className="text-xl font-bold tabular-nums">{inches}</span>
                        <button
                          type="button"
                          onClick={() => setFromFeetInches(feet, Math.min(11, inches + 1))}
                          className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D0D0D] border border-[#222222] font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      }

      case 5:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">What is your current weight?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">In kilograms (kg).</p>
            <div className="mt-8 rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-6 text-center">
              <div className="text-5xl font-bold tabular-nums text-white">
                {answers.weightKg.toFixed(1)}
                <span className="text-lg font-medium text-[#A1A1AA] ml-1.5">kg</span>
              </div>
              <input
                type="range"
                min={35}
                max={180}
                step={0.5}
                value={answers.weightKg}
                onChange={(e) => setAnswers({ ...answers, weightKg: Number(e.target.value) })}
                className="mt-6 w-full accent-[#22C55E] h-2 cursor-pointer"
              />
              <div className="mt-4 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setAnswers((p) => ({ ...p, weightKg: Math.max(35, Number((p.weightKg - 0.5).toFixed(1))) }))
                  }
                  className="min-h-[44px] min-w-[68px] rounded-xl bg-[#161616] border border-[#222222] text-white font-semibold active:scale-95"
                >
                  -0.5
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAnswers((p) => ({ ...p, weightKg: Math.min(180, Number((p.weightKg + 0.5).toFixed(1))) }))
                  }
                  className="min-h-[44px] min-w-[68px] rounded-xl bg-[#161616] border border-[#222222] text-white font-semibold active:scale-95"
                >
                  +0.5
                </button>
              </div>
            </div>
          </div>
        );

      case 6:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">What is your target weight?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              We will estimate a healthy timeline to reach this weight.
            </p>
            <div className="mt-8 rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-6 text-center">
              <div className="text-5xl font-bold tabular-nums text-[#A855F7]">
                {answers.targetWeightKg.toFixed(1)}
                <span className="text-lg font-medium text-[#A1A1AA] ml-1.5">kg</span>
              </div>
              <input
                type="range"
                min={35}
                max={180}
                step={0.5}
                value={answers.targetWeightKg}
                onChange={(e) => setAnswers({ ...answers, targetWeightKg: Number(e.target.value) })}
                className="mt-6 w-full accent-[#22C55E] h-2 cursor-pointer"
              />
              <div className="mt-4 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setAnswers((p) => ({
                      ...p,
                      targetWeightKg: Math.max(35, Number((p.targetWeightKg - 0.5).toFixed(1))),
                    }))
                  }
                  className="min-h-[44px] min-w-[68px] rounded-xl bg-[#161616] border border-[#222222] text-white font-semibold active:scale-95"
                >
                  -0.5
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAnswers((p) => ({
                      ...p,
                      targetWeightKg: Math.min(180, Number((p.targetWeightKg + 0.5).toFixed(1))),
                    }))
                  }
                  className="min-h-[44px] min-w-[68px] rounded-xl bg-[#161616] border border-[#222222] text-white font-semibold active:scale-95"
                >
                  +0.5
                </button>
              </div>
            </div>
          </div>
        );

      case 7:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">What is your main goal?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Sets your calorie target and training emphasis.
            </p>
            <div className="mt-6 space-y-3">
              {[
                { id: 'lose_weight', label: 'Lose weight', sub: 'Sustainable fat loss while preserving muscle' },
                { id: 'gain_weight', label: 'Gain weight', sub: 'Healthy calorie surplus for weight gain' },
                { id: 'build_muscle', label: 'Build muscle', sub: 'Higher protein and hypertrophy focus' },
                { id: 'stay_fit', label: 'Stay fit and healthy', sub: 'Maintenance calories, stamina and mobility' },
              ].map((opt) => {
                const selected = answers.goal === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setAnswers({ ...answers, goal: opt.id as UserProfileAnswers['goal'] })
                    }
                    className={tapCardClass(selected)}
                  >
                    <div>
                      <div className="font-semibold text-base">{opt.label}</div>
                      <div className="text-xs text-[#A1A1AA] mt-0.5">{opt.sub}</div>
                    </div>
                    {selected && <Check className="w-5 h-5 text-[#22C55E] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 8:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">How fast do you want to reach it?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Slower paces are easier to sustain long term.
            </p>
            <div className="mt-6 space-y-3">
              {[
                { id: 'slow', label: 'Slow and steady', sub: 'Gentle calorie adjustment, high sustainability' },
                { id: 'moderate', label: 'Moderate', sub: 'Balanced weekly progress' },
                { id: 'fast', label: 'Fast', sub: 'Focused calorie target within safe daily floors' },
              ].map((opt) => {
                const selected = answers.speed === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setAnswers({ ...answers, speed: opt.id as UserProfileAnswers['speed'] })
                    }
                    className={tapCardClass(selected)}
                  >
                    <div>
                      <div className="font-semibold text-base">{opt.label}</div>
                      <div className="text-xs text-[#A1A1AA] mt-0.5">{opt.sub}</div>
                    </div>
                    {selected && <Check className="w-5 h-5 text-[#22C55E] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 9:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">Current activity level?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Outside of planned workouts, how active is your daily routine?
            </p>
            <div className="mt-6 space-y-3">
              {[
                { id: 'sedentary', label: 'Sedentary', sub: 'Desk job, minimal walking' },
                { id: 'lightly_active', label: 'Lightly active', sub: 'Light daily movement or short walks' },
                { id: 'moderately_active', label: 'Moderately active', sub: 'On your feet regularly or active commute' },
                { id: 'very_active', label: 'Very active', sub: 'Physical work or frequent daily activity' },
              ].map((opt) => {
                const selected = answers.activityLevel === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setAnswers({
                        ...answers,
                        activityLevel: opt.id as UserProfileAnswers['activityLevel'],
                      })
                    }
                    className={tapCardClass(selected)}
                  >
                    <div>
                      <div className="font-semibold text-base">{opt.label}</div>
                      <div className="text-xs text-[#A1A1AA] mt-0.5">{opt.sub}</div>
                    </div>
                    {selected && <Check className="w-5 h-5 text-[#22C55E] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 10:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">How many days per week can you work out?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Pick a realistic weekly commitment (1 to 7 days).
            </p>
            <div className="mt-6 grid grid-cols-4 gap-3">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                const selected = answers.workoutDaysPerWeek === day;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setAnswers({ ...answers, workoutDaysPerWeek: day })}
                    className={`min-h-[64px] rounded-2xl border font-bold text-xl tabular-nums transition-all active:scale-95 ${
                      selected
                        ? 'bg-[#22C55E] border-[#22C55E] text-black'
                        : 'bg-[#0D0D0D] border-[#222222] text-white'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-sm text-[#A1A1AA]">
              {answers.workoutDaysPerWeek} {answers.workoutDaysPerWeek === 1 ? 'day' : 'days'} per week selected.
            </p>
          </div>
        );

      case 11:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">Where do you work out?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              We tailor exercises to your environment.
            </p>
            <div className="mt-6 space-y-3">
              {[
                { id: 'home', label: 'Home', sub: 'Bodyweight or compact home gear' },
                { id: 'gym', label: 'Gym', sub: 'Machines, barbells, cables, and free weights' },
                { id: 'both', label: 'Both', sub: 'Flexible home and gym sessions' },
              ].map((opt) => {
                const selected = answers.workoutPlace === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setAnswers({
                        ...answers,
                        workoutPlace: opt.id as UserProfileAnswers['workoutPlace'],
                      })
                    }
                    className={tapCardClass(selected)}
                  >
                    <div>
                      <div className="font-semibold text-base">{opt.label}</div>
                      <div className="text-xs text-[#A1A1AA] mt-0.5">{opt.sub}</div>
                    </div>
                    {selected && <Check className="w-5 h-5 text-[#22C55E] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 12:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">Equipment available?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Select everything you have access to.
            </p>
            <div className="mt-6 space-y-3">
              {[
                { id: 'none', label: 'None (bodyweight only)' },
                { id: 'dumbbells', label: 'Dumbbells' },
                { id: 'resistance_bands', label: 'Resistance bands' },
                { id: 'pull_up_bar', label: 'Pull-up bar' },
                { id: 'full_gym', label: 'Full gym' },
              ].map((opt) => {
                const selected = answers.equipment.includes(opt.id as EquipmentOption);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleEquipment(opt.id as EquipmentOption)}
                    className={tapCardClass(selected)}
                  >
                    <span className="font-medium text-base">{opt.label}</span>
                    {selected && <Check className="w-5 h-5 text-[#22C55E]" />}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 13:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">Fitness experience?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Helps match exercise complexity and volume.
            </p>
            <div className="mt-6 space-y-3">
              {[
                { id: 'beginner', label: 'Beginner', sub: 'New to structured training or returning after a break' },
                { id: 'intermediate', label: 'Intermediate', sub: '6+ months of consistent workouts' },
                { id: 'advanced', label: 'Advanced', sub: '2+ years of regular strength or conditioning' },
              ].map((opt) => {
                const selected = answers.experience === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setAnswers({
                        ...answers,
                        experience: opt.id as UserProfileAnswers['experience'],
                      })
                    }
                    className={tapCardClass(selected)}
                  >
                    <div>
                      <div className="font-semibold text-base">{opt.label}</div>
                      <div className="text-xs text-[#A1A1AA] mt-0.5">{opt.sub}</div>
                    </div>
                    {selected && <Check className="w-5 h-5 text-[#22C55E] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 14:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">What is your diet type?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              We build your Bengali-friendly meal guide around this.
            </p>
            <div className="mt-6 space-y-3">
              {[
                { id: 'vegetarian', label: 'Vegetarian', sub: 'Dal, paneer/chhana, vegetables, dairy' },
                { id: 'non_vegetarian', label: 'Non-vegetarian', sub: 'Fish, chicken, eggs, dal, vegetables' },
                { id: 'eggetarian', label: 'Eggetarian', sub: 'Vegetarian meals plus eggs' },
              ].map((opt) => {
                const selected = answers.dietType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setAnswers({
                        ...answers,
                        dietType: opt.id as UserProfileAnswers['dietType'],
                      })
                    }
                    className={tapCardClass(selected)}
                  >
                    <div>
                      <div className="font-semibold text-base">{opt.label}</div>
                      <div className="text-xs text-[#A1A1AA] mt-0.5">{opt.sub}</div>
                    </div>
                    {selected && <Check className="w-5 h-5 text-[#22C55E] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 15:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">Any food allergies or foods you avoid?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">Optional — leave blank if none.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {['Dairy', 'Peanuts', 'Shellfish', 'Gluten', 'Soy'].map((item) => {
                const active = answers.allergies.toLowerCase().includes(item.toLowerCase());
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      if (active) {
                        const updated = answers.allergies
                          .split(',')
                          .map((s) => s.trim())
                          .filter((s) => s && s.toLowerCase() !== item.toLowerCase())
                          .join(', ');
                        setAnswers({ ...answers, allergies: updated });
                      } else {
                        setAnswers({
                          ...answers,
                          allergies: answers.allergies.trim()
                            ? `${answers.allergies.trim()}, ${item}`
                            : item,
                        });
                      }
                    }}
                    className={`min-h-[44px] px-4 rounded-xl border text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#22C55E]/15 border-[#22C55E] text-[#22C55E]'
                        : 'bg-[#0D0D0D] border-[#222222] text-white'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
            <textarea
              rows={3}
              value={answers.allergies}
              onChange={(e) => setAnswers({ ...answers, allergies: e.target.value })}
              placeholder="e.g., prawns, lactose, brinjal (optional)"
              maxLength={200}
              className="mt-4 w-full rounded-2xl bg-[#121212] border border-[#222222] p-4 text-sm text-white placeholder-[#A1A1AA]/60 focus:outline-none focus:border-[#22C55E]"
            />
          </div>
        );

      case 16:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">Any injuries or health conditions?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Optional — we will avoid exercises that strain these areas.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {['Knee pain', 'Lower back', 'Shoulder', 'Wrist'].map((item) => {
                const active = answers.injuries.toLowerCase().includes(item.toLowerCase());
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      if (active) {
                        const updated = answers.injuries
                          .split(',')
                          .map((s) => s.trim())
                          .filter((s) => s && s.toLowerCase() !== item.toLowerCase())
                          .join(', ');
                        setAnswers({ ...answers, injuries: updated });
                      } else {
                        setAnswers({
                          ...answers,
                          injuries: answers.injuries.trim()
                            ? `${answers.injuries.trim()}, ${item}`
                            : item,
                        });
                      }
                    }}
                    className={`min-h-[44px] px-4 rounded-xl border text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#22C55E]/15 border-[#22C55E] text-[#22C55E]'
                        : 'bg-[#0D0D0D] border-[#222222] text-white'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
            <textarea
              rows={3}
              value={answers.injuries}
              onChange={(e) => setAnswers({ ...answers, injuries: e.target.value })}
              placeholder="e.g., mild knee discomfort, high blood pressure (optional)"
              maxLength={250}
              className="mt-4 w-full rounded-2xl bg-[#121212] border border-[#222222] p-4 text-sm text-white placeholder-[#A1A1AA]/60 focus:outline-none focus:border-[#22C55E]"
            />
            <p className="mt-3 text-xs text-[#F97316] leading-relaxed">
              Consult a doctor before starting if you have a medical condition.
            </p>
          </div>
        );

      case 17:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">Average sleep per night?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Recovery and muscle growth depend heavily on sleep.
            </p>
            <div className="mt-8 rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-6 text-center">
              <div className="text-5xl font-bold tabular-nums text-[#A855F7]">
                {answers.sleepHours}
                <span className="text-lg font-medium text-[#A1A1AA] ml-1.5">hrs</span>
              </div>
              <input
                type="range"
                min={4}
                max={11}
                step={0.5}
                value={answers.sleepHours}
                onChange={(e) => setAnswers({ ...answers, sleepHours: Number(e.target.value) })}
                className="mt-6 w-full accent-[#22C55E] h-2 cursor-pointer"
              />
            </div>
          </div>
        );

      case 18:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">Daily water intake?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Average glasses of water you drink right now (1 glass ≈ 250 ml).
            </p>
            <div className="mt-8 rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-6 text-center">
              <div className="text-5xl font-bold tabular-nums text-[#38BDF8]">
                {answers.waterGlasses}
                <span className="text-lg font-medium text-[#A1A1AA] ml-1.5">glasses</span>
              </div>
              <input
                type="range"
                min={1}
                max={16}
                value={answers.waterGlasses}
                onChange={(e) => setAnswers({ ...answers, waterGlasses: Number(e.target.value) })}
                className="mt-6 w-full accent-[#22C55E] h-2 cursor-pointer"
              />
            </div>
          </div>
        );

      case 19:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">Time available per workout?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              We will size sets and exercises to fit comfortably.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              {[
                { val: 15, label: '15 min' },
                { val: 30, label: '30 min' },
                { val: 45, label: '45 min' },
                { val: 60, label: '60+ min' },
              ].map((opt) => {
                const selected = answers.workoutDurationMinutes === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() =>
                      setAnswers({
                        ...answers,
                        workoutDurationMinutes: opt.val as UserProfileAnswers['workoutDurationMinutes'],
                      })
                    }
                    className={`min-h-[68px] rounded-2xl border font-semibold text-base tabular-nums transition-all active:scale-95 ${
                      selected
                        ? 'bg-[#22C55E]/15 border-[#22C55E] text-[#22C55E]'
                        : 'bg-[#0D0D0D] border-[#222222] text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 20:
        return (
          <div>
            <h2 className="text-2xl font-bold text-white">Preferred workout time?</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Helps align meal timing and energy recommendations.
            </p>
            <div className="mt-6 space-y-3">
              {[
                { id: 'morning', label: 'Morning', sub: 'Early start before work or study' },
                { id: 'afternoon', label: 'Afternoon', sub: 'Midday or lunch-break training' },
                { id: 'evening', label: 'Evening', sub: 'After-work or evening session' },
              ].map((opt) => {
                const selected = answers.preferredWorkoutTime === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setAnswers({
                        ...answers,
                        preferredWorkoutTime: opt.id as UserProfileAnswers['preferredWorkoutTime'],
                      })
                    }
                    className={tapCardClass(selected)}
                  >
                    <div>
                      <div className="font-semibold text-base">{opt.label}</div>
                      <div className="text-xs text-[#A1A1AA] mt-0.5">{opt.sub}</div>
                    </div>
                    {selected && <Check className="w-5 h-5 text-[#22C55E] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const summaryItems: Array<{ label: string; value: string; qStep: number }> = [
    { label: 'Name', value: answers.name || 'Athlete', qStep: 1 },
    { label: 'Age', value: `${answers.age} years`, qStep: 2 },
    { label: 'Gender', value: answers.gender, qStep: 3 },
    { label: 'Height', value: `${answers.heightCm} cm`, qStep: 4 },
    { label: 'Current weight', value: `${answers.weightKg} kg`, qStep: 5 },
    { label: 'Target weight', value: `${answers.targetWeightKg} kg`, qStep: 6 },
    { label: 'Main goal', value: answers.goal.replace('_', ' '), qStep: 7 },
    { label: 'Pace', value: answers.speed, qStep: 8 },
    { label: 'Activity level', value: answers.activityLevel.replace('_', ' '), qStep: 9 },
    { label: 'Workout days/week', value: `${answers.workoutDaysPerWeek} days`, qStep: 10 },
    { label: 'Workout place', value: answers.workoutPlace, qStep: 11 },
    { label: 'Equipment', value: answers.equipment.join(', ').replace(/_/g, ' '), qStep: 12 },
    { label: 'Experience', value: answers.experience, qStep: 13 },
    { label: 'Diet type', value: answers.dietType.replace('_', ' '), qStep: 14 },
    { label: 'Avoid / allergies', value: answers.allergies || 'None', qStep: 15 },
    { label: 'Injuries / conditions', value: answers.injuries || 'None', qStep: 16 },
    { label: 'Sleep / night', value: `${answers.sleepHours} hrs`, qStep: 17 },
    { label: 'Daily water', value: `${answers.waterGlasses} glasses`, qStep: 18 },
    { label: 'Session length', value: `${answers.workoutDurationMinutes}${answers.workoutDurationMinutes === 60 ? '+' : ''} min`, qStep: 19 },
    { label: 'Preferred time', value: answers.preferredWorkoutTime, qStep: 20 },
  ];

  return (
    <div className="min-h-screen bg-black text-white flex flex-col max-w-lg mx-auto px-5 py-6">
      {/* Top Progress Header */}
      <div className="pt-safe">
        <div className="flex items-center justify-between gap-3 mb-3">
          <button
            type="button"
            onClick={handleBack}
            disabled={submitting || (step === 1 && !onCancelEdit)}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D0D0D] border border-[#222222] flex items-center justify-center text-white disabled:opacity-30 active:scale-95 transition-transform"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <span className="text-xs font-medium text-[#A1A1AA] tabular-nums">
            {isSummary ? 'Review answers' : `Question ${step} of ${TOTAL_QUESTIONS}`}
          </span>

          {onCancelEdit ? (
            <button
              type="button"
              onClick={onCancelEdit}
              className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-[#A1A1AA] hover:text-white"
            >
              Cancel
            </button>
          ) : (
            <div className="w-[44px]" />
          )}
        </div>

        <div className="h-1.5 w-full rounded-full bg-[#161616] overflow-hidden">
          <div
            className="h-full bg-[#22C55E] rounded-full transition-all duration-300"
            style={{ width: `${isSummary ? 100 : progressPct}%` }}
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 py-6">
        {error && (
          <div className="mb-4 rounded-2xl bg-red-500/10 border border-red-500/30 p-3.5 flex items-start gap-2.5 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.18 }}
          >
            {isSummary ? (
              <div>
                <h2 className="text-2xl font-bold text-white">Review your profile</h2>
                <p className="mt-1.5 text-sm text-[#A1A1AA]">
                  Tap any item to adjust before generating your custom plan.
                </p>

                <div className="mt-5 rounded-[20px] bg-[#0D0D0D] border border-[#222222] divide-y divide-[#222222]">
                  {summaryItems.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setStep(item.qStep)}
                      className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-[#161616] transition-colors"
                    >
                      <div>
                        <div className="text-xs text-[#A1A1AA]">{item.label}</div>
                        <div className="text-sm font-medium text-white capitalize mt-0.5">
                          {item.value}
                        </div>
                      </div>
                      <Edit3 className="w-4 h-4 text-[#22C55E] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              renderQuestion()
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Sticky Bottom Action */}
      <div className="sticky bottom-0 pt-3 pb-safe bg-gradient-to-t from-black via-black to-transparent">
        {isSummary ? (
          <div className="space-y-2">
            {!isEditing && !submitting && (
              <button
                type="button"
                onPointerDown={startHoldToCommit}
                onPointerUp={cancelHold}
                onPointerLeave={cancelHold}
                onPointerCancel={cancelHold}
                className="relative w-full min-h-[54px] rounded-2xl bg-[#0F1114] border border-[#22C55E] text-white font-bold text-sm overflow-hidden flex items-center justify-center select-none touch-none"
              >
                <div
                  className="absolute inset-y-0 left-0 bg-[#22C55E]/35 transition-[width] duration-75"
                  style={{ width: `${holdProgress}%` }}
                />
                <span className="relative z-10 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#22C55E]" />
                  <span>
                    {holdProgress > 0
                      ? `Hold to commit... ${holdProgress}%`
                      : 'Tap & Hold to Commit (1.2s)'}
                  </span>
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={submitting}
              className="w-full min-h-[50px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Calculating targets &amp; building plan...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{isEditing ? 'Save & regenerate plan' : 'Generate my plan now'}</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            className="w-full min-h-[54px] rounded-2xl bg-[#22C55E] text-black font-bold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <span>{step === TOTAL_QUESTIONS ? 'Review answers' : 'Next'}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
};
