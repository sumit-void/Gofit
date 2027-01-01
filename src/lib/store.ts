import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Workout, WorkoutTemplate, RunSession, MealEntry, FoodItem,
  BodyMeasurement, UserProfile, PersonalRecord, Achievement, DayStreak,
  WorkoutExercise, WorkoutSet, RoutePoint, RunType,
  ActivityType, Shoe, RunningPR, RunGoal, RunSettings,
  IntervalStep, IntervalWorkout, RunAchievement, Challenge, WaterEntry, DaySteps, Prefs,
} from './types';
import { dayKey } from './dates';
import { adviseLift, RunPlan } from './coach';
import { GpsFix, packRoute, simplifyRoute, unpackRoute } from './runEngine';
import { newWatch, trackFix } from './ride';
import { stepsAt } from './motion';
import {
  computeAchievements, computeEfforts, computeGymPRs, computeRunningPRs, computeStreak,
} from './stats';

const today = () => dayKey();

const DATA_KEY = 'gofit_data';
const ACTIVE_RUN_KEY = 'gofit_active_run';
const routeKey = (id: string) => `gofit_route_${id}`;

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let lastRunSave = 0;
let rideWatch = newWatch();
// If stored data exists but can't be read, saving would replace it with an empty app.
let storageReadable = true;

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

const DEFAULT_RUN_SETTINGS: RunSettings = {
  autoPause: false,
  autoPauseSpeed: 1.0,
  rideCheck: true,
  audioCues: false,
  haptics: true,
  mapTiles: true,
  advanced: false,
  countdownSeconds: 3,
  defaultActivityType: 'run',
  defaultRunType: 'easy',
};

export const DEFAULT_PREFS: Prefs = {
  steps: false,
  stepGoal: 8000,
  reminders: 'learning',
  remindMeals: true,
  remindWater: true,
  remindTraining: true,
  quietFrom: 22 * 60,
  quietTo: 7 * 60,
  widgetStyle: 'dark',
  island: false,
};

const DEFAULT_ACHIEVEMENTS: RunAchievement[] = [
  { id: 'first_run', title: 'First Steps', description: 'Complete your first run', icon: 'footsteps', category: 'milestone', progress: 0, target: 1 },
  { id: 'run_5k', title: '5K Runner', description: 'Complete a 5K run', icon: 'ribbon', category: 'distance', progress: 0, target: 5 },
  { id: 'run_10k', title: '10K Warrior', description: 'Complete a 10K run', icon: 'medal', category: 'distance', progress: 0, target: 10 },
  { id: 'half_marathon', title: 'Half Marathoner', description: 'Complete a half marathon', icon: 'trophy', category: 'distance', progress: 0, target: 21.0975 },
  { id: 'marathon', title: 'Marathoner', description: 'Complete a full marathon', icon: 'star', category: 'distance', progress: 0, target: 42.195 },
  { id: 'total_50k', title: '50K Club', description: 'Run 50km total', icon: 'earth', category: 'distance', progress: 0, target: 50 },
  { id: 'total_100k', title: 'Century Runner', description: 'Run 100km total', icon: 'planet', category: 'distance', progress: 0, target: 100 },
  { id: 'total_500k', title: 'Ultra Runner', description: 'Run 500km total', icon: 'rocket', category: 'distance', progress: 0, target: 500 },
  { id: 'streak_7', title: 'Week Warrior', description: '7-day activity streak', icon: 'flame', category: 'consistency', progress: 0, target: 7 },
  { id: 'streak_30', title: 'Monthly Master', description: '30-day activity streak', icon: 'bonfire', category: 'consistency', progress: 0, target: 30 },
  { id: 'runs_10', title: 'Getting Started', description: 'Complete 10 runs', icon: 'walk', category: 'milestone', progress: 0, target: 10 },
  { id: 'runs_50', title: 'Dedicated Runner', description: 'Complete 50 runs', icon: 'fitness', category: 'milestone', progress: 0, target: 50 },
  { id: 'pace_sub6', title: 'Speed Demon', description: 'Run a km in under 6:00', icon: 'flash', category: 'speed', progress: 0, target: 1 },
  { id: 'pace_sub5', title: 'Lightning Fast', description: 'Run a km in under 5:00', icon: 'thunderstorm', category: 'speed', progress: 0, target: 1 },
  { id: 'early_bird', title: 'Early Bird', description: 'Complete a run before 7 AM', icon: 'sunny', category: 'milestone', progress: 0, target: 1 },
  { id: 'night_owl', title: 'Night Owl', description: 'Complete a run after 9 PM', icon: 'moon', category: 'milestone', progress: 0, target: 1 },
];

