import { computeAchievements, computeGymPRs, computeRunningPRs, computeStreak } from '../stats';
import { generateId, removeFrom, today } from './helpers';
import type { AppState, GetState, SetState } from './types';

/** The person, their measurements and preferences, and everything worked out from their history. */
export const profileActions = (set: SetState, get: GetState) => ({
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

  updatePrefs: (updates) => {
    set((s) => ({ prefs: { ...s.prefs, ...updates } }));
    get().saveData();
  },

  addMeasurement: (measurement) => {
    set((s) => ({
      measurements: [{ ...measurement, id: generateId() }, ...s.measurements],
    }));
    get().saveData();
  },
  deleteMeasurement: (id) => removeFrom(set, get, 'measurements', id),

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
} satisfies Partial<AppState>);
