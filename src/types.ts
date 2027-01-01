export type Gender = 'male' | 'female' | 'other';
export type AvatarStyle = 'male' | 'female';
export type FoodNameDisplayMode = 'both' | 'en' | 'bn';
export type GoalType = 'lose_weight' | 'gain_weight' | 'build_muscle' | 'stay_fit';
export type PaceType = 'slow' | 'moderate' | 'fast';
export type ActivityLevel = 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
export type WorkoutPlace = 'home' | 'gym' | 'both';
export type EquipmentOption = 'none' | 'dumbbells' | 'resistance_bands' | 'pull_up_bar' | 'full_gym';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type DietType = 'vegetarian' | 'non_vegetarian' | 'eggetarian';
export type WorkoutTimePref = 'morning' | 'afternoon' | 'evening';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export interface UserProfileAnswers {
  name: string;
  age: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  goal: GoalType;
  speed: PaceType;
  activityLevel: ActivityLevel;
  workoutDaysPerWeek: number;
  workoutPlace: WorkoutPlace;
  equipment: EquipmentOption[];
  experience: ExperienceLevel;
  dietType: DietType;
  allergies: string;
  injuries: string;
  sleepHours: number;
  waterGlasses: number;
  workoutDurationMinutes: 15 | 30 | 45 | 60;
  preferredWorkoutTime: WorkoutTimePref;
}

export type WorkoutVoiceSpeed = 'slow' | 'normal' | 'fast';
export type WorkoutVoiceLanguage = 'en-IN' | 'bn-IN';
export type WorkoutVoiceStyle = 'motivational' | 'gentle' | 'normal' | 'energetic';
export type WorkoutVoiceGender = 'male' | 'female' | 'auto';
export type WorkoutCueAmount = 'full' | 'fewer' | 'off';

export interface WorkoutSettings {
  defaultRestSeconds: number;
  autoEndSet: boolean;
  autoStartNextSet: boolean;
  voiceEnabled: boolean;
  voiceCueAmount: WorkoutCueAmount;
  voiceStyle: WorkoutVoiceStyle;
  voiceSpeed: WorkoutVoiceSpeed;
  voiceGender?: WorkoutVoiceGender;
  voiceLanguage: WorkoutVoiceLanguage;
  preferredVoiceURI?: string;
}

export interface UserPreferences {
  weightUnit: 'kg' | 'lb';
  heightUnit: 'cm' | 'ft';
  workoutReminders: boolean;
  waterReminders: boolean;
  foodNameDisplay?: FoodNameDisplayMode;
  workoutSettings?: WorkoutSettings;
}

export interface CalculatedTargets {
  bmi: number;
  bmiCategory: string;
  bmr: number;
  tdee: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterLitres: number;
  estimatedWeeks: number;
}

export type PermissionKey =
  | 'camera'
  | 'photos'
  | 'notifications'
  | 'exact_alarms'
  | 'activity'
  | 'health_connect';

export type PermissionStatusState =
  | 'granted'
  | 'denied'
  | 'permanently_denied'
  | 'prompt'
  | 'unavailable';

export interface ReminderSettings {
  workout: {
    enabled: boolean;
    days: number[]; // 0 = Sun .. 6 = Sat
    time: string; // HH:mm
  };
  water: {
    enabled: boolean;
    intervalHours: 1 | 2 | 3;
    startTime: string; // HH:mm
    endTime: string; // HH:mm
  };
  meals: {
    enabled: boolean;
    breakfastTime: string; // HH:mm
    lunchTime: string; // HH:mm
    dinnerTime: string; // HH:mm
  };
  weight: {
    enabled: boolean;
    weekday: number; // 0 = Sun .. 6 = Sat
    time: string; // HH:mm
  };
  smsEnabled: boolean;
}