export interface ActivityResult {
  id: string;
  prs: string[];
  badges: RunAchievement[];
}

interface AppState {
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

  // Strava features
  shoes: Shoe[];
  runningPRs: RunningPR[];
  runGoals: RunGoal[];
  runSettings: RunSettings;
  runAchievements: RunAchievement[];
  intervalWorkouts: IntervalWorkout[];

  // Challenges & Social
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

  // Shoe management
  addShoe: (shoe: Omit<Shoe, 'id' | 'totalDistance' | 'totalRuns' | 'addedDate'>) => void;
  updateShoe: (id: string, updates: Partial<Shoe>) => void;
  retireShoe: (id: string) => void;
  deleteShoe: (id: string) => void;

  // Goals
  addRunGoal: (goal: Omit<RunGoal, 'id'>) => void;
  updateRunGoal: (id: string, updates: Partial<RunGoal>) => void;
  deleteRunGoal: (id: string) => void;

  // Interval workouts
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

  // Water entries
  removeWaterEntry: (date: string, id: string) => void;

  // Challenges
  joinChallenge: (challenge: Omit<Challenge, 'id'>) => void;
  updateChallengeProgress: () => void;

  setRestTimer: (seconds: number) => void;
  updatePrefs: (updates: Partial<Prefs>) => void;

  loadData: () => Promise<void>;
  saveData: () => void;
  flush: () => Promise<void>;
  toBackup: () => Backup;
  restoreBackup: (backup: Backup) => Promise<void>;
}

const defaultProfile: UserProfile = {
  name: 'Athlete',
  calorieTarget: 2200,
  proteinTarget: 150,
  carbTarget: 250,
  fatTarget: 70,
  waterTarget: 3000,
  unit: 'metric',
};

const defaultStreak: DayStreak = {
  currentStreak: 0,
  longestStreak: 0,
  lastActivityDate: '',
  weekActivity: [false, false, false, false, false, false, false],
};

