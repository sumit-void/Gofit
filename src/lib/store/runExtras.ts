import type { Shoe } from '../types';
import { generateId, removeFrom, today } from './helpers';
import type { AppState, GetState, SetState } from './types';

/** Shoes, goals, interval sessions and run settings. */
export const runExtraActions = (set: SetState, get: GetState) => ({
  updateRunSettings: (updates) => {
    set((s) => ({ runSettings: { ...s.runSettings, ...updates } }));
    get().saveData();
  },

  addShoe: (shoe) => {
    const added: Shoe = { ...shoe, id: generateId(), totalDistance: 0, totalRuns: 0, addedDate: today() };
    set((s) => ({ shoes: [...(added.isDefault ? s.shoes.map((sh) => ({ ...sh, isDefault: false })) : s.shoes), added] }));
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
  deleteShoe: (id) => removeFrom(set, get, 'shoes', id),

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
  deleteRunGoal: (id) => removeFrom(set, get, 'runGoals', id),

  addIntervalWorkout: (workout) => {
    set((s) => ({
      intervalWorkouts: [...s.intervalWorkouts, { ...workout, id: generateId() }],
    }));
    get().saveData();
  },
  deleteIntervalWorkout: (id) => removeFrom(set, get, 'intervalWorkouts', id),
} satisfies Partial<AppState>);
