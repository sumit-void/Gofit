import { describe, expect, it } from 'vitest';
import { mergeData } from '../src/lib/merge';
import type { BackupData } from '../src/lib/store';
import { ago, pastRun, pastWorkout, TODAY } from './helpers';

const phone = (over: object): BackupData => ({
  changedAt: 0, deleted: {}, runs: [], workouts: [], meals: {}, waterLog: {}, waterEntries: {}, measurements: [], templates: [],
  customFoods: [], shoes: [], runGoals: [], intervalWorkouts: [], challenges: [], favoriteFoods: [], steps: {}, ...over,
}) as unknown as BackupData;
const water = (id: string, amount: number) => ({ id, amount, time: '', date: TODAY });
const day = (steps: number) => ({ steps, meters: 0, kcal: 0, hours: [], hourMeters: [] });

describe('merging two phones', () => {
  it('keeps everything logged on either phone', () => {
    const m = mergeData(phone({ changedAt: 2, runs: [pastRun(1, 5)] }), phone({ changedAt: 1, runs: [pastRun(3, 4)], workouts: [pastWorkout(2, 'squat', 80, [5])] }));
    expect(m.runs.map((r) => r.id)).toEqual(['r1', 'r3']);
    expect(m.workouts).toHaveLength(1);
  });
  it('does not bring back something deleted', () => {
    const m = mergeData(phone({ changedAt: 2, deleted: { r3: 1 } }), phone({ changedAt: 1, runs: [pastRun(3, 4)] }));
    expect(m.runs).toEqual([]);
  });
  it('restores everything on an empty new phone', () => {
    const old = phone({ changedAt: 5, runs: [pastRun(1, 5)], meals: { [ago(1)]: [{ id: 'm' }] }, profile: { name: 'Sam', goal: 'muscle' } });
    const m = mergeData(phone({ changedAt: 0, profile: { name: 'Athlete' } }), old);
    expect(m).toMatchObject({ profile: { name: 'Sam', goal: 'muscle' } });
    expect(m.meals[ago(1)]).toHaveLength(1);
  });
  it('adds up water from both without double counting', () => {
    const m = mergeData(
      phone({ changedAt: 2, waterEntries: { [TODAY]: [water('a', 250), water('b', 500)] }, waterLog: { [TODAY]: 750 } }),
      phone({ changedAt: 1, waterEntries: { [TODAY]: [water('a', 250), water('c', 150)] }, waterLog: { [TODAY]: 400 } }),
    );
    expect(m.waterLog[TODAY]).toBe(900);
  });
  it('keeps the higher step count and a route saved on only one side', () => {
    const route = [{ latitude: 1, longitude: 1, timestamp: 1 }];
    const m = mergeData(
      phone({ changedAt: 2, steps: { [TODAY]: day(3000) }, runs: [pastRun(1, 5)] }),
      phone({ changedAt: 1, steps: { [TODAY]: day(7000) }, runs: [{ ...pastRun(1, 5), route }] }),
    );
    expect(m.steps[TODAY].steps).toBe(7000);
    expect(m.runs[0].route).toHaveLength(1);
  });
  it('gives the same result either way round', () => {
    const a = phone({ changedAt: 2, runs: [pastRun(1, 5)], deleted: { x: 1 } });
    const b = phone({ changedAt: 1, runs: [pastRun(2, 5)] });
    expect(mergeData(a, b)).toEqual(mergeData(b, a));
  });
});