export const useStore = create<AppState>((set, get) => ({
  isLoggedIn: false,
  authMode: null,
  gpsAccuracy: null,
  lastRunResult: null,
  runFullscreen: false,
  runRequested: false,
  runPlan: null,
  intervalPlan: null,
  foodRequested: false,
  foodDay: null,
  weightRequested: false,
  profile: defaultProfile,
  workouts: [],
  templates: [],
  activeWorkout: null,
  runs: [],
  activeRun: null,
  rideHeld: null,
  meals: {},
  waterLog: {},
  customFoods: [],
  measurements: [],
  personalRecords: [],
  achievements: [],
  streak: defaultStreak,
  favoriteFoods: [],
  restTimerSeconds: 90,
  restEndsAt: null,
  steps: {},
  prefs: DEFAULT_PREFS,
  deleted: {},
  changedAt: 0,

  shoes: [],
  runningPRs: [],
  runGoals: [],
  runSettings: DEFAULT_RUN_SETTINGS,
  runAchievements: DEFAULT_ACHIEVEMENTS,
  intervalWorkouts: [],
  challenges: [],
  waterEntries: {},

  login: () => {
    set((s) => ({ isLoggedIn: true, authMode: 'guest', prefs: { ...s.prefs, firstDay: s.prefs.firstDay ?? today() } }));
    get().saveData();
  },
  logout: () => {
    set({ isLoggedIn: false, authMode: null });
    get().saveData();
  },

  updateProfile: (updates) => {
    set((s) => ({ profile: { ...s.profile, ...updates } }));
    get().saveData();
  },

  startWorkout: (name, template) => {
    const exercises: WorkoutExercise[] = template
      ? template.exercises.map((e) => {
          const advice = adviseLift(e.exerciseId, get().workouts, today(), {
            weight: e.defaultWeight, reps: e.defaultReps, sets: e.defaultSets, beginner: get().profile.level !== 'experienced',
          });
          return {
            id: generateId(),
            exerciseId: e.exerciseId,
            exerciseName: e.exerciseName,
            sets: Array.from({ length: Math.max(advice.sets, e.defaultSets) }, () => ({
              id: generateId(), weight: advice.weight, reps: advice.reps, completed: false,
            })),
          };
        })
      : [];
    set({
      activeWorkout: {
        id: generateId(),
        name,
        date: today(),
        startTime: new Date().toISOString(),
        exercises,
      },
    });
    get().saveData();
  },

  addExerciseToWorkout: (exercise) => {
    set((s) => {
      if (!s.activeWorkout) return s;
      return {
        activeWorkout: {
          ...s.activeWorkout,
          exercises: [...s.activeWorkout.exercises, exercise],
        },
      };
    });
    get().saveData();
  },

  updateSet: (exerciseIdx, setIdx, updates) => {
    set((s) => {
      if (!s.activeWorkout) return s;
      const exercises = [...s.activeWorkout.exercises];
      const ex = { ...exercises[exerciseIdx] };
      const sets = [...ex.sets];
      sets[setIdx] = { ...sets[setIdx], ...updates };
      ex.sets = sets;
      exercises[exerciseIdx] = ex;
      return { activeWorkout: { ...s.activeWorkout, exercises } };
    });
    get().saveData();
  },

  addSet: (exerciseIdx) => {
    set((s) => {
      if (!s.activeWorkout) return s;
      const exercises = [...s.activeWorkout.exercises];
      const ex = { ...exercises[exerciseIdx] };
      const lastSet = ex.sets[ex.sets.length - 1];
      ex.sets = [...ex.sets, {
        id: generateId(),
        weight: lastSet?.weight ?? 0,
        reps: lastSet?.reps ?? 10,
        completed: false,
      }];
      exercises[exerciseIdx] = ex;
      return { activeWorkout: { ...s.activeWorkout, exercises } };
    });
    get().saveData();
  },

  removeSet: (exerciseIdx, setIdx) => {
    set((s) => {
      if (!s.activeWorkout) return s;
      const exercises = [...s.activeWorkout.exercises];
      const ex = { ...exercises[exerciseIdx] };
      ex.sets = ex.sets.filter((_, i) => i !== setIdx);
      exercises[exerciseIdx] = ex;
      return { activeWorkout: { ...s.activeWorkout, exercises } };
    });
    get().saveData();
  },

  removeExercise: (exerciseIdx) => {
    set((s) => {
      if (!s.activeWorkout) return s;
      return {
        activeWorkout: {
          ...s.activeWorkout,
          exercises: s.activeWorkout.exercises.filter((_, i) => i !== exerciseIdx),
        },
      };
    });
    get().saveData();
  },

  completeWorkout: () => {
    const { activeWorkout, workouts, personalRecords } = get();
    if (!activeWorkout) return null;
    const completed: Workout = {
      ...activeWorkout,
      endTime: new Date().toISOString(),
      exercises: activeWorkout.exercises
        .map((e) => ({ ...e, sets: e.sets.filter((st) => st.completed) }))
        .filter((e) => e.sets.length > 0),
    };
    const next = [completed, ...workouts];
    const newPRs = computeGymPRs(next);
    const beaten = newPRs.filter((pr) => {
      const old = personalRecords.find((p) => p.exerciseId === pr.exerciseId);
      return !old || pr.estimated1RM > old.estimated1RM;
    });
    set({ workouts: next, activeWorkout: null, restEndsAt: null });
    get().refreshDerived();
    return {
      id: completed.id,
      prs: beaten.map((p) => `${p.exerciseName}: ${p.weight}kg × ${p.reps}`),
      badges: [],
    };
  },

  cancelWorkout: () => {
    set({ activeWorkout: null, restEndsAt: null });
    get().saveData();
  },

  deleteWorkout: (id) => {
    forget(id);
    set((s) => ({ workouts: s.workouts.filter((w) => w.id !== id) }));
    get().refreshDerived();
  },

  saveTemplate: (template) => {
    set((s) => {
      const idx = s.templates.findIndex((t) => t.id === template.id);
      if (idx >= 0) {
        const templates = [...s.templates];
        templates[idx] = template;
        return { templates };
      }
      return { templates: [...s.templates, template] };
    });
    get().saveData();
  },

  deleteTemplate: (id) => {
    forget(id);
    set((s) => ({ templates: s.templates.filter((t) => t.id !== id) }));
    get().saveData();
  },

  startRun: (runType = 'easy', activityType = 'run', shoeId) => {
    const { shoes } = get();
    const { runPlan } = get();
    const resolvedShoeId = shoeId || shoes.find((s) => s.isDefault && !s.retiredDate)?.id;
    set({
      activeRun: {
        id: generateId(),
        date: today(),
        startTime: new Date().toISOString(),
        distance: 0,
        duration: 0,
        activeDuration: 0,
        avgPace: 0,
        avgSpeed: 0,
        maxSpeed: 0,
        currentSpeed: 0,
        currentPace: 0,
        calories: 0,
        route: [],
        splits: [],
        status: 'active',
        runType: runType as RunType,
        activityType: activityType as ActivityType,
        elevationGain: 0,
        elevationLoss: 0,
        pausedTime: 0,
        shoeId: resolvedShoeId,
        goalKm: runPlan?.km,
        goalPace: runPlan?.pace,
        intervals: get().intervalPlan ?? undefined,
      },
      rideHeld: null,
      runPlan: null,
      intervalPlan: null,
    });
  },

  ingestFix: (fix) => {
    const { activeRun, rideHeld, runSettings, profile } = get();
    if (!activeRun) { set({ gpsAccuracy: fix.accuracy ?? null }); return; }
    const step = trackFix(rideWatch, activeRun, rideHeld, fix, {
      autoPause: runSettings.autoPause,
      autoPauseSpeed: runSettings.autoPauseSpeed,
      rideCheck: runSettings.rideCheck,
      weightKg: profile.currentWeight || 70,
    }, stepsAt);
    rideWatch = step.watch;
    const changed = step.run !== activeRun || step.held !== rideHeld;
    set({ gpsAccuracy: fix.accuracy ?? null, ...(changed ? { activeRun: step.run, rideHeld: step.held } : {}) });
    if (changed && (step.event || Date.now() - lastRunSave > 10000)) persistActiveRun(step.run, step.held);
  },

  swapRide: () => {
    const { activeRun, rideHeld } = get();
    if (!activeRun || !rideHeld) return;
    const next: RunSession = { ...rideHeld, rideOff: !activeRun.rideOff || undefined };
    // Mid-run the other version would fall behind, so only the save screen can swap back.
    const other = activeRun.status === 'paused' ? { ...activeRun, rideOff: undefined } : null;
    rideWatch = newWatch();
    set({ activeRun: next, rideHeld: other });
    persistActiveRun(next, other);
  },

  pauseRun: () => {
    const { activeRun, rideHeld } = get();
    if (!activeRun || activeRun.status !== 'active') return;
    const now = Date.now();
    const pause = (run: RunSession): RunSession => ({
      ...run, status: 'paused',
      lastPausedAt: run.autoPausedAt ?? now,
      autoPausedAt: undefined, isAutoPaused: false, inVehicle: undefined, currentSpeed: 0, currentPace: 0,
    });
    const paused = pause(activeRun);
    const held = rideHeld && pause(rideHeld);
    set({ activeRun: paused, rideHeld: held });
    persistActiveRun(paused, held);
  },

  resumeRun: () => {
    const { activeRun, rideHeld } = get();
    if (!activeRun?.lastPausedAt) return;
    const now = Date.now();
    const resume = (run: RunSession): RunSession => ({
      ...run, status: 'active',
      pausedTime: run.pausedTime + (now - (run.lastPausedAt ?? now)) / 1000,
      lastPausedAt: undefined, needsAnchor: true,
    });
    const resumed = resume(activeRun);
    const held = rideHeld && resume(rideHeld);
    rideWatch = newWatch();
    set({ activeRun: resumed, rideHeld: held });
    persistActiveRun(resumed, held);
  },

  completeRun: (details) => {
    const { activeRun, shoes, runs, runningPRs, runAchievements } = get();
    if (!activeRun) return;
    const now = Date.now();
    const endedAt = activeRun.lastPausedAt ?? activeRun.autoPausedAt ?? now;
    const startMs = new Date(activeRun.startTime).getTime();
    const activeDuration = Math.max(0, (endedAt - startMs) / 1000 - activeRun.pausedTime);
    const { distance } = activeRun;

    const splits = [...activeRun.splits];
    const rest = distance - splits.length;
    if (rest >= 0.05) {
      const duration = Math.max(1, activeDuration - splits.reduce((t, sp) => t + sp.duration, 0));
      splits.push({ km: splits.length + 1, duration, pace: duration / 60 / rest, distance: rest });
    }

    const { lastPausedAt, autoPausedAt, isAutoPaused, lastMovedAt, needsAnchor, altSmooth, altRef, inVehicle, rideOff, ...kept } = activeRun;
    const completed: RunSession = {
      ...kept, ...details,
      status: 'completed',
      endTime: new Date(endedAt).toISOString(),
      duration: (endedAt - startMs) / 1000,
      activeDuration,
      splits,
      avgPace: distance > 0.02 ? activeDuration / 60 / distance : 0,
      avgSpeed: activeDuration > 0 ? (distance / activeDuration) * 3600 : 0,
      bestEfforts: computeEfforts({ ...activeRun, activeDuration }),
      route: simplifyRoute(activeRun.route),
    };

    set({
      runs: [completed, ...runs],
      activeRun: null,
      rideHeld: null,
      shoes: shoes.map((sh) => sh.id === completed.shoeId
        ? { ...sh, totalDistance: sh.totalDistance + distance, totalRuns: sh.totalRuns + 1 } : sh),
    });
    get().refreshDerived();

    const hadBadge = new Set(runAchievements.filter((a) => a.unlockedAt).map((a) => a.id));
    set({
      lastRunResult: {
        id: completed.id,
        prs: get().runningPRs
          .filter((p) => p.runId === completed.id && runningPRs.some((o) => o.distance === p.distance))
          .map((p) => p.distance),
        badges: get().runAchievements.filter((a) => a.unlockedAt && !hadBadge.has(a.id)),
      },
    });
    if (completed.route.length > 0) {
      AsyncStorage.setItem(routeKey(completed.id), packRoute(completed.route)).catch(() => {});
    }
    AsyncStorage.removeItem(ACTIVE_RUN_KEY).catch(() => {});
    get().flush();
  },

  discardRun: () => {
    set({ activeRun: null, rideHeld: null });
    AsyncStorage.removeItem(ACTIVE_RUN_KEY).catch(() => {});
  },

  clearRunResult: () => set({ lastRunResult: null }),

  deleteRun: (id) => {
    forget(id);
    const run = get().runs.find((r) => r.id === id);
    if (!run) return;
    set((s) => ({
      runs: s.runs.filter((r) => r.id !== id),
      shoes: s.shoes.map((sh) => sh.id === run.shoeId ? {
        ...sh,
        totalDistance: Math.max(0, sh.totalDistance - run.distance),
        totalRuns: Math.max(0, sh.totalRuns - 1),
      } : sh),
    }));
    AsyncStorage.removeItem(routeKey(id)).catch(() => {});
    get().refreshDerived();
  },

  refreshDerived: () => {
    const { runs, workouts, runAchievements, steps, prefs } = get();
    const walked = prefs.steps ? Object.keys(steps).filter((d) => steps[d].steps >= prefs.stepGoal) : [];
    const streak = computeStreak([...[...runs, ...workouts].map((a) => a.date), ...walked]);
    set({
      streak,
      runningPRs: computeRunningPRs(runs),
      personalRecords: computeGymPRs(workouts),
      runAchievements: computeAchievements(runAchievements, runs, streak),
    });
    get().updateChallengeProgress();
  },

  updateRunSettings: (updates) => {
    set((s) => ({ runSettings: { ...s.runSettings, ...updates } }));
    get().saveData();
  },

  // Shoe management
  addShoe: (shoe) => {
    const newShoe: Shoe = {
      ...shoe,
      id: generateId(),
      totalDistance: 0,
      totalRuns: 0,
      addedDate: today(),
    };
    set((s) => {
      let shoes = [...s.shoes];
      if (newShoe.isDefault) {
        shoes = shoes.map((sh) => ({ ...sh, isDefault: false }));
      }
      return { shoes: [...shoes, newShoe] };
    });
    get().saveData();
  },

  updateShoe: (id, updates) => {
    set((s) => ({
      shoes: s.shoes.map((sh) => sh.id === id ? { ...sh, ...updates }
        : updates.isDefault ? { ...sh, isDefault: false } : sh),
    }));
    get().saveData();
  },

  retireShoe: (id) => {
    set((s) => ({
      shoes: s.shoes.map((sh) =>
        sh.id === id ? { ...sh, retiredDate: today(), isDefault: false } : sh
      ),
    }));
    get().saveData();
  },

  deleteShoe: (id) => {
    forget(id);
    set((s) => ({ shoes: s.shoes.filter((sh) => sh.id !== id) }));
    get().saveData();
  },

  // Goals
  addRunGoal: (goal) => {
    set((s) => ({ runGoals: [...s.runGoals, { ...goal, id: generateId() }] }));
    get().saveData();
  },

  updateRunGoal: (id, updates) => {
    set((s) => ({
      runGoals: s.runGoals.map((g) => g.id === id ? { ...g, ...updates } : g),
    }));
    get().saveData();
  },

  deleteRunGoal: (id) => {
    forget(id);
    set((s) => ({ runGoals: s.runGoals.filter((g) => g.id !== id) }));
    get().saveData();
  },

  // Interval workouts
  addIntervalWorkout: (workout) => {
    set((s) => ({
      intervalWorkouts: [...s.intervalWorkouts, { ...workout, id: generateId() }],
    }));
    get().saveData();
  },

  deleteIntervalWorkout: (id) => {
    forget(id);
    set((s) => ({
      intervalWorkouts: s.intervalWorkouts.filter((w) => w.id !== id),
    }));
    get().saveData();
  },

  addMealEntry: (entry) => {
    const full: MealEntry = { ...entry, id: generateId() };
    set((s) => {
      const dayMeals = s.meals[entry.date] || [];
      return { meals: { ...s.meals, [entry.date]: [...dayMeals, full] } };
    });
    get().saveData();
  },

  addMeals: (entries) => {
    const added = entries.map((e) => ({ ...e, id: generateId() }));
    set((s) => {
      const meals = { ...s.meals };
      for (const e of added) meals[e.date] = [...(meals[e.date] ?? []), e];
      return { meals };
    });
    get().saveData();
    return added.map((e) => e.id);
  },

  updateMealEntry: (date, id, changes) => {
    set((s) => ({ meals: { ...s.meals, [date]: (s.meals[date] ?? []).map((m) => (m.id === id ? { ...m, ...changes, id } : m)) } }));
    get().saveData();
  },

  removeMealEntry: (date, id) => {
    forget(id);
    set((s) => {
      const dayMeals = (s.meals[date] || []).filter((m) => m.id !== id);
      return { meals: { ...s.meals, [date]: dayMeals } };
    });
    get().saveData();
  },

  addWater: (ml, date) => {
    const d = date || today();
    const entry: WaterEntry = { id: generateId(), amount: ml, time: new Date().toISOString(), date: d };
    set((s) => ({
      waterLog: { ...s.waterLog, [d]: (s.waterLog[d] || 0) + ml },
      waterEntries: { ...s.waterEntries, [d]: [...(s.waterEntries[d] || []), entry] },
    }));
    get().updateChallengeProgress();
  },

  addCustomFood: (food) => {
    set((s) => ({ customFoods: [food, ...s.customFoods.filter((f) => f.id !== food.id)] }));
    get().saveData();
  },

  toggleFavoriteFood: (foodId) => {
    set((s) => {
      const favs = s.favoriteFoods.includes(foodId)
        ? s.favoriteFoods.filter((f) => f !== foodId)
        : [...s.favoriteFoods, foodId];
      return { favoriteFoods: favs };
    });
    get().saveData();
  },

  addMeasurement: (measurement) => {
    set((s) => ({
      measurements: [{ ...measurement, id: generateId() }, ...s.measurements],
    }));
    get().saveData();
  },

  deleteMeasurement: (id) => {
    forget(id);
    set((s) => ({ measurements: s.measurements.filter((m) => m.id !== id) }));
    get().saveData();
  },

  removeWaterEntry: (date, id) => {
    forget(id);
    set((s) => {
      const entries = (s.waterEntries[date] || []);
      const entry = entries.find((e) => e.id === id);
      const remaining = entries.filter((e) => e.id !== id);
      const reduction = entry ? entry.amount : 0;
      return {
        waterEntries: { ...s.waterEntries, [date]: remaining },
        waterLog: { ...s.waterLog, [date]: Math.max(0, (s.waterLog[date] || 0) - reduction) },
      };
    });
    get().updateChallengeProgress();
  },

  joinChallenge: (challenge) => {
    set((s) => ({ challenges: [...s.challenges, { ...challenge, id: generateId() }] }));
    get().saveData();
  },

  updateChallengeProgress: () => {
    const { challenges, runs, workouts, waterLog, meals } = get();
    const todayStr = today();
    const updated = challenges.map((c) => {
      if (todayStr < c.startDate || todayStr > c.endDate) return c;
      let progress = 0;

      const relevantRuns = runs.filter((r) => r.date >= c.startDate && r.date <= c.endDate);
      const relevantWorkouts = workouts.filter((w) => w.date >= c.startDate && w.date <= c.endDate);

      switch (c.type) {
        case 'distance':
          progress = relevantRuns
            .filter((r) => (r.activityType ?? 'run') === 'run')
            .reduce((s, r) => s + r.distance, 0);
          break;
        case 'workouts':
          progress = relevantWorkouts.length + relevantRuns.length;
          break;
        case 'calories': {
          const days = Object.keys(meals).filter((d) => d >= c.startDate && d <= c.endDate);
          progress = days.reduce((s, d) => s + (meals[d] || []).reduce((ms, m) => ms + m.foodItem.calories * m.servings, 0), 0);
          break;
        }
        case 'water': {
          const days = Object.keys(waterLog).filter((d) => d >= c.startDate && d <= c.endDate);
          progress = days.reduce((s, d) => s + (waterLog[d] || 0), 0);
          break;
        }
        case 'streak':
          progress = new Set([...relevantRuns, ...relevantWorkouts].map((a) => a.date)).size;
          break;
      }
      const completed = progress >= c.target;
      return { ...c, progress, completed };
    });
    set({ challenges: updated });
    get().saveData();
  },

  setRestTimer: (seconds) => {
    set({ restTimerSeconds: seconds });
    get().saveData();
  },
  updatePrefs: (updates) => {
    set((s) => ({ prefs: { ...s.prefs, ...updates } }));
    get().saveData();
  },

  loadData: async () => {
    let raw: string | null = null;
    try {
      raw = await AsyncStorage.getItem(DATA_KEY);
    } catch {
      storageReadable = false;
      return;
    }
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      set({
        isLoggedIn: data.isLoggedIn ?? false,
        authMode: data.authMode ?? null,
        profile: { ...defaultProfile, ...data.profile },
        workouts: data.workouts ?? [],
        templates: data.templates ?? [],
        meals: data.meals ?? {},
        waterLog: data.waterLog ?? {},
        customFoods: data.customFoods ?? [],
        measurements: data.measurements ?? [],
        personalRecords: data.personalRecords ?? [],
        achievements: data.achievements ?? [],
        streak: data.streak ?? defaultStreak,
        favoriteFoods: data.favoriteFoods ?? [],
        restTimerSeconds: data.restTimerSeconds ?? 90,
        shoes: data.shoes ?? [],
        runningPRs: data.runningPRs ?? [],
        runGoals: data.runGoals ?? [],
        runSettings: pickSettings(data.runSettings),
        runAchievements: mergeAchievements(DEFAULT_ACHIEVEMENTS, data.runAchievements),
        intervalWorkouts: data.intervalWorkouts ?? [],
        challenges: data.challenges ?? [],
        waterEntries: data.waterEntries ?? {},
        activeWorkout: data.activeWorkout ?? null,
        runs: await loadRoutes(data.runs ?? []),
        ...(await loadActiveRun()),
        steps: data.steps ?? {},
        prefs: { ...DEFAULT_PREFS, ...data.prefs, firstDay: data.prefs?.firstDay ?? firstDayOf(data) },
        deleted: data.deleted ?? {},
        changedAt: data.changedAt ?? 0,
      });
      get().refreshDerived();
    } catch {
      await AsyncStorage.setItem(`${DATA_KEY}_backup_${Date.now()}`, raw).catch(() => {});
    }
  },

  saveData: () => {
    set({ changedAt: Date.now() });
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => get().flush(), 200);
  },

  toBackup: () => ({ app: 'gofit', version: 1, data: { ...snapshot(get()), activeWorkout: null, runs: get().runs } }),

  restoreBackup: async (backup) => {
    await AsyncStorage.setItem(DATA_KEY, JSON.stringify({ ...backup.data, isLoggedIn: true }));
    await get().loadData();
    await get().flush();
  },

  flush: async () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = null;
    if (!storageReadable) return;
    try {
      const s = get();
      await AsyncStorage.setItem(DATA_KEY, JSON.stringify(snapshot(s)));
    } catch {
      // storage full
    }
  },
}));