export interface UserDocument {
  uid: string;
  email: string;
  displayName: string;
  onboardingCompleted: boolean;
  profile: UserProfileAnswers;
  avatarStyle?: AvatarStyle;
  preferences: UserPreferences;
  targets: CalculatedTargets;
  phoneNumber?: string;
  phoneVerified?: boolean;
  reminders?: ReminderSettings;
  permissionsPrompted?: boolean;
  day7CheckInCompletedAt?: string;
  day7CheckInDismissedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PlanExerciseSection = 'warmup' | 'training' | 'cooldown';

export interface PlanExercise {
  id?: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  formTip: string;
  section?: PlanExerciseSection;
}

export interface WorkoutDayPlan {
  dayNumber: number;
  title: string;
  focus: string;
  warmup: string[];
  exercises: PlanExercise[];
  cooldown: string[];
}

export interface MealPlanSection {
  title: string;
  nameBn?: string;
  suggestion: string;
  approxCalories: number;
  approxProteinG: number;
}

export interface FitnessPlan {
  ownerId: string;
  targets: CalculatedTargets;
  weeklyWorkouts: WorkoutDayPlan[];
  dailyMeals: {
    breakfast: MealPlanSection;
    lunch: MealPlanSection;
    dinner: MealPlanSection;
    snacks: MealPlanSection;
  };
  tips: string[];
  generatedAt?: unknown;
  updatedAt?: unknown;
}

export interface FoodItem {
  id: string;
  bengaliName: string;
  englishName: string;
  category: string;
  servingSize: number;
  servingUnit: 'g' | 'ml';
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  servingNote: string;
  isCustom?: boolean;
}

export interface LoggedFoodEntry {
  id: string;
  mealType: MealType;
  foodId: string;
  name: string;
  bengaliName: string;
  servings: number;
  servingSize: number;
  servingUnit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  source: 'database' | 'ai_estimate' | 'custom';
}

export interface DailyLog {
  ownerId: string;
  date: string;
  waterGlasses: number;
  steps: number;
  sleepHours: number;
  weightKg: number | null;
  meals: LoggedFoodEntry[];
  updatedAt?: unknown;
}

export interface WorkoutSessionRecord {
  id: string;
  ownerId: string;
  dayTitle: string;
  date: string;
  durationMinutes: number;
  exercisesCompleted: number;
  totalSetsCompleted: number;
  notes: string;
  completedAt?: unknown;
}

export interface CoachMessageRecord {
  id: string;
  ownerId: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt?: unknown;
}

export interface ScannedFoodItem {
  detectedName: string;
  portionMultiplier: number;
  portionLabel: string;
  matchedDatabaseId?: string;
  source: 'database' | 'ai_estimate';
  bengaliName: string;
  englishName: string;
  servingSize: number;
  servingUnit: string;
  caloriesPerServing: number;
  proteinPerServing: number;
  carbsPerServing: number;
  fatPerServing: number;
  fibrePerServing: number;
}

export type SleepStageKey = 'deep' | 'light' | 'rem' | 'awake';

export interface SleepStageSegment {
  stage: SleepStageKey;
  startMinute: number; // offset from bedtime in minutes
  durationMinutes: number;
}

export interface SleepStagesBreakdown {
  deep: number; // minutes
  light: number; // minutes
  rem: number; // minutes
  awake: number; // minutes
  segments?: SleepStageSegment[];
}

export type ActivityDataSource = 'health_connect' | 'sample' | 'manual';

export interface ActivityDayRecord {
  ownerId: string;
  date: string; // YYYY-MM-DD
  steps: number;
  distanceKm: number;
  caloriesBurned: number;
  stepGoal: number;
  fatBurnTargetKcal: number;
  sleepHours: number;
  sleepQuality?: string;
  bedtime?: string; // HH:mm
  wakeTime?: string; // HH:mm
  sleepStages?: SleepStagesBreakdown;
  source: ActivityDataSource;
  syncedAt?: string;
  updatedAt?: unknown;
}

export interface CustomWorkoutItem {
  id: string;
  ownerId: string;
  exerciseId: string;
  name: string;
  days: number[]; // 0 = Sun .. 6 = Sat
  sets: number;
  reps: string;
  restSeconds: number;
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type FeedbackType = 'bug' | 'confusing' | 'idea' | 'love_it';

export interface BetaFeedbackRecord {
  id?: string;
  userId: string;
  screen: string;
  type: FeedbackType;
  rating: number;
  text: string;
  appVersion: string;
  deviceModel: string;
  androidVersion: string;
  screenshotDataUrl?: string;
  timestamp?: unknown;
}

export interface ActivityCoachAdvice {
  stepExplanation: string;
  sleepGoalHours: number;
  sleepTip: string;
}

export type AppTab = 'home' | 'workout' | 'food' | 'coach' | 'profile';
