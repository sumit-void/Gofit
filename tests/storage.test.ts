import { beforeEach, describe, expect, it, vi } from 'vitest';
import { packRoute } from '../src/lib/runEngine';
import { cleanBackup } from '../src/lib/store/cleanBackup';
import { ago, liveRun, pastRun, pastWorkout, simulate, START, TODAY } from './helpers';
import { disk, ROW_LIMIT, stats } from './mocks/asyncStorage';

async function open() {
  vi.resetModules();
  const { useStore, ensureLoaded } = await import('../src/lib/store');
  await ensureLoaded();
  return { get: useStore.getState, set: useStore.setState };
}
const food = (i: number) => ({ id: `f${i}`, name: `Food number ${i}`, servingSize: 100, servingUnit: 'g', calories: 210, protein: 9, carbs: 30, fat: 6, fiber: 3, sugar: 2, category: 'Indian' });
const meal = (id: string, date: string) => ({ id, foodItem: food(1), servings: 1, mealType: 'lunch' as const, date, time: `${date}T07:00:00.000Z` });
const years = (n: number) => ({
  meals: Object.fromEntries(Array.from({ length: 365 * n }, (_, d) => [ago(d), Array.from({ length: 10 }, (_, i) => meal(`m${d}-${i}`, ago(d)))])),
  workouts: Array.from({ length: 200 * n }, (_, i) => pastWorkout(Math.floor(i * 1.8), 'bench_press', 60, [8, 8, 8, 8])).map((w, i) => ({ ...w, id: `w${i}` })),
});
const route = simulate(liveRun(), 600, () => 3).route;
const parts = () => [...disk.keys()].filter((k) => k.startsWith('gofit/2/')).sort();

beforeEach(() => {
  disk.clear();
  Object.assign(stats, { writes: [], bytes: 0, failWrites: false });
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(START);
});

describe('storage that lasts for years', () => {
  it('opens five years of heavy use, with every part far below the phone\'s 2 MB limit', async () => {
    const app = await open();
    app.set({ isLoggedIn: true, ...years(5) });
    await app.get().flush();
    expect(JSON.stringify(years(5)).length).toBeGreaterThan(ROW_LIMIT * 2);
    expect(Math.max(...[...disk.values()].map((v) => v.length))).toBeLessThan(ROW_LIMIT / 10);

    const again = await open();
    expect(Object.keys(again.get().meals)).toHaveLength(365 * 5);
    expect(again.get().workouts).toHaveLength(1000);
  });

  it('writes only this month when you log something today', async () => {
    const app = await open();
    app.set({ isLoggedIn: true, ...years(1), runs: [pastRun(1, 5), pastRun(40, 8)] });
    await app.get().flush();
    const again = await open();
    Object.assign(stats, { writes: [], bytes: 0 });
    again.get().addMealEntry(meal('x', TODAY));
    await again.get().flush();
    expect(stats.writes.sort()).toEqual(['gofit/2/core', `gofit/2/meals/${TODAY.slice(0, 7)}`]);
  });

  it('keeps a deleted month deleted', async () => {
    const app = await open();
    app.set({ isLoggedIn: true, meals: { '2026-03-01': [meal('a', '2026-03-01')] }, workouts: [pastWorkout(200, 'squat', 50, [5])] });
    await app.get().flush();
    app.get().removeMealEntry('2026-03-01', 'a');
    app.get().deleteWorkout('w200');
    await app.get().flush();
    const s = (await open()).get();
    expect(s.meals['2026-03-01'] ?? []).toEqual([]);
    expect(s.workouts).toEqual([]);
  });

  it('keeps the newest run first', async () => {
    const app = await open();
    app.set({ isLoggedIn: true, runs: [1, 20, 35, 70, 400].map((d) => pastRun(d, 5)) });
    await app.get().flush();
    expect((await open()).get().runs.map((r) => r.id)).toEqual(['r1', 'r20', 'r35', 'r70', 'r400']);
  });
});