function mergeAchievements(defaults: RunAchievement[], saved?: RunAchievement[]): RunAchievement[] {
  if (!saved) return defaults;
  return defaults.map((d) => {
    const existing = saved.find((s) => s.id === d.id);
    return existing ? { ...d, progress: existing.progress, unlockedAt: existing.unlockedAt } : d;
  });
}

function forget(id: string) {
  const cutoff = Date.now() - 365 * 86400000;
  const kept = Object.entries(useStore.getState().deleted).filter(([, at]) => at > cutoff);
  useStore.setState({ deleted: { ...Object.fromEntries(kept), [id]: Date.now() } });
}

function firstDayOf(data: Partial<BackupData>): string {
  const days = [...(data.runs ?? []).map((r) => r.date), ...(data.workouts ?? []).map((w) => w.date), ...Object.keys(data.meals ?? {}), ...Object.keys(data.waterLog ?? {})];
  return days.reduce((m, d) => (d < m ? d : m), today());
}

function pickSettings(saved?: Partial<RunSettings>): RunSettings {
  const merged = { ...DEFAULT_RUN_SETTINGS };
  for (const key of Object.keys(merged) as (keyof RunSettings)[]) {
    if (saved?.[key] !== undefined) (merged as Record<string, unknown>)[key] = saved[key];
  }
  return merged;
}

