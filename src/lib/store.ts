import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Workout, WorkoutTemplate, RunSession, MealEntry, FoodItem,
  BodyMeasurement, UserProfile, PersonalRecord, Achievement, DayStreak,
  MealType, WorkoutExercise, WorkoutSet, RunType, RoutePoint, RunSplit,
  ActivityType, Shoe, RunningPR, PRDistance, RunGoal, RunSettings,
  IntervalWorkout, RunAchievement, Challenge, WaterEntry,
} from './types';
import { format } from 'date-fns';

const today = () => format(new Date(), 'yyyy-MM-dd');

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function calculate1RM(weight: number, reps: number): number {
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30));
}

const PR_DISTANCES: { key: PRDistance; km: number; label: string }[] = [
  { key: '1km', km: 1, label: '1 KM' },
  { key: '5km', km: 5, label: '5 KM' },
  { key: '10km', km: 10, label: '10 KM' },
  { key: 'half', km: 21.0975, label: 'Half Marathon' },
  { key: 'marathon', km: 42.195, label: 'Marathon' },
];

const DEFAULT_RUN_SETTINGS: RunSettings = {
  autoPause: false,
  autoPauseSpeed: 1.0,
  audioCues: false,
  audioCueInterval: 'km',
  hapticFeedback: false,
  countdownSeconds: 3,
  defaultActivityType: 'run',
  defaultRunType: 'easy',
  showCadence: true,
  showElevation: true,
  voiceCoach: false,
};

const DEFAULT_ACHIEVEMENTS: RunAchievement[] = [
  { id: 'first_run', title: 'First Steps', description: 'Complete your first run', icon: 'footsteps', category: 'milestone', progress: 0, target: 1 },
  { id: 'run_5k', title: '5K Runner', description: 'Complete a 5K run', icon: 'ribbon', category: 'distance', progress: 0, target: 5 },
  { id: 'run_10k', title: '10K Warrior', description: 'Complete a 10K run', icon: 'medal', category: 'distance', progress: 0, target: 10 },
  { id: 'half_marathon', title: 'Half Marathoner', description: 'Complete a half marathon', icon: 'trophy', category: 'distance', progress: 0, target: 21.1 },
  { id: 'marathon', title: 'Marathoner', description: 'Complete a full marathon', icon: 'star', category: 'distance', progress: 0, target: 42.2 },
  { id: 'total_50k', title: '50K Club', description: 'Run 50km total', icon: 'earth', category: 'distance', progress: 0, target: 50 },
  { id: 'total_100k', title: 'Century Runner', description: 'Run 100km total', icon: 'planet', category: 'distance', progress: 0, target: 100 },
  { id: 'total_500k', title: 'Ultra Runner', description: 'Run 500km total', icon: 'rocket', category: 'distance', progress: 0, target: 500 },
  { id: 'streak_7', title: 'Week Warrior', description: '7-day activity streak', icon: 'flame', category: 'consistency', progress: 0, target: 7 },
  { id: 'streak_30', title: 'Monthly Master', description: '30-day activity streak', icon: 'bonfire', category: 'consistency', progress: 0, target: 30 },
  { id: 'runs_10', title: 'Getting Started', description: 'Complete 10 runs', icon: 'walk', category: 'milestone', progress: 0, target: 10 },
  { id: 'runs_50', title: 'Dedicated Runner', description: 'Complete 50 runs', icon: 'fitness', category: 'milestone', progress: 0, target: 50 },
  { id: 'pace_sub6', title: 'Speed Demon', description: 'Run a km under 6:00 pace', icon: 'flash', category: 'speed', progress: 0, target: 1 },
  { id: 'pace_sub5', title: 'Lightning Fast', description: 'Run a km under 5:00 pace', icon: 'thunderstorm', category: 'speed', progress: 0, target: 1 },
  { id: 'early_bird', title: 'Early Bird', description: 'Complete a run before 7 AM', icon: 'sunny', category: 'milestone', progress: 0, target: 1 },
  { id: 'night_owl', title: 'Night Owl', description: 'Complete a run after 9 PM', icon: 'moon', category: 'milestone', progress: 0, target: 1 },
];

