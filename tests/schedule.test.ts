import { describe, expect, it } from 'vitest';
import { commonFoods } from '../src/data/foods';
import { parseDay } from '../src/lib/dates';
import { History, learnHabits, planReminders } from '../src/lib/schedule';
import { MealType } from '../src/lib/types';
import { ago, pastRun, TODAY } from './helpers';

const at = (day: string, minute: number) => { const d = parseDay(day); d.setMinutes(minute); return d.toISOString(); };
const meal = (day: string, mealType: MealType, minute: number, loggedOn = day) =>
  ({ id: `${day}${mealType}`, foodItem: commonFoods[0], servings: 1, mealType, date: day, time: at(loggedOn, minute) });

function history(days: number, lunchAt: (i: number) => number): History {
  const meals: History['meals'] = {};
  for (let i = 1; i <= days; i++) meals[ago(i)] = [meal(ago(i), 'lunch', lunchAt(i))];
  return { meals, waterEntries: {}, runs: [], workouts: [] };
}
const prefs = { meals: true, water: true, training: true, quietFrom: 22 * 60, quietTo: 7 * 60 };

describe('learning a routine', () => {
  it('says nothing during the first two weeks', () => {
    expect(learnHabits(history(13, () => 13 * 60), TODAY, ago(13))).toEqual([]);
  });
  it('finds a steady lunch time despite a few odd days', () => {
    const lunch = learnHabits(history(20, (i) => (i % 7 === 0 ? 17 * 60 : 13 * 60 + (i % 3) * 10)), TODAY, ago(20)).find((h) => h.kind === 'lunch' && h.days.includes(2))!;
    expect(Math.abs(lunch.minute - (13 * 60 + 10))).toBeLessThanOrEqual(10);
  });
  it('ignores times that are all over the place', () => {
    expect(learnHabits(history(20, (i) => ((i * 317) % 900) + 400), TODAY, ago(20))).toEqual([]);
  });
  it('ignores meals filled in a day later', () => {
    const h = history(20, () => 13 * 60);
    for (const d of Object.keys(h.meals)) h.meals[d] = [meal(d, 'lunch', 9 * 60, TODAY)];
    expect(learnHabits(h, TODAY, ago(20))).toEqual([]);
  });
  it('learns a weekly run on its own weekday', () => {
    const runs = [7, 14, 21].map((d) => ({ ...pastRun(d, 5), startTime: at(ago(d), 6 * 60 + 30) }));
    const habits = learnHabits({ meals: {}, waterEntries: {}, workouts: [], runs }, TODAY, ago(25));
    expect(habits).toEqual([{ kind: 'run', days: [2], minute: 390, seen: 3 }]);
  });
});

describe('planning reminders', () => {
  const h = history(20, () => 13 * 60);
  const habits = learnHabits(h, TODAY, ago(20));
  const noon = new Date(at(TODAY, 12 * 60));
  it('covers the coming week', () => {
    const plan = planReminders(habits, h, prefs, noon);
    expect(plan).toHaveLength(7);
    expect(plan[0].at.getHours()).toBe(13);
  });
  it('skips today once the meal is logged', () => {
    const logged = { ...h, meals: { ...h.meals, [TODAY]: [meal(TODAY, 'lunch', 11 * 60)] } };
    expect(planReminders(habits, logged, prefs, noon)).toHaveLength(6);
  });
  it('respects switches and quiet hours', () => {
    expect(planReminders(habits, h, { ...prefs, meals: false }, noon)).toEqual([]);
    expect(planReminders([{ kind: 'dinner', days: [0, 1, 2, 3, 4, 5, 6], minute: 23 * 60, seen: 9 }], h, prefs, noon)).toEqual([]);
  });
});