function persistActiveRun(run: RunSession, held: RunSession | null) {
  lastRunSave = Date.now();
  AsyncStorage.setItem(ACTIVE_RUN_KEY, JSON.stringify({ savedAt: lastRunSave, run, held })).catch(() => {});
}

async function loadActiveRun(): Promise<Pick<AppState, 'activeRun' | 'rideHeld'>> {
  try {
    const raw = await AsyncStorage.getItem(ACTIVE_RUN_KEY);
    if (!raw) return { activeRun: null, rideHeld: null };
    const { savedAt, run, held } = JSON.parse(raw) as { savedAt: number; run: RunSession; held?: RunSession | null };
    const paused = (r: RunSession): RunSession => ({
      ...r, status: 'paused', lastPausedAt: r.lastPausedAt ?? r.autoPausedAt ?? savedAt, autoPausedAt: undefined, isAutoPaused: false, inVehicle: undefined,
    });
    return { activeRun: paused(run), rideHeld: held ? paused(held) : null };
  } catch {
    return { activeRun: null, rideHeld: null };
  }
}

async function loadRoutes(runs: RunSession[]): Promise<RunSession[]> {
  return Promise.all(runs.map(async (r) => {
    if (r.route?.length) {
      const route = simplifyRoute(r.route);
      await AsyncStorage.setItem(routeKey(r.id), packRoute(route)).catch(() => {});
      return { ...r, route };
    }
    try {
      const raw = await AsyncStorage.getItem(routeKey(r.id));
      return { ...r, route: raw ? unpackRoute(raw, new Date(r.startTime).getTime()) : [] };
    } catch {
      return { ...r, route: [] };
    }
  }));
}