interface AppState {
  isLoggedIn: boolean;
  authMode: 'guest' | 'google' | 'email' | null;

  profile: UserProfile;
  workouts: Workout[];
  templates: WorkoutTemplate[];
  activeWorkout: Workout | null;
  runs: RunSession[];
  activeRun: RunSession | null;
  meals: Record<string, MealEntry[]>;
  waterLog: Record<string, number>;
  customFoods: FoodItem[];
  measurements: BodyMeasurement[];
  personalRecords: PersonalRecord[];
  achievements: Achievement[];
  streak: DayStreak;
  favoriteFoods: string[];
  restTimerSeconds: number;
  restTimerActive: boolean;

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

  login: (mode: 'guest' | 'google' | 'email') => void;
  logout: () => void;
  updateProfile: (updates: Partial<UserProfile>) => void;

  startWorkout: (name: string, template?: WorkoutTemplate) => void;
  addExerciseToWorkout: (exercise: WorkoutExercise) => void;
  updateSet: (exerciseIdx: number, setIdx: number, updates: Partial<WorkoutSet>) => void;
  addSet: (exerciseIdx: number) => void;
  removeSet: (exerciseIdx: number, setIdx: number) => void;
  removeExercise: (exerciseIdx: number) => void;
  completeWorkout: (rating?: number, notes?: string) => void;
  cancelWorkout: () => void;
  deleteWorkout: (id: string) => void;

  saveTemplate: (template: WorkoutTemplate) => void;
  deleteTemplate: (id: string) => void;

  startRun: (runType?: RunType, activityType?: ActivityType, shoeId?: string) => void;
  updateRunPosition: (lat: number, lng: number, altitude?: number, speed?: number) => void;
  pauseRun: () => void;
  resumeRun: () => void;
  completeRun: (perceivedEffort?: number, notes?: string) => void;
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
  removeMealEntry: (date: string, id: string) => void;
  addWater: (ml: number, date?: string) => void;
  addCustomFood: (food: FoodItem) => void;
  toggleFavoriteFood: (foodId: string) => void;

  addMeasurement: (measurement: Omit<BodyMeasurement, 'id'>) => void;
  deleteMeasurement: (id: string) => void;

  // Water entries
  addWaterEntry: (amount: number, date?: string) => void;
  removeWaterEntry: (date: string, id: string) => void;

  // Challenges
  joinChallenge: (challenge: Omit<Challenge, 'id'>) => void;
  updateChallengeProgress: () => void;

  setRestTimer: (seconds: number) => void;
  setRestTimerActive: (active: boolean) => void;

  loadData: () => Promise<void>;
  saveData: () => Promise<void>;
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
  profile: defaultProfile,
  workouts: [],
  templates: [],
  activeWorkout: null,
  runs: [],
  activeRun: null,
  meals: {},
  waterLog: {},
  customFoods: [],
  measurements: [],
  personalRecords: [],
  achievements: [],
  streak: defaultStreak,
  favoriteFoods: [],
  restTimerSeconds: 90,
  restTimerActive: false,

  shoes: [],
  runningPRs: [],
  runGoals: [],
  runSettings: DEFAULT_RUN_SETTINGS,
  runAchievements: DEFAULT_ACHIEVEMENTS,
  intervalWorkouts: [],
  challenges: [],
  waterEntries: {},

  login: (mode) => {
    set({ isLoggedIn: true, authMode: mode });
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
      ? template.exercises.map((e) => ({
          id: generateId(),
          exerciseId: e.exerciseId,
          exerciseName: e.exerciseName,
          sets: Array.from({ length: e.defaultSets }, () => ({
            id: generateId(),
            weight: e.defaultWeight,
            reps: e.defaultReps,
            completed: false,
          })),
        }))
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
  },

