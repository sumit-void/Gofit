import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Workout, WorkoutTemplate, RunSession, MealEntry, FoodItem,
  BodyMeasurement, UserProfile, PersonalRecord, Achievement, DayStreak,
  MealType, WorkoutExercise, WorkoutSet, RunType, RoutePoint, RunSplit,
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

  startRun: (runType?: RunType) => void;
  updateRunPosition: (lat: number, lng: number, altitude?: number, speed?: number) => void;
  pauseRun: () => void;
  resumeRun: () => void;
  completeRun: () => void;
  deleteRun: (id: string) => void;

  addMealEntry: (entry: Omit<MealEntry, 'id'>) => void;
  removeMealEntry: (date: string, id: string) => void;
  addWater: (ml: number, date?: string) => void;
  addCustomFood: (food: FoodItem) => void;
  toggleFavoriteFood: (foodId: string) => void;

  addMeasurement: (measurement: Omit<BodyMeasurement, 'id'>) => void;
  deleteMeasurement: (id: string) => void;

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

  login: (mode) => {
    set({ isLoggedIn: true, authMode: mode });
    get().saveData();
  },
  logout: () => set({ isLoggedIn: false, authMode: null }),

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

  startRun: (runType = 'easy') => {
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
        elevationGain: 0,
        pausedTime: 0,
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

      if (route.length >= 2) {
        const prev = route[route.length - 2];
        const segDist = haversine(prev.latitude, prev.longitude, lat, lng);
        if (segDist < 0.5) {
          distance += segDist;
        }
        if (altitude !== undefined && prev.altitude !== undefined && altitude > prev.altitude) {
          elevationGain += altitude - prev.altitude;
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
      const weight = s.profile.currentWeight || 70;
      const calories = Math.round(distance * weight * 1.036);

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

      return {
        activeRun: {
          ...s.activeRun, route, distance, duration: totalElapsed,
          activeDuration, avgPace, avgSpeed, maxSpeed, currentSpeed,
          currentPace, calories, elevationGain, splits,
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
      },
    };
  }),

  completeRun: () => {
    const { activeRun } = get();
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
    };
    set((s) => ({
      runs: [completed, ...s.runs],
      activeRun: null,
      streak: updateStreak(s.streak, completed.date),
    }));
    get().saveData();
  },

  deleteRun: (id) => {
    set((s) => ({ runs: s.runs.filter((r) => r.id !== id) }));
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
    set((s) => ({
      waterLog: { ...s.waterLog, [d]: (s.waterLog[d] || 0) + ml },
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
      }));
    } catch {
      // storage full
    }
  },
}));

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
  const week = [...streak.weekActivity];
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
