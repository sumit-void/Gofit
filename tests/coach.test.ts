import { describe, expect, it } from 'vitest';
import { adviseFood, adviseLift, adviseRun, fitsDiet, measuredBurn, planFood, planToday } from '../src/lib/coach';
import { commonFoods } from '../src/data/foods';
import { MealEntry, UserProfile } from '../src/lib/types';
import { ago, pastRun, pastWorkout, TODAY } from './helpers';

const person: UserProfile = {
  name: 'Sam', currentWeight: 72, height: 175, age: 25, gender: 'male', activityLevel: 'light', goal: 'lose',
  calorieTarget: 2000, proteinTarget: 115, carbTarget: 200, fatTarget: 60, waterTarget: 3000, unit: 'metric',
};

describe('run coach', () => {
  it('moves a repeated weekly 5 km up by about 10%', () => {
    const { best, tip } = adviseRun([7, 14, 21, 28].map((d) => pastRun(d, 5)), TODAY);
    expect(best).toMatchObject({ kind: 'longer', km: 5.5, stretchKm: 6 });
    expect(tip).toBeDefined();
  });
  it('works on speed after a longer run', () => {
    expect(adviseRun([pastRun(7, 5.5), pastRun(14, 5), pastRun(21, 5)], TODAY).best.kind).toBe('faster');
  });
  it('backs off after a very hard run', () => {
    expect(adviseRun([pastRun(2, 5, 6, 9), pastRun(9, 5)], TODAY).best.kind).toBe('easy');
  });
  it('shortens the first run after a long break', () => {
    expect(adviseRun([pastRun(50, 5), pastRun(57, 5)], TODAY).best).toMatchObject({ kind: 'comeback', km: 3 });
  });
});

describe('lift coach', () => {
  it('moves off a weight that has been comfortable for weeks', () => {
    const history = [3, 7, 10, 14].map((d) => pastWorkout(d, 'db_bench', 10, [10, 10, 9]));
    expect(adviseLift('db_bench', history, TODAY)).toMatchObject({ move: 'up', weight: 12, reps: 8 });
  });
  it('adds weight at the top of the rep range', () => {
    expect(adviseLift('bench_press', [pastWorkout(3, 'bench_press', 60, [12, 12, 12])], TODAY)).toMatchObject({ move: 'up', weight: 62.5 });
  });
  it('repeats after one miss and drops after two', () => {
    const miss = pastWorkout(3, 'bench_press', 60, [8, 7, 5]);
    expect(adviseLift('bench_press', [miss], TODAY).move).toBe('repeat');
    expect(adviseLift('bench_press', [miss, pastWorkout(7, 'bench_press', 60, [7, 6, 5])], TODAY)).toMatchObject({ move: 'lighter', weight: 55 });
  });
  it('starts beginners light', () => {
    expect(adviseLift('bench_press', [], TODAY, { weight: 60, reps: 8, sets: 4, beginner: true }).weight).toBeLessThan(30);
  });
});

describe('food coach', () => {
  it('sets a gentle deficit', () => {
    const plan = planFood(person, {}, [], TODAY)!;
    expect(plan.calorieTarget).toBeGreaterThan(1500);
    expect(plan.calorieTarget).toBeLessThan(2100);
  });
  it('never cuts calories for minors or underweight people', () => {
    const minor = planFood({ ...person, age: 16 }, {}, [], TODAY)!;
    expect(minor.calorieTarget).toBe(planFood({ ...person, age: 16, goal: 'fit' }, {}, [], TODAY)!.calorieTarget);
    const thin = { ...person, currentWeight: 50 };
    expect(planFood(thin, {}, [], TODAY)!.calorieTarget).toBe(planFood({ ...thin, goal: 'fit' }, {}, [], TODAY)!.calorieTarget);
  });
  it('learns real burn from food and weight', () => {
    const meals: Record<string, MealEntry[]> = {};
    for (let i = 1; i <= 21; i++) meals[ago(i)] = [{ id: `${i}`, servings: 1, mealType: 'lunch', date: ago(i), time: '', foodItem: { ...commonFoods[0], calories: 2300 } }];
    const weights = Array.from({ length: 8 }, (_, i) => ({ id: `${i}`, date: ago(i * 3), weight: 72 + i * 3 * 0.02 }));
    expect(measuredBurn(meals, weights, TODAY)).toBeCloseTo(2454, 0);
  });
  it('only suggests vegetarian food to vegetarians', () => {
    for (const hour of [9, 14, 20]) {
      const { food } = adviseFood({ ...person, diet: 'veg' }, { kcal: 900, protein: 40 }, commonFoods, hour);
      expect(food && fitsDiet(food, 'veg')).toBe(true);
    }
    expect(commonFoods.filter((f) => fitsDiet(f, 'veg')).some((f) => /chicken|mutton|fish|prawn/i.test(f.name))).toBe(false);
  });
});

it('rests once the weekly goal is met', () => {
  expect(planToday({ ...person, trainingDays: 1 }, [pastRun(1, 5)], [], [], TODAY).type).toBe('rest');
});