describe('moving from version 1.5', () => {
  const old = () => JSON.stringify({
    isLoggedIn: true, authMode: 'guest', profile: { name: 'Sam', currentWeight: 72 }, runs: [{ ...pastRun(3, 5), route: [] }, { ...pastRun(50, 9), route }],
    workouts: [pastWorkout(2, 'squat', 80, [5])], meals: { [ago(1)]: [meal('m', ago(1))] }, waterLog: { [ago(1)]: 750 }, prefs: { stepGoal: 6000 },
  });
  it('carries everything over, and drops the old copy only after the new one was read back', async () => {
    disk.set('gofit_data', old());
    disk.set('gofit_route_r3', packRoute(route));
    const first = await open();
    expect(first.get()).toMatchObject({ isLoggedIn: true, profile: { name: 'Sam' }, waterLog: { [ago(1)]: 750 }, prefs: { stepGoal: 6000, widgetStyle: 'dark' } });
    await first.get().flush();
    expect(disk.has('gofit_data')).toBe(true);

    const second = await open();
    await Promise.resolve();
    expect(disk.has('gofit_data')).toBe(false);
    const s = second.get();
    expect([s.runs.length, s.workouts.length, s.meals[ago(1)].length, s.runningPRs.length > 0]).toEqual([2, 1, 1, true]);
    expect(s.runs.every((r) => r.route.length > 3)).toBe(true);
  });
  it('falls back to the old copy while the new one is unreadable', async () => {
    disk.set('gofit_data', old());
    await (await open()).get().flush();
    disk.set('gofit/2/core', '{"isLog');
    expect((await open()).get()).toMatchObject({ isLoggedIn: true, profile: { name: 'Sam' } });
    expect(disk.has('gofit_data')).toBe(true);
  });
  it('does not lose the old copy if the phone is full during the move', async () => {
    disk.set('gofit_data', old());
    stats.failWrites = true;
    const app = await open();
    await app.get().flush();
    expect(app.get().saveFailed).toBe(true);
    stats.failWrites = false;
    expect((await open()).get().profile.name).toBe('Sam');
  });
});

describe('when something goes wrong', () => {
  it('one damaged part costs only that month, and is put aside', async () => {
    const app = await open();
    app.set({ isLoggedIn: true, meals: { [TODAY]: [meal('a', TODAY)], '2026-03-01': [meal('b', '2026-03-01')] } });
    await app.get().flush();
    disk.set('gofit/2/meals/2026-03', '{"2026-03-01":[{"id"');
    const s = (await open()).get();
    expect(s.isLoggedIn).toBe(true);
    expect(Object.keys(s.meals)).toEqual([TODAY]);
    const copies = () => [...disk.keys()].filter((k) => k.startsWith('gofit_broken_')).length;
    expect(copies()).toBe(1);
    await open();
    expect(copies()).toBe(1);
  });
  it('tells you when the phone is full, and saves once there is room', async () => {
    const app = await open();
    stats.failWrites = true;
    app.get().addWater(250);
    await app.get().flush();
    expect(app.get().saveFailed).toBe(true);
    stats.failWrites = false;
    await app.get().flush();
    expect(app.get().saveFailed).toBe(false);
    expect(Object.values((await open()).get().waterLog)).toEqual([250]);
  });
  it('recovers a ten hour hike, which would not fit unpacked', async () => {
    const hike = simulate(liveRun({ activityType: 'hike' }), 36000, () => 1.3, { noiseM: 2 });
    const { saveActiveRun } = await import('../src/lib/store/storage');
    saveActiveRun(hike, hike);
    expect(JSON.stringify(hike).length * 2).toBeGreaterThan(ROW_LIMIT);
    expect(disk.get('gofit_active_run')!.length).toBeLessThan(ROW_LIMIT);
    const run = (await open()).get().activeRun!;
    expect(run.route).toHaveLength(hike.route.length);
    expect(run.distance).toBe(hike.distance);
  });
});

