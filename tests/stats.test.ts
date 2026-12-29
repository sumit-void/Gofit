import { expect, it } from 'vitest';
import { formatPace, parseNum } from '../src/lib/calculators';
import { relativeDay, weekStartKey } from '../src/lib/dates';
import { computeRunningPRs, computeStreak } from '../src/lib/stats';
import { ago, pastRun, TODAY } from './helpers';

it('keeps a streak alive until the day is over', () => {
  expect(computeStreak([ago(1), ago(2), ago(3)], TODAY).currentStreak).toBe(3);
  expect(computeStreak([ago(2), ago(3)], TODAY)).toMatchObject({ currentStreak: 0, longestStreak: 2 });
});
it('marks only this week on the week view', () => {
  expect(computeStreak([ago(1), ago(4)], TODAY).weekActivity).toEqual([true, false, false, false, false, false, false]);
});
it('does not count bike rides as running records', () => {
  expect(computeRunningPRs([{ ...pastRun(1, 20, 2), activityType: 'bike' }])).toEqual([]);
});
it('formats pace and reads decimal commas', () => {
  expect(formatPace(5.9999)).toBe('6:00');
  expect(parseNum('62,5')).toBe(62.5);
  expect(parseNum('abc')).toBe(0);
});
it('uses local calendar days', () => {
  expect(relativeDay(ago(1), TODAY)).toBe('Yesterday');
  expect(weekStartKey(TODAY)).toBe('2026-12-28');
});
