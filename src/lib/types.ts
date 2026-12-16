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

export type RunType = 'easy' | 'tempo' | 'interval' | 'long' | 'race' | 'fartlek';

export interface RunSplit {
  km: number;
  pace: number;
  duration: number;
  elevation?: number;
}

export interface RoutePoint {
  latitude: number;
  longitude: number;
  timestamp: number;
  altitude?: number;
  speed?: number;
}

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
  elevationGain: number;
  pausedTime: number;
  lastPausedAt?: number;
  currentSpeed: number;
  currentPace: number;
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
  bicepLeft?: number;
  bicepRight?: number;
  thighLeft?: number;
  thighRight?: number;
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
