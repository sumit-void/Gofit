import { describe, expect, it } from 'vitest';
import { coachWords, planNudges, readDiscipline, weekReview } from '../src/lib/discipline';
import { Commitment } from '../src/lib/types';
import { ago, TODAY } from './helpers';

// TODAY is a Tuesday. Promise: Tuesday, Thursday, Saturday at 6:30 pm.
const c: Commitment = { days: [2, 4, 6], minute: 18 * 60 + 30, style: 'kind', since: ago(28) };
const did = (...days: number[]) => days.map((d) => ({ date: ago(d), seconds: 1800 }));
const all = did(3, 5, 7, 10, 12, 14, 17, 19, 21, 24, 26, 28);
const quiet = { from: 22 * 60, to: 7 * 60 };
const noon = new Date(2026, 11, 29, 12);

describe('keeping promises', () => {
  it('counts promised days in a row and ignores rest days', () => {
    expect(readDiscipline(c, all, TODAY)).toMatchObject({ today: 'today', inARow: 12, missedLast: false });
  });
  it('resets after a miss but remembers the best row', () => {
    expect(readDiscipline(c, all.filter((a) => a.date !== ago(3)), TODAY)).toMatchObject({ inARow: 0, bestRow: 11, missesInARow: 1 });
  });
  it('accepts ten minutes and rejects two', () => {
    expect(readDiscipline(c, [{ date: TODAY, seconds: 600 }], TODAY).today).toBe('kept');
    expect(readDiscipline(c, [{ date: TODAY, seconds: 120 }], TODAY).today).toBe('today');
  });
  it('does not punish illness', () => {
    const sick = { ...c, pausedFrom: ago(6), pausedUntil: ago(-3) };
    expect(readDiscipline(sick, did(7, 10, 12), TODAY)).toMatchObject({ today: 'excused', inARow: 3, missesInARow: 0 });
    expect(planNudges(sick, [], 'Sam', quiet, noon).filter((n) => n.id.includes(TODAY))).toEqual([]);
  });
  it('keeps the row when a session is moved and done', () => {
    const moved = { ...c, moved: { [ago(3)]: ago(2) } };
    expect(readDiscipline(moved, [...did(2), ...did(5, 7)], TODAY).inARow).toBe(3);
    expect(readDiscipline(moved, did(5, 7), TODAY).missedLast).toBe(true);
  });
  it('never judges days before the promise was made', () => {
    expect(readDiscipline({ ...c, since: TODAY }, [], TODAY)).toMatchObject({ promised: 0, missesInARow: 0 });
  });
});

describe('what the coach says', () => {
  const words = (over: Partial<Commitment>, list: typeof all, minute = 600) => {
    const x = { ...c, ...over };
    return coachWords(x, readDiscipline(x, list, TODAY), 'Sam', TODAY, minute);
  };
  it('uses the current row', () => { expect(words({}, all).title).toBe('Make it 13 in a row'); });
  it('says not to miss twice after one miss', () => { expect(words({}, all.filter((a) => a.date !== ago(3))).title).toBe('Don\'t miss twice'); });
  it('lowers the bar after three misses instead of scolding', () => {
    expect(words({ style: 'strict' }, did(12)).title).toBe('Let\'s make a promise you can keep');
    expect(planNudges(c, did(12), 'Sam', quiet, noon)).toEqual([]);
  });
  it('offers the short version late in the day', () => { expect(words({}, all, 20 * 60).body).toContain('Ten minutes'); });
  it('changes tone with the chosen style', () => { expect(words({ style: 'strict' }, all, 20 * 60).body).not.toBe(words({}, all, 20 * 60).body); });
});

describe('nudges', () => {
  const plan = planNudges(c, all, 'Sam', quiet, noon);
  it('comes before and after the promised time', () => {
    const today = plan.filter((n) => n.id.endsWith(TODAY));
    expect(today.map((n) => `${n.at.getHours()}:${n.at.getMinutes()}`)).toEqual(['18:0', '19:45']);
  });
  it('goes quiet once the session is done', () => {
    expect(planNudges(c, [...all, ...did(0)], 'Sam', quiet, noon).filter((n) => n.id.endsWith(TODAY))).toEqual([]);
  });
  it('never sends more than two a day', () => {
    const per = new Map<string, number>();
    planNudges(c, all.filter((a) => a.date !== ago(3)), 'Sam', quiet, new Date(2026, 11, 29, 8)).forEach((n) => per.set(n.at.toDateString(), (per.get(n.at.toDateString()) ?? 0) + 1));
    expect(Math.max(...per.values())).toBeLessThanOrEqual(2);
  });
  it('respects quiet hours', () => {
    expect(planNudges({ ...c, minute: 21 * 60 + 30 }, all, 'Sam', quiet, noon).some((n) => n.at.getHours() >= 22)).toBe(false);
  });
});

it('sums up the week', () => {
  expect(weekReview(readDiscipline(c, all, TODAY))).toBe('3 sessions ahead this week.');
});
