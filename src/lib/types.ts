export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: Equipment;
  type: ExerciseType;
  instructions?: string;
}

export type MuscleGroup =
  | 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps'
  | 'legs' | 'glutes' | 'abs' | 'forearms' | 'calves'
  | 'full_body' | 'cardio';

export type Equipment =
  | 'barbell' | 'dumbbell' | 'machine' | 'cable'
  | 'bodyweight' | 'kettlebell' | 'band' | 'other';

export type ExerciseType = 'strength' | 'cardio' | 'flexibility' | 'plyometric';

export interface WorkoutSet {
  id: string;
  weight: number;
  reps: number;
  completed: boolean;
  rpe?: number;
  isWarmup?: boolean;
  restSeconds?: number;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  exerciseName: string;
  sets: WorkoutSet[];
  notes?: string;
}

export interface Workout {
  id: string;
  name: string;
  date: string;
  startTime: string;
  endTime?: string;
  exercises: WorkoutExercise[];
  notes?: string;
  rating?: number;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  exercises: {
    exerciseId: string;
    exerciseName: string;
    defaultSets: number;
    defaultReps: number;
    defaultWeight: number;
  }[];
  color: string;
  icon: string;
  lastUsed?: string;
}

// --- Strava-like Activity Types ---
export type ActivityType = 'run' | 'walk' | 'hike' | 'bike';

export type RunType = 'easy' | 'tempo' | 'interval' | 'long' | 'race' | 'fartlek';

export interface RunSplit {
  km: number;
  pace: number;
  duration: number;
  /** Set only on the unfinished last split. */
  distance?: number;
}

export interface RoutePoint {
  latitude: number;
  longitude: number;
  timestamp: number;
  altitude?: number;
  /** Cumulative km and active seconds at this point. */
  d?: number;
  t?: number;
  /** First point after a pause: don't draw or measure a line to it. */
  gap?: boolean;
}

// --- Shoe / Gear Tracking ---
export interface Shoe {
  id: string;
  name: string;
  brand: string;
  totalDistance: number;
  totalRuns: number;
  addedDate: string;
  retiredDate?: string;
  isDefault: boolean;
  maxDistance: number;
}

// --- Running PRs ---
export type PRDistance = '1km' | '5km' | '10km' | 'half' | 'marathon' | 'longest';

export interface RunningPR {
  distance: PRDistance;
  distanceKm: number;
  time: number;
  pace: number;
  date: string;
  runId: string;
}

// --- Weekly Goals ---
export interface RunGoal {
  id: string;
  type: 'weekly' | 'monthly';
  metric: 'distance' | 'time' | 'count';
  target: number;
  isActive: boolean;
}

// --- Interval Workouts ---
export type IntervalStepType = 'warmup' | 'run' | 'recover' | 'cooldown';

export interface IntervalStep {
  type: IntervalStepType;
  durationSeconds?: number;
  distanceMeters?: number;
  label: string;
}

export interface IntervalWorkout {
  id: string;
  name: string;
  steps: IntervalStep[];
  repeats: number;
  warmupSeconds?: number;
  cooldownSeconds?: number;
}

// --- Achievements ---
export type AchievementCategory = 'distance' | 'speed' | 'consistency' | 'milestone';

export interface RunAchievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: AchievementCategory;
  unlockedAt?: string;
  progress: number;
  target: number;
}

// --- Run Session ---
export interface RunSession {
  id: string;
  date: string;
  startTime: string;
  endTime?: string;
  distance: number;
  duration: number;
  activeDuration: number;
  avgPace: number;
  avgSpeed: number;
  maxSpeed: number;
  calories: number;
  route: RoutePoint[];
  splits: RunSplit[];
  status: 'active' | 'paused' | 'completed';
  runType: RunType;
  activityType: ActivityType;
  elevationGain: number;
  elevationLoss: number;
  pausedTime: number;
  lastPausedAt?: number;
  currentSpeed: number;
  currentPace: number;
  shoeId?: string;
  perceivedEffort?: number;
  notes?: string;
  title?: string;
  isAutoPaused?: boolean;
  autoPausedAt?: number;
  lastMovedAt?: number;
  needsAnchor?: boolean;
  /** Paused because the movement looks like a vehicle. */
  inVehicle?: boolean;
  /** The user said they really are running, so stop checking. */
  rideOff?: boolean;
  altSmooth?: number;
  altRef?: number;
  /** What the coach asked for. */
  goalKm?: number;
  goalPace?: number;
  /** The guided session, in order. */
  intervals?: IntervalStep[];
  bestEfforts?: Partial<Record<PRDistance, number>>;
}