  completeWorkout: (rating, notes) => {
    const { activeWorkout, personalRecords } = get();
    if (!activeWorkout) return;
    const completed: Workout = {
      ...activeWorkout,
      endTime: new Date().toISOString(),
      rating,
      notes,
    };

    const newPRs = [...personalRecords];
    for (const ex of completed.exercises) {
      for (const s of ex.sets) {
        if (!s.completed || s.isWarmup) continue;
        const est1RM = calculate1RM(s.weight, s.reps);
        const existing = newPRs.find((pr) => pr.exerciseId === ex.exerciseId);
        if (!existing || est1RM > existing.estimated1RM) {
          const pr: PersonalRecord = {
            exerciseId: ex.exerciseId,
            exerciseName: ex.exerciseName,
            weight: s.weight,
            reps: s.reps,
            date: completed.date,
            estimated1RM: est1RM,
          };
          if (existing) {
            const idx = newPRs.indexOf(existing);
            newPRs[idx] = pr;
          } else {
            newPRs.push(pr);
          }
        }
      }
    }

    set((s) => ({
      workouts: [completed, ...s.workouts],
      activeWorkout: null,
      personalRecords: newPRs,
      streak: updateStreak(s.streak, completed.date),
    }));
    get().saveData();
  },

  cancelWorkout: () => set({ activeWorkout: null }),

  deleteWorkout: (id) => {
    set((s) => ({ workouts: s.workouts.filter((w) => w.id !== id) }));
    get().saveData();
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
    set((s) => ({ templates: s.templates.filter((t) => t.id !== id) }));
    get().saveData();
  },

