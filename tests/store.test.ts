import { beforeEach, describe, expect, it, vi } from 'vitest';
import { disk, stats } from './mocks/asyncStorage';

const meal = (name: string, date = '2026-12-29') => ({
  foodItem: { id: name, name, servingSize: 100, servingUnit: 'g', calories: 100, protein: 5, carbs: 10, fat: 2 },
  servings: 1, mealType: 'lunch' as const, date, time: `${date}T07:00:00.000Z`,
});

/** A fresh copy of the app's state, as after killing and reopening the app. */
async function open() {
  vi.resetModules();
  const { useStore, ensureLoaded } = await import('../src/lib/store');
  await ensureLoaded();
  return { get: useStore.getState, set: useStore.setState };
}

/** Records a run through the same calls the GPS and the buttons make. */
function record(app: Awaited<ReturnType<typeof open>>, minutes: number, mps = 3) {
  const from = Date.now();
  app.get().startRun('easy', 'run');
  for (let s = 1; s <= minutes * 60; s++) {
    vi.setSystemTime(from + s * 1000);
    app.get().ingestFix({ latitude: 12.97 + (s * mps) / 111195, longitude: 77.59, timestamp: from + s * 1000, accuracy: 8, speed: mps });
  }
}

beforeEach(() => {
  disk.clear();
  Object.assign(stats, { writes: [], bytes: 0, failWrites: false });
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-29T07:00:00Z'));
});

describe('everything you log is still there after a restart', () => {
  it('keeps meals, water, weight, templates, settings and goals', async () => {
    const app = await open();
    app.get().login();
    app.get().updateProfile({ name: 'Asha', currentWeight: 61 });
    app.get().addMealEntry(meal('Poha'));
    app.get().addMeals([meal('Dal'), meal('Idli', '2026-11-02')]);
    app.get().addWater(250);
    app.get().addWater(500, '2026-11-02');
    app.get().addMeasurement({ date: '2026-12-29', weight: 61 });
    app.get().addShoe({ name: 'Daily', brand: 'X', isDefault: true } as never);
    app.get().addRunGoal({ type: 'weekly', metric: 'distance', target: 20, isActive: true } as never);
    app.get().saveTemplate({ id: 't1', name: 'Mine', exercises: [], color: '#fff' } as never);
    app.get().updateRunSettings({ audioCues: true });
    app.get().updatePrefs({ stepGoal: 9000 });
    app.get().toggleFavoriteFood('poha');
    await app.get().flush();

    const s = (await open()).get();
    expect(s.isLoggedIn).toBe(true);
    expect(s.profile).toMatchObject({ name: 'Asha', currentWeight: 61, calorieTarget: 2200 });
    expect(s.meals['2026-12-29'].map((m) => m.foodItem.name)).toEqual(['Poha', 'Dal']);
    expect(s.meals['2026-11-02'][0].foodItem.name).toBe('Idli');
    expect(s.waterLog).toEqual({ '2026-12-29': 250, '2026-11-02': 500 });
    expect(s.waterEntries['2026-11-02']).toHaveLength(1);
    expect([s.measurements.length, s.shoes.length, s.runGoals.length, s.templates.length]).toEqual([1, 1, 1, 1]);
    expect(s.runSettings.audioCues).toBe(true);
    expect(s.prefs.stepGoal).toBe(9000);
    expect(s.favoriteFoods).toEqual(['poha']);
  });

  it('keeps an unfinished workout', async () => {
    const app = await open();
    app.get().startWorkout('Push');
    app.get().addExerciseToWorkout({ id: 'e1', exerciseId: 'bench_press', exerciseName: 'Bench', sets: [{ id: 's1', weight: 40, reps: 8, completed: false }] });
    app.get().updateSet(0, 0, { completed: true });
    app.get().addSet(0);
    await app.get().flush();
    const w = (await open()).get().activeWorkout!;
    expect(w.exercises[0].sets.map((x) => [x.weight, x.completed])).toEqual([[40, true], [40, false]]);
  });
});

