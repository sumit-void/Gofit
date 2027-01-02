import type { DayStreak, Prefs, RunAchievement, RunSettings, UserProfile } from '../types';
import type { AppState } from './types';

export const DEFAULT_RUN_SETTINGS: RunSettings = {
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

export const DEFAULT_ACHIEVEMENTS: RunAchievement[] = [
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

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Athlete',
  calorieTarget: 2200,
  proteinTarget: 150,
  carbTarget: 250,
  fatTarget: 70,
  waterTarget: 3000,
  unit: 'metric',
};

export const DEFAULT_STREAK: DayStreak = {
  currentStreak: 0,
  longestStreak: 0,
  lastActivityDate: '',
  weekActivity: [false, false, false, false, false, false, false],
};

type Values = { [K in keyof AppState as AppState[K] extends (...args: never[]) => unknown ? never : K]: AppState[K] };

export const INITIAL: Values = {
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
  profile: DEFAULT_PROFILE,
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
  streak: DEFAULT_STREAK,
  favoriteFoods: [],
  restTimerSeconds: 90,
  restEndsAt: null,
  steps: {},
  prefs: DEFAULT_PREFS,
  deleted: {},
  changedAt: 0,
  saveFailed: false,
  shoes: [],
  runningPRs: [],
  runGoals: [],
  runSettings: DEFAULT_RUN_SETTINGS,
  runAchievements: DEFAULT_ACHIEVEMENTS,
  intervalWorkouts: [],
  challenges: [],
  waterEntries: {},
};