  startRun: (runType = 'easy', activityType = 'run', shoeId) => {
    const { shoes } = get();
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
        avgCadence: 0,
        maxCadence: 0,
      },
    });
  },

  updateRunPosition: (lat, lng, altitude, speed) => {
    set((s) => {
      if (!s.activeRun || s.activeRun.status !== 'active') return s;
      const now = Date.now();
      const point: RoutePoint = { latitude: lat, longitude: lng, timestamp: now, altitude, speed };
      const route = [...s.activeRun.route, point];
      let distance = s.activeRun.distance;
      let elevationGain = s.activeRun.elevationGain;
      let elevationLoss = s.activeRun.elevationLoss || 0;

      if (route.length >= 2) {
        const prev = route[route.length - 2];
        const segDist = haversine(prev.latitude, prev.longitude, lat, lng);
        if (segDist < 0.5) {
          distance += segDist;
        }
        if (altitude !== undefined && prev.altitude !== undefined) {
          const diff = altitude - prev.altitude;
          if (diff > 0) elevationGain += diff;
          else elevationLoss += Math.abs(diff);
        }
      }

      const totalElapsed = (now - new Date(s.activeRun.startTime).getTime()) / 1000;
      const activeDuration = totalElapsed - s.activeRun.pausedTime;
      const avgPace = distance > 0 ? activeDuration / 60 / distance : 0;
      const avgSpeed = activeDuration > 0 ? (distance / activeDuration) * 3600 : 0;

      let currentSpeed = 0;
      let currentPace = 0;
      if (route.length >= 3) {
        const recentPoints = route.slice(-5);
        let recentDist = 0;
        for (let i = 1; i < recentPoints.length; i++) {
          recentDist += haversine(
            recentPoints[i - 1].latitude, recentPoints[i - 1].longitude,
            recentPoints[i].latitude, recentPoints[i].longitude
          );
        }
        const recentTime = (recentPoints[recentPoints.length - 1].timestamp - recentPoints[0].timestamp) / 1000;
        if (recentTime > 0 && recentDist > 0) {
          currentSpeed = (recentDist / recentTime) * 3600;
          currentPace = recentTime / 60 / recentDist;
        }
      }

      const maxSpeed = Math.max(s.activeRun.maxSpeed, currentSpeed);

      // Auto-pause detection
      let isAutoPaused = s.activeRun.isAutoPaused || false;
      if (s.runSettings.autoPause && currentSpeed < s.runSettings.autoPauseSpeed && route.length > 10) {
        isAutoPaused = true;
      } else if (currentSpeed >= s.runSettings.autoPauseSpeed + 0.5) {
        isAutoPaused = false;
      }

      // Calories based on activity type
      const weight = s.profile.currentWeight || 70;
      const metMultiplier = s.activeRun.activityType === 'bike' ? 0.5
        : s.activeRun.activityType === 'walk' ? 0.8
        : s.activeRun.activityType === 'hike' ? 1.2
        : 1.036;
      const calories = Math.round(distance * weight * metMultiplier);

      // Splits
      const splits = [...s.activeRun.splits];
      const currentKm = Math.floor(distance);
      const lastSplitKm = splits.length;
      if (currentKm > lastSplitKm && lastSplitKm < currentKm) {
        const splitDuration = activeDuration - splits.reduce((sum, sp) => sum + sp.duration, 0);
        splits.push({
          km: currentKm,
          pace: splitDuration / 60,
          duration: splitDuration,
          elevation: elevationGain,
        });
      }

      // Effort score (simple formula based on pace relative to activity)
      const effortScore = distance > 0 ? Math.min(10, Math.round((avgSpeed / 12) * 10)) : 0;

      return {
        activeRun: {
          ...s.activeRun, route, distance, duration: totalElapsed,
          activeDuration, avgPace, avgSpeed, maxSpeed, currentSpeed,
          currentPace, calories, elevationGain, elevationLoss, splits,
          isAutoPaused, effortScore,
        },
      };
    });
  },

  pauseRun: () => set((s) => {
    if (!s.activeRun) return s;
    return { activeRun: { ...s.activeRun, status: 'paused', lastPausedAt: Date.now() } };
  }),

  resumeRun: () => set((s) => {
    if (!s.activeRun || !s.activeRun.lastPausedAt) return s;
    const additionalPause = (Date.now() - s.activeRun.lastPausedAt) / 1000;
    return {
      activeRun: {
        ...s.activeRun,
        status: 'active',
        pausedTime: s.activeRun.pausedTime + additionalPause,
        lastPausedAt: undefined,
        isAutoPaused: false,
      },
    };
  }),

  completeRun: (perceivedEffort, notes) => {
    const { activeRun, shoes, runningPRs, runAchievements, runs } = get();
    if (!activeRun) return;
    let pausedTime = activeRun.pausedTime;
    if (activeRun.lastPausedAt) {
      pausedTime += (Date.now() - activeRun.lastPausedAt) / 1000;
    }
    const totalElapsed = (Date.now() - new Date(activeRun.startTime).getTime()) / 1000;
    const activeDuration = totalElapsed - pausedTime;
    const completed: RunSession = {
      ...activeRun,
      status: 'completed',
      endTime: new Date().toISOString(),
      duration: totalElapsed,
      activeDuration,
      pausedTime,
      avgPace: activeRun.distance > 0 ? activeDuration / 60 / activeRun.distance : 0,
      avgSpeed: activeDuration > 0 ? (activeRun.distance / activeDuration) * 3600 : 0,
      perceivedEffort,
      notes,
    };

    // Update shoe distance
    const updatedShoes = shoes.map((shoe) => {
      if (shoe.id === completed.shoeId) {
        return {
          ...shoe,
          totalDistance: shoe.totalDistance + completed.distance,
          totalRuns: shoe.totalRuns + 1,
        };
      }
      return shoe;
    });

    // Check running PRs
    const newPRs = [...runningPRs];
    if (completed.activityType === 'run' && completed.distance >= 1) {
      for (const prd of PR_DISTANCES) {
        if (completed.distance >= prd.km) {
          const time = prd.km * (activeDuration / completed.distance);
          const pace = time / 60 / prd.km;
          const existing = newPRs.find((p) => p.distance === prd.key);
          if (!existing || time < existing.time) {
            const pr: RunningPR = {
              distance: prd.key,
              distanceKm: prd.km,
              time,
              pace,
              date: completed.date,
              runId: completed.id,
            };
            if (existing) {
              newPRs[newPRs.indexOf(existing)] = pr;
            } else {
              newPRs.push(pr);
            }
          }
        }
      }
    }

    // Also track longest run PR
    const longestPR = newPRs.find((p) => p.distance === 'longest');
    if (!longestPR || completed.distance > longestPR.distanceKm) {
      const pr: RunningPR = {
        distance: 'longest',
        distanceKm: completed.distance,
        time: activeDuration,
        pace: completed.avgPace,
        date: completed.date,
        runId: completed.id,
      };
      if (longestPR) newPRs[newPRs.indexOf(longestPR)] = pr;
      else newPRs.push(pr);
    }

    // Update achievements
    const allRuns = [completed, ...runs];
    const totalDist = allRuns.reduce((s, r) => s + r.distance, 0);
    const totalRunCount = allRuns.length;
    const updatedAchievements = runAchievements.map((a) => {
      let progress = a.progress;
      let unlockedAt = a.unlockedAt;
      switch (a.id) {
        case 'first_run': progress = Math.min(1, totalRunCount); break;
        case 'run_5k': progress = Math.min(a.target, completed.distance); break;
        case 'run_10k': progress = Math.min(a.target, completed.distance); break;
        case 'half_marathon': progress = Math.min(a.target, completed.distance); break;
        case 'marathon': progress = Math.min(a.target, completed.distance); break;
        case 'total_50k': progress = Math.min(a.target, totalDist); break;
        case 'total_100k': progress = Math.min(a.target, totalDist); break;
        case 'total_500k': progress = Math.min(a.target, totalDist); break;
        case 'runs_10': progress = Math.min(a.target, totalRunCount); break;
        case 'runs_50': progress = Math.min(a.target, totalRunCount); break;
        case 'pace_sub6':
          if (completed.splits.some((sp) => sp.pace < 6)) progress = 1;
          break;
        case 'pace_sub5':
          if (completed.splits.some((sp) => sp.pace < 5)) progress = 1;
          break;
        case 'early_bird': {
          const hour = new Date(completed.startTime).getHours();
          if (hour < 7) progress = 1;
          break;
        }
        case 'night_owl': {
          const hour = new Date(completed.startTime).getHours();
          if (hour >= 21) progress = 1;
          break;
        }
      }
      if (progress >= a.target && !unlockedAt) {
        unlockedAt = new Date().toISOString();
      }
      return { ...a, progress, unlockedAt };
    });

    set((s) => ({
      runs: [completed, ...s.runs],
      activeRun: null,
      streak: updateStreak(s.streak, completed.date),
      shoes: updatedShoes,
      runningPRs: newPRs,
      runAchievements: updatedAchievements,
    }));
    get().saveData();
  },

  deleteRun: (id) => {
    set((s) => ({ runs: s.runs.filter((r) => r.id !== id) }));
    get().saveData();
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
      shoes: s.shoes.map((sh) => sh.id === id ? { ...sh, ...updates } : sh),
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

  removeMealEntry: (date, id) => {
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
    get().saveData();
  },

  addCustomFood: (food) => {
    set((s) => ({ customFoods: [...s.customFoods, food] }));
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
    set((s) => ({ measurements: s.measurements.filter((m) => m.id !== id) }));
    get().saveData();
  },

  addWaterEntry: (amount, date) => {
    const d = date || today();
    const entry: WaterEntry = { id: generateId(), amount, time: new Date().toISOString(), date: d };
    set((s) => ({
      waterLog: { ...s.waterLog, [d]: (s.waterLog[d] || 0) + amount },
      waterEntries: { ...s.waterEntries, [d]: [...(s.waterEntries[d] || []), entry] },
    }));
    get().saveData();
  },

  removeWaterEntry: (date, id) => {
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
    get().saveData();
  },

  joinChallenge: (challenge) => {
    set((s) => ({ challenges: [...s.challenges, { ...challenge, id: generateId() }] }));
    get().saveData();
  },

  updateChallengeProgress: () => {
    const { challenges, runs, workouts, waterLog, meals, streak } = get();
    const todayStr = today();
    const updated = challenges.map((c) => {
      if (c.completed) return c;
      let progress = 0;
      const start = new Date(c.startDate);
      const end = new Date(c.endDate);
      const now = new Date();
      if (now < start || now > end) return c;

      const relevantRuns = runs.filter((r) => r.date >= c.startDate && r.date <= c.endDate);
      const relevantWorkouts = workouts.filter((w) => w.date >= c.startDate && w.date <= c.endDate);

      switch (c.type) {
        case 'distance':
          progress = relevantRuns.reduce((s, r) => s + r.distance, 0);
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
          progress = streak.currentStreak;
          break;
      }
      const completed = progress >= c.target;
      return { ...c, progress, completed };
    });
    set({ challenges: updated });
    get().saveData();
  },

  setRestTimer: (seconds) => set({ restTimerSeconds: seconds }),
  setRestTimerActive: (active) => set({ restTimerActive: active }),

  loadData: async () => {
    try {
      const raw = await AsyncStorage.getItem('gofit_data');
      if (!raw) return;
      const data = JSON.parse(raw);
      set({
        isLoggedIn: data.isLoggedIn ?? false,
        authMode: data.authMode ?? null,
        profile: { ...defaultProfile, ...data.profile },
        workouts: data.workouts ?? [],
        templates: data.templates ?? [],
        runs: data.runs ?? [],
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
        runSettings: { ...DEFAULT_RUN_SETTINGS, ...(data.runSettings ?? {}) },
        runAchievements: mergeAchievements(DEFAULT_ACHIEVEMENTS, data.runAchievements),
        intervalWorkouts: data.intervalWorkouts ?? [],
        challenges: data.challenges ?? [],
        waterEntries: data.waterEntries ?? {},
      });
    } catch {
      // first launch
    }
  },

  saveData: async () => {
    try {
      const s = get();
      await AsyncStorage.setItem('gofit_data', JSON.stringify({
        isLoggedIn: s.isLoggedIn,
        authMode: s.authMode,
        profile: s.profile,
        workouts: s.workouts,
        templates: s.templates,
        runs: s.runs,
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
      }));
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

function updateStreak(streak: DayStreak, activityDate: string): DayStreak {
  const todayStr = today();
  const yesterday = format(new Date(Date.now() - 86400000), 'yyyy-MM-dd');
  let current = streak.currentStreak;
  if (streak.lastActivityDate === todayStr) {
    // already tracked today
  } else if (streak.lastActivityDate === yesterday || streak.lastActivityDate === '') {
    current += 1;
  } else {
    current = 1;
  }
  const longest = Math.max(current, streak.longestStreak);
  const dayOfWeek = new Date().getDay();
  const now = new Date();
  const lastDate = streak.lastActivityDate ? new Date(streak.lastActivityDate) : null;
  const isSameWeek = lastDate
    ? (() => {
        const diff = now.getTime() - lastDate.getTime();
        const daysDiff = diff / 86400000;
        return daysDiff < 7 && now.getDay() >= lastDate.getDay();
      })()
    : false;
  const week = isSameWeek ? [...streak.weekActivity] : [false, false, false, false, false, false, false];
  week[dayOfWeek] = true;
  return { currentStreak: current, longestStreak: longest, lastActivityDate: activityDate, weekActivity: week };
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