describe('gym', () => {
  it('saves only finished sets, and reports a record', async () => {
    const app = await open();
    const lift = (weight: number) => {
      app.get().startWorkout('Push');
      app.get().addExerciseToWorkout({ id: 'e', exerciseId: 'bench_press', exerciseName: 'Bench', sets: [
        { id: 'a', weight, reps: 5, completed: true }, { id: 'b', weight: 200, reps: 5, completed: false },
      ] });
      return app.get().completeWorkout()!;
    };
    expect(lift(50).prs).toEqual(['Bench: 50kg × 5']);
    expect(lift(45).prs).toEqual([]);
    expect(app.get().workouts).toHaveLength(2);
    expect(app.get().workouts[0].exercises[0].sets).toHaveLength(1);
    expect(app.get().personalRecords[0].weight).toBe(50);
  });
  it('removes sets and exercises by position', async () => {
    const app = await open();
    app.get().startWorkout('Pull');
    for (const id of ['a', 'b']) app.get().addExerciseToWorkout({ id, exerciseId: id, exerciseName: id, sets: [] });
    app.get().addSet(0); app.get().addSet(0); app.get().removeSet(0, 0); app.get().removeExercise(1);
    expect(app.get().activeWorkout!.exercises.map((e) => [e.id, e.sets.length])).toEqual([['a', 1]]);
    app.get().cancelWorkout();
    expect(app.get().activeWorkout).toBeNull();
  });
});

describe('runs', () => {
  it('records, pauses, finishes, counts shoes and badges, and keeps the route', async () => {
    const app = await open();
    app.get().addShoe({ name: 'Daily', brand: 'X', isDefault: true } as never);
    record(app, 10);
    app.get().pauseRun();
    vi.setSystemTime(Date.now() + 300000);
    app.get().completeRun({ title: 'Lake loop' });
    const [run] = app.get().runs;
    expect(run).toMatchObject({ status: 'completed', title: 'Lake loop', runType: 'easy' });
    expect(run.distance).toBeCloseTo(1.8, 1);
    expect(run.activeDuration).toBeCloseTo(600, -1);
    expect(run.splits.map((s) => s.km)).toEqual([1, 2]);
    expect(run).not.toHaveProperty('needsAnchor');
    expect(app.get().shoes[0]).toMatchObject({ totalRuns: 1 });
    expect(app.get().shoes[0].totalDistance).toBeCloseTo(run.distance, 5);
    expect(app.get().lastRunResult!.badges.map((b) => b.id)).toContain('first_run');
    await app.get().flush();

    const again = await open();
    await vi.waitFor(() => expect(again.get().runs[0].route.length).toBeGreaterThan(5));
    again.get().deleteRun(run.id);
    expect(again.get().runs).toEqual([]);
    expect(again.get().shoes[0].totalRuns).toBe(0);
    expect([...disk.keys()].filter((k) => k.includes(run.id))).toEqual([]);
  });

  it('a run survives the app being killed, paused where it stopped', async () => {
    const app = await open();
    record(app, 5);
    await Promise.resolve();
    const before = app.get().activeRun!;
    vi.setSystemTime(Date.now() + 3600000);
    const again = await open();
    const run = again.get().activeRun!;
    expect(run.status).toBe('paused');
    expect(run.distance).toBeGreaterThan(before.distance - 0.05);
    expect(run.route.length).toBeGreaterThan(50);
    again.get().resumeRun();
    expect(again.get().activeRun!.pausedTime).toBeGreaterThan(3500);
    again.get().completeRun();
    expect(again.get().runs[0].activeDuration).toBeLessThan(320);
    expect((await open()).get().activeRun).toBeNull();
  });
});

describe('deleting', () => {
  it('remembers what was removed, so another phone can\'t bring it back', async () => {
    const app = await open();
    app.get().addMealEntry(meal('Vada'));
    app.get().addWater(300);
    const id = app.get().meals['2026-12-29'][0].id;
    const drink = app.get().waterEntries['2026-12-29'][0].id;
    app.get().removeMealEntry('2026-12-29', id);
    app.get().removeWaterEntry('2026-12-29', drink);
    expect(Object.keys(app.get().deleted).sort()).toEqual([id, drink].sort());
    expect(app.get().waterLog['2026-12-29']).toBe(0);
  });
});