function snapshot(s: AppState) {
  return {
    isLoggedIn: s.isLoggedIn,
    authMode: s.authMode,
    profile: s.profile,
    workouts: s.workouts,
    templates: s.templates,
    // Routes live under their own keys: Android can't read back a single value over ~2 MB.
    runs: s.runs.map((r) => ({ ...r, route: [] as RoutePoint[] })),
    activeWorkout: s.activeWorkout,
    meals: s.meals,
    waterLog: s.waterLog,
    customFoods: s.customFoods,
    measurements: s.measurements,
    personalRecords: s.personalRecords,
    achievements: s.achievements,
    streak: s.streak,
    favoriteFoods: s.favoriteFoods,
    restTimerSeconds: s.restTimerSeconds,
    shoes: s.shoes,
    runningPRs: s.runningPRs,
    runGoals: s.runGoals,
    runSettings: s.runSettings,
    runAchievements: s.runAchievements,
    intervalWorkouts: s.intervalWorkouts,
    challenges: s.challenges,
    waterEntries: s.waterEntries,
    steps: s.steps,
    prefs: s.prefs,
    deleted: s.deleted,
    changedAt: s.changedAt,
  };
}

export type BackupData = ReturnType<typeof snapshot>;
export interface Backup { app: 'gofit'; version: 1; data: BackupData }

let loading: Promise<void> | null = null;

/** Loads saved data once per process, so reopening the screen mid-run can't overwrite live state. */
export function ensureLoaded(): Promise<void> {
  loading ??= useStore.getState().loadData();
  return loading;
}