// --- Settings ---
export interface RunSettings {
  autoPause: boolean;
  autoPauseSpeed: number;
  rideCheck: boolean;
  audioCues: boolean;
  haptics: boolean;
  mapTiles: boolean;
  /** Shows every stat and option instead of the essentials. */
  advanced: boolean;
  countdownSeconds: number;
  defaultActivityType: ActivityType;
  defaultRunType: RunType;
}

export interface FoodItem {
  id: string;
  name: string;
  brand?: string;
  barcode?: string;
  servingSize: number;
  servingUnit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sugar?: number;
  sodium?: number;
  isCustom?: boolean;
  category?: string;
  /** Common allergens, when something better than the name told us. */
  contains?: string[];
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MealEntry {
  id: string;
  foodItem: FoodItem;
  servings: number;
  mealType: MealType;
  date: string;
  time: string;
}

export interface DailyNutrition {
  date: string;
  meals: MealEntry[];
  waterMl: number;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
}

export interface BodyMeasurement {
  id: string;
  date: string;
  weight?: number;
  bodyFat?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  biceps?: number;
  thighs?: number;
  bicepLeft?: number;
  bicepRight?: number;
  thighLeft?: number;
  thighRight?: number;
}

/** The user's training promise. */
export interface Commitment {
  /** 0 = Sunday. */
  days: number[];
  /** Minutes after midnight. */
  minute: number;
  why?: string;
  style: 'kind' | 'strict';
  since: string;
  /** Sessions moved to another day, by original day. */
  moved?: Record<string, string>;
  /** Ill, injured or away: no nudges, no missed days. */
  pausedFrom?: string;
  pausedUntil?: string;
}

export interface UserProfile {
  id?: string;
  name: string;
  email?: string;
  avatarUrl?: string;
  age?: number;
  height?: number;
  currentWeight?: number;
  targetWeight?: number;
  gender?: 'male' | 'female' | 'other';
  goal?: 'lose' | 'muscle' | 'fit';
  level?: 'beginner' | 'experienced';
  focus?: 'run' | 'gym' | 'both';
  trainingDays?: number;
  diet?: 'veg' | 'egg' | 'all';
  vegan?: boolean;
  allergies?: string[];
  coachReady?: boolean;
  commitment?: Commitment;
  activityLevel?: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  calorieTarget: number;
  proteinTarget: number;
  carbTarget: number;
  fatTarget: number;
  waterTarget: number;
  unit: 'metric' | 'imperial';
  createdAt?: string;
}

export interface PersonalRecord {
  exerciseId: string;
  exerciseName: string;
  weight: number;
  reps: number;
  date: string;
  estimated1RM: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: string;
  progress: number;
  target: number;
}

export interface DayStreak {
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string;
  weekActivity: boolean[];
}

// --- Challenges ---
export interface Challenge {
  id: string;
  title: string;
  description: string;
  icon: string;
  type: 'steps' | 'distance' | 'workouts' | 'calories' | 'water' | 'streak';
  target: number;
  progress: number;
  unit: string;
  startDate: string;
  endDate: string;
  completed: boolean;
  color: string;
}

// --- Water Entry ---
export interface WaterEntry {
  id: string;
  amount: number;
  time: string;
  date: string;
}

// --- Weekly Report ---
export interface WeeklyReport {
  weekStart: string;
  weekEnd: string;
  totalWorkouts: number;
  totalRuns: number;
  totalRunDistance: number;
  totalRunTime: number;
  totalCaloriesBurned: number;
  totalCaloriesConsumed: number;
  avgProtein: number;
  avgCarbs: number;
  avgFat: number;
  avgWater: number;
  newPRs: number;
  streakDays: number;
  weightChange: number | null;
}

// --- Steps ---
export interface DaySteps {
  steps: number;
  meters: number;
  kcal: number;
  hours: number[];
  hourMeters: number[];
}

// --- App preferences ---
export interface Prefs {
  /** First day the app was used, for the two-week learning period. */
  firstDay?: string;
  steps: boolean;
  stepGoal: number;
  reminders: 'learning' | 'on' | 'off';
  remindMeals: boolean;
  remindWater: boolean;
  remindTraining: boolean;
  /** Minutes after midnight. */
  quietFrom: number;
  quietTo: number;
  widgetStyle: 'dark' | 'light' | 'clear';
  /** GoFit's floating pill. */
  island: boolean;
  islandSeen?: boolean;
}
