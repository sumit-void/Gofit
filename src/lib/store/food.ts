import type { WaterEntry } from '../types';
import { forget, generateId, today } from './helpers';
import type { AppState, GetState, SetState } from './types';

export const foodActions = (set: SetState, get: GetState) => ({
  addMealEntry: (entry) => { get().addMeals([entry]); },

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
    forget(set, get, id);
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

  removeWaterEntry: (date, id) => {
    forget(set, get, id);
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
} satisfies Partial<AppState>);
