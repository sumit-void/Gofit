import type { RunPlan } from '../coach';
import type { GpsFix } from '../runEngine';
import type {
  Achievement, ActivityType, BodyMeasurement, Challenge, DaySteps, DayStreak, FoodItem, IntervalStep, IntervalWorkout, MealEntry,
  PersonalRecord, Prefs, RunAchievement, RunGoal, RunningPR, RunSession, RunSettings, RunType, Shoe, UserProfile, WaterEntry,
  Workout, WorkoutExercise, WorkoutSet, WorkoutTemplate,
} from '../types';

export interface ActivityResult {
  id: string;
  prs: string[];
  badges: RunAchievement[];
}

export interface AppState {
  isLoggedIn: boolean;
  authMode: 'guest' | null;
  gpsAccuracy: number | null;
  lastRunResult: ActivityResult | null;
  runFullscreen: boolean;
  runRequested: boolean;
  runPlan: RunPlan | null;
  intervalPlan: IntervalStep[] | null;
  foodRequested: boolean;
  /** A day picked on the food calendar, for the Food tab to open. */
  foodDay: string | null;
  weightRequested: boolean;

  profile: UserProfile;
  workouts: Workout[];
  templates: WorkoutTemplate[];
  activeWorkout: Workout | null;
  runs: RunSession[];
  activeRun: RunSession | null;
  /** The run with a suspected ride left in, until the run is saved. */
  rideHeld: RunSession | null;
  meals: Record<string, MealEntry[]>;
  waterLog: Record<string, number>;
  customFoods: FoodItem[];
  measurements: BodyMeasurement[];
  personalRecords: PersonalRecord[];
  achievements: Achievement[];
  streak: DayStreak;
  favoriteFoods: string[];
  restTimerSeconds: number;
  restEndsAt: number | null;

  steps: Record<string, DaySteps>;
  prefs: Prefs;
  /** Ids removed here, with the time, so a cloud merge doesn't bring them back. */
  deleted: Record<string, number>;
  changedAt: number;
  /** The phone refused the last save, usually because it is full. */
  saveFailed: boolean;

  shoes: Shoe[];
  runningPRs: RunningPR[];
  runGoals: RunGoal[];
  runSettings: RunSettings;
  runAchievements: RunAchievement[];
  intervalWorkouts: IntervalWorkout[];

  challenges: Challenge[];
  waterEntries: Record<string, WaterEntry[]>;

  login: () => void;
  logout: () => void;
  updateProfile: (updates: Partial<UserProfile>) => void;

  startWorkout: (name: string, template?: WorkoutTemplate) => void;
  addExerciseToWorkout: (exercise: WorkoutExercise) => void;
  updateSet: (exerciseIdx: number, setIdx: number, updates: Partial<WorkoutSet>) => void;
  addSet: (exerciseIdx: number) => void;
  removeSet: (exerciseIdx: number, setIdx: number) => void;
  removeExercise: (exerciseIdx: number) => void;
  completeWorkout: () => ActivityResult | null;
  cancelWorkout: () => void;
  deleteWorkout: (id: string) => void;

  saveTemplate: (template: WorkoutTemplate) => void;
  deleteTemplate: (id: string) => void;

  startRun: (runType?: RunType, activityType?: ActivityType, shoeId?: string) => void;
  ingestFix: (fix: GpsFix) => void;
  /** Swaps to the version that counts (or leaves out) the suspected ride. */
  swapRide: () => void;
  pauseRun: () => void;
  resumeRun: () => void;
  completeRun: (details?: Pick<RunSession, 'title' | 'notes' | 'perceivedEffort'>) => void;
  discardRun: () => void;
  clearRunResult: () => void;
  refreshDerived: () => void;
  deleteRun: (id: string) => void;
  updateRunSettings: (updates: Partial<RunSettings>) => void;

  addShoe: (shoe: Omit<Shoe, 'id' | 'totalDistance' | 'totalRuns' | 'addedDate'>) => void;
  updateShoe: (id: string, updates: Partial<Shoe>) => void;
  retireShoe: (id: string) => void;
  deleteShoe: (id: string) => void;

  addRunGoal: (goal: Omit<RunGoal, 'id'>) => void;
  updateRunGoal: (id: string, updates: Partial<RunGoal>) => void;
  deleteRunGoal: (id: string) => void;

  addIntervalWorkout: (workout: Omit<IntervalWorkout, 'id'>) => void;
  deleteIntervalWorkout: (id: string) => void;

  addMealEntry: (entry: Omit<MealEntry, 'id'>) => void;
  /** Logs a whole plate at once and returns the new ids, for undo. */
  addMeals: (entries: Omit<MealEntry, 'id'>[]) => string[];
  updateMealEntry: (date: string, id: string, changes: Partial<MealEntry>) => void;
  removeMealEntry: (date: string, id: string) => void;
  addWater: (ml: number, date?: string) => void;
  addCustomFood: (food: FoodItem) => void;
  toggleFavoriteFood: (foodId: string) => void;

  addMeasurement: (measurement: Omit<BodyMeasurement, 'id'>) => void;
  deleteMeasurement: (id: string) => void;

  removeWaterEntry: (date: string, id: string) => void;

  joinChallenge: (challenge: Omit<Challenge, 'id'>) => void;
  updateChallengeProgress: () => void;

  setRestTimer: (seconds: number) => void;
  updatePrefs: (updates: Partial<Prefs>) => void;

  loadData: () => Promise<void>;
  saveData: () => void;
  flush: () => Promise<void>;
  /** Waits for every route to be read from disk first. */
  toBackup: () => Promise<Backup>;
  restoreBackup: (backup: Backup) => Promise<void>;
}

/** What is written to the phone and to backups. Everything else in the state can be worked out again. */
export const SAVED_KEYS = [
  'isLoggedIn', 'authMode', 'profile', 'workouts', 'templates', 'runs', 'activeWorkout', 'meals', 'waterLog', 'customFoods',
  'measurements', 'personalRecords', 'achievements', 'streak', 'favoriteFoods', 'restTimerSeconds', 'shoes', 'runningPRs', 'runGoals',
  'runSettings', 'runAchievements', 'intervalWorkouts', 'challenges', 'waterEntries', 'steps', 'prefs', 'deleted', 'changedAt',
] as const satisfies readonly (keyof AppState)[];

export type BackupData = Pick<AppState, (typeof SAVED_KEYS)[number]>;
export interface Backup { app: 'gofit'; version: 1; data: BackupData }

export type SetState = (partial: Partial<AppState> | ((s: AppState) => Partial<AppState>)) => void;
export type GetState = () => AppState;