describe('routes', () => {
  it('opens with the newest routes, then reads the rest', async () => {
    const app = await open();
    const runs = Array.from({ length: 60 }, (_, i) => ({ ...pastRun(i + 1, 5), route: [] }));
    runs.forEach((r) => disk.set(`gofit_route_${r.id}`, packRoute(route)));
    app.set({ isLoggedIn: true, runs });
    await app.get().flush();
    const again = await open();
    expect(again.get().runs[0].route.length).toBe(route.length);
    const backup = await again.get().toBackup();
    expect(backup.data.runs.every((r) => r.route.length === route.length)).toBe(true);
    Object.assign(stats, { writes: [], bytes: 0 });
    await again.get().flush();
    expect(stats.writes).toEqual(['gofit/2/core']);
  });
});

describe('backups', () => {
  it('restores exactly what was backed up, and clears what was there', async () => {
    const app = await open();
    app.set({ isLoggedIn: true, runs: [{ ...pastRun(3, 5), route }], ...years(1), profile: { ...app.get().profile, name: 'Asha' } });
    const file = JSON.stringify(await app.get().toBackup());

    disk.clear();
    const other = await open();
    other.set({ isLoggedIn: true, runs: [pastRun(9, 3)], meals: { '2024-01-01': [meal('z', '2024-01-01')] } });
    disk.set('gofit_route_r9', packRoute(route));
    await other.get().flush();
    await other.get().restoreBackup(cleanBackup(JSON.parse(file))!);
    for (const s of [other.get(), (await open()).get()]) {
      expect(s.runs.map((r) => r.id)).toEqual(['r3']);
      expect(s.runs[0].route.length).toBeGreaterThan(3);
      expect(s.profile.name).toBe('Asha');
      expect(Object.keys(s.meals).filter((d) => s.meals[d].length)).toHaveLength(365);
      expect(s.workouts).toHaveLength(200);
    }
    expect(disk.has('gofit_route_r9')).toBe(false);
    expect(parts().length).toBeGreaterThan(10);
  });

  it('loses no field on the way through', async () => {
    const app = await open();
    app.get().login();
    app.get().updateProfile({
      name: 'Asha', email: 'a@example.com', age: 30, height: 160, currentWeight: 61, targetWeight: 58, gender: 'female', goal: 'lose', level: 'experienced', focus: 'both',
      trainingDays: 4, diet: 'egg', vegan: false, allergies: ['nuts'], coachReady: true, activityLevel: 'moderate',
      commitment: { days: [1, 3], minute: 420, why: 'Knee', style: 'strict', since: '2026-12-01', moved: { '2026-12-07': '2026-12-08' }, pausedFrom: '2026-12-20', pausedUntil: '2026-12-22' },
    });
    app.get().updatePrefs({ steps: true, islandSeen: true, widgetStyle: 'clear' });
    app.get().updateRunSettings({ audioCues: true, countdownSeconds: 10 });
    app.get().addMeals([{ ...meal('x', TODAY), foodItem: { ...food(1), brand: 'B', barcode: '123', contains: ['milk'], isCustom: true } }]);
    app.get().addWater(250);
    app.get().addCustomFood({ ...food(2), sodium: 4 });
    app.get().addMeasurement({ date: TODAY, weight: 61, bodyFat: 22, waist: 70 });
    app.get().addShoe({ name: 'Daily', brand: 'X', isDefault: true, maxDistance: 700 });
    app.get().addRunGoal({ type: 'weekly', metric: 'distance', target: 20, isActive: true });
    app.get().addIntervalWorkout({ name: '4x4', repeats: 4, warmupSeconds: 300, steps: [{ type: 'run', durationSeconds: 240, label: 'Fast' }] });
    app.get().joinChallenge({ title: '10K Week', description: 'd', icon: 'footsteps', type: 'distance', target: 10, progress: 2, unit: 'km', startDate: TODAY, endDate: TODAY, completed: false, color: '#fff' });
    app.get().saveTemplate({ id: 'custom_1', name: 'Mine', color: '#fff', icon: 'barbell', lastUsed: TODAY, exercises: [{ exerciseId: 'squat', exerciseName: 'Squat', defaultSets: 3, defaultReps: 5, defaultWeight: 60 }] });
    app.set({
      runs: [{ ...pastRun(2, 5, 6, 7), title: 'Lake', notes: 'Hot', shoeId: 's', goalKm: 5, goalPace: 6, intervals: [{ type: 'run', label: 'Fast', durationSeconds: 60 }], bestEfforts: { '1km': 340 }, splits: [{ km: 1, pace: 6, duration: 360 }], route: [] }],
      workouts: [{ ...pastWorkout(1, 'squat', 80, [5]), rating: 4, notes: 'Good' }],
      steps: { [TODAY]: { steps: 10, meters: 7, kcal: 1, hours: [0, 10], hourMeters: [0, 7] } },
    });
    app.get().refreshDerived();
    const before = (await app.get().toBackup()).data;
    const after = cleanBackup(JSON.parse(JSON.stringify(await app.get().toBackup())))!.data;
    const { personalRecords, runningPRs, streak, runAchievements, ...kept } = JSON.parse(JSON.stringify(before));
    expect(JSON.parse(JSON.stringify(after))).toMatchObject(kept);
    expect(after.runAchievements.filter((a) => a.unlockedAt).map((a) => a.id)).toEqual(runAchievements.filter((a: { unlockedAt?: string }) => a.unlockedAt).map((a: { id: string }) => a.id));
  });

  it('refuses files that are not backups', () => {
    for (const bad of [null, 1, 'x', [], {}, { app: 'gofit' }, { app: 'gofit', data: {} }, { app: 'other', data: { runs: [] } }]) expect(cleanBackup(bad)).toBeNull();
  });

  it('a hostile or damaged file can\'t break the app', async () => {
    const nasty = cleanBackup(JSON.parse(`{"app":"gofit","data":{
      "__proto__":{"polluted":true},"constructor":1,"isLoggedIn":"no","profile":{"name":7,"calorieTarget":"lots","diet":"rocks","commitment":{"days":"all"},"isAdmin":true},
      "runs":[null,5,{"id":"a"},{"id":"b","date":"2026-12-01","startTime":"never"},{"id":"c","date":"2026-12-01","startTime":"2026-12-01T01:00:00Z","distance":"far","route":[{"latitude":999,"longitude":1},{"latitude":12,"longitude":77}],"splits":[{}],"status":"active"}],
      "workouts":"none","meals":{"__proto__":[1],"2026-12-01":[{"id":"m","date":"2026-12-01","foodItem":null},{"id":"n","date":"2026-12-01","mealType":"brunch","foodItem":{"name":"Dal","calories":null}}],"junk":[1]},
      "waterLog":{"2026-12-01":"wet"},"steps":{"2026-12-01":null},"prefs":{"stepGoal":null,"quietFrom":"late"},"runSettings":[],"challenges":[{"id":"q","target":0}],"deleted":{"x":"y"},"measurements":[{}],"extra":{"big":1}}}`))!;
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
    expect(nasty.data.runs).toHaveLength(1);
    expect(nasty.data.runs[0]).toMatchObject({ id: 'c', distance: 0, status: 'completed', splits: [] });
    expect(nasty.data.runs[0].route).toHaveLength(1);
    expect(nasty.data.meals).toEqual({ '2026-12-01': [expect.objectContaining({ id: 'n', mealType: 'snack', foodItem: expect.objectContaining({ calories: 0 }) })] });
    expect(nasty.data.profile).toEqual({ name: 'Athlete', calorieTarget: 2200, proteinTarget: 150, carbTarget: 250, fatTarget: 70, waterTarget: 3000, unit: 'metric' });
    expect(nasty.data).not.toHaveProperty('extra');

    const app = await open();
    await app.get().restoreBackup(nasty);
    const s = (await open()).get();
    expect(s.runs).toHaveLength(1);
    expect(s.streak.weekActivity).toHaveLength(7);
    expect(s.prefs.stepGoal).toBe(8000);
  });
});
