import { parseDay, dayKey, shiftDay, weekStartKey } from './dates';
import type { Reminder } from './schedule';
import { clockText, isQuiet } from './schedule';
import { Commitment, RunSession, Workout } from './types';

export type DayState = 'kept' | 'missed' | 'today' | 'ahead' | 'off' | 'excused' | 'moved';

export interface Activity { date: string; seconds: number }

/** Ten minutes counts. Showing up on a bad day is the habit worth protecting. */
export const MIN_SECONDS = 9 * 60;

export function activities(runs: RunSession[], workouts: Workout[]): Activity[] {
  return [
    ...runs.map((r) => ({ date: r.date, seconds: r.activeDuration })),
    ...workouts.map((w) => ({ date: w.date, seconds: w.endTime ? (new Date(w.endTime).getTime() - new Date(w.startTime).getTime()) / 1000 : 0 })),
  ];
}

const isPromised = (c: Commitment, day: string) => day >= c.since && c.days.includes(parseDay(day).getDay());
const isExcused = (c: Commitment, day: string) => !!c.pausedUntil && !!c.pausedFrom && day >= c.pausedFrom && day < c.pausedUntil;

export function dayState(c: Commitment, done: Set<string>, day: string, today: string): DayState {
  const movedHere = Object.entries(c.moved ?? {}).find(([, to]) => to === day)?.[0];
  if (!isPromised(c, day) && !movedHere) return done.has(day) ? 'kept' : 'off';
  if (done.has(day)) return 'kept';
  if (isExcused(c, day)) return 'excused';
  const to = c.moved?.[day];
  if (to) return done.has(to) ? 'kept' : 'moved';
  if (day > today) return 'ahead';
  return day === today ? 'today' : 'missed';
}

export interface Discipline {
  week: { day: string; state: DayState }[];
  today: DayState;
  /** Promised sessions kept in a row. Rest days and sick days don't break it. */
  inARow: number;
  bestRow: number;
  /** Over the last four weeks. */
  kept: number;
  promised: number;
  missedLast: boolean;
  missesInARow: number;
  next: string | null;
}

export function readDiscipline(c: Commitment, list: Activity[], today: string): Discipline {
  const perDay = new Map<string, number>();
  for (const a of list) perDay.set(a.date, (perDay.get(a.date) ?? 0) + a.seconds);
  const done = new Set([...perDay].filter(([, s]) => s >= MIN_SECONDS).map(([d]) => d));
  const state = (d: string) => dayState(c, done, d, today);

  let inARow = 0;
  let bestRow = 0;
  let missesInARow = 0;
  let kept = 0;
  let promised = 0;
  const from = shiftDay(today, -27);
  for (let d = c.since; d <= today; d = shiftDay(d, 1)) {
    if (!isPromised(c, d)) continue;
    const s = state(d);
    if (s === 'kept') { inARow++; missesInARow = 0; bestRow = Math.max(bestRow, inARow); }
    // A moved session is only missed once its new day has passed too.
    const failed = s === 'missed' || (s === 'moved' && c.moved![d] < today);
    if (failed) { inARow = 0; missesInARow++; }
    if (d >= from && (s === 'kept' || failed)) { promised++; if (s === 'kept') kept++; }
  }

  const monday = weekStartKey(today);
  let next: string | null = null;
  for (let i = 1; i <= 14 && !next; i++) if (['ahead', 'today'].includes(state(shiftDay(today, i)))) next = shiftDay(today, i);
  return {
    week: Array.from({ length: 7 }, (_, i) => shiftDay(monday, i)).map((day) => ({ day, state: state(day) })),
    today: state(today), inARow, bestRow, kept, promised, missedLast: missesInARow > 0, missesInARow, next,
  };
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const pick = (list: string[], seed: string) => list[[...seed].reduce((t, ch) => (t * 31 + ch.charCodeAt(0)) >>> 0, 7) % list.length];

export interface CoachWords { title: string; body: string }

/** What the coach says right now. Built from the user's own record, never from guilt about their body. */
export function coachWords(c: Commitment, d: Discipline, name: string, today: string, minuteNow: number): CoachWords {
  const strict = c.style === 'strict';
  const at = clockText(c.minute);
  const why = c.why?.trim();
  const reason = why ? ` You said why: "${why}".` : '';
  const say = (soft: string[], hard: string[]) => pick(strict ? hard : soft, today);

  if (d.today === 'excused') return { title: 'Rest is the job today', body: 'Get well first. Your row is safe and I\'ll be here when you\'re back.' };
  if (d.today === 'kept') {
    return {
      title: d.inARow > 1 ? `${d.inARow} promises kept in a row` : 'Promise kept',
      body: say(
        ['You did what you said you would. That feeling is yours.', 'Today counts. Enjoy it, then rest well.', `This is who you are now, ${name}.`],
        ['Good. Do it again next time.', 'Done is done. No speech needed. Eat, sleep, repeat.', 'That\'s the standard. Keep it.'],
      ),
    };
  }
  if (d.missesInARow >= 3) {
    return {
      title: 'Let\'s make a promise you can keep',
      body: strict ? 'The plan isn\'t working, so change the plan. Fewer days, every one of them kept.' : `Life got busy, and that's normal. Try fewer days for two weeks. Keeping a small promise beats breaking a big one.`,
    };
  }
  if (d.today === 'today') {
    const late = minuteNow > c.minute + 60;
    if (d.missedLast) {
      return {
        title: 'Don\'t miss twice',
        body: strict ? `Last time slipped. Once is an accident, twice is a new habit. Today at ${at}, no debate.` : `One missed day changes nothing. Coming back today is what counts.${reason}`,
      };
    }
    if (late) {
      return { title: 'There\'s still time', body: strict ? 'You said today. Ten minutes keeps your word. Shoes on.' : `Not feeling it? Ten minutes counts. Most days you'll keep going once you start.${reason}` };
    }
    return {
      title: d.inARow >= 2 ? `Make it ${d.inARow + 1} in a row` : `Today at ${at}`,
      body: say(
        [`You promised yourself this one.${reason || ' Show up, and the rest follows.'}`, `You've kept ${d.kept} of your last ${d.promised || 1}. Add one more today.`, `Future you is counting on ${at}.${reason}`],
        [`You gave your word for ${at}. Keep it.`, 'You don\'t need to feel like it. You need to start.', `Motivation comes and goes. ${at} doesn't move.`],
      ),
    };
  }
  if (d.today === 'moved') return { title: 'Moved, not cancelled', body: 'You have a new day for it. Moving it once is planning. Moving it again is skipping.' };
  return {
    title: 'Rest day, on purpose',
    body: d.next ? `Rest is part of the plan. Next promise: ${d.next === shiftDay(today, 1) ? 'tomorrow' : parseDay(d.next).toLocaleDateString('en-US', { weekday: 'long' })} at ${at}.` : 'Rest is part of the plan. Sleep well.',
  };
}

/** Coming up, still time, and the morning after. At most two on any day. */
export function planNudges(c: Commitment, list: Activity[], name: string, quiet: { from: number; to: number }, now: Date): Reminder[] {
  const today = dayKey(now);
  const strict = c.style === 'strict';
  const out: Reminder[] = [];
  const base = readDiscipline(c, list, today);
  // Three misses in a row means the plan is wrong. Pushing harder would only teach them to ignore us.
  if (base.missesInARow >= 3) return [];

  const add = (day: string, minute: number, id: string, title: string, body: string) => {
    if (minute < 0 || minute >= 1440 || isQuiet(minute, quiet.from, quiet.to)) return;
    const d = parseDay(day);
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(minute / 60), minute % 60);
    if (at > now) out.push({ id: `coach-${id}-${day}`, kind: 'coach', at, title, body });
  };

  const why = c.why?.trim();
  for (let i = 0; i < 7; i++) {
    const day = shiftDay(today, i);
    const state = readDiscipline(c, list, day).today;
    if (state !== 'today') continue;
    const row = i === 0 ? base.inARow : 0;
    const comeback = i === 0 && base.missesInARow > 0;
    add(day, c.minute - 30, 'soon', comeback ? 'Don\'t miss twice' : row >= 2 ? `Make it ${row + 1} in a row` : '30 minutes to go',
      strict ? `${name}, get your things ready. You start at ${clockText(c.minute)}.` : why ? `Remember why: "${why}".` : 'Get your shoes and water ready. Starting is the hard part.');
    add(day, c.minute + 75, 'late', strict ? 'You gave your word' : 'Still time today',
      strict ? 'Ten minutes keeps the promise. Go now.' : 'Ten minutes counts. Tap for the short version.');
  }
  if (base.missesInARow === 1 && base.today === 'off') {
    const missed = [1, 2].map((n) => shiftDay(today, -n)).find((d) => isPromised(c, d));
    if (missed) add(today, 9 * 60, 'after', 'Yesterday is done. Today is open.', strict ? 'Never miss twice. Pick a time and go.' : 'One miss changes nothing. A short walk or run today puts you back on track.');
  }
  // Sunday evening: look back, then look ahead.
  for (let i = 0; i < 7; i++) {
    const day = shiftDay(today, i);
    if (parseDay(day).getDay() === 0 && !isPromised(c, day)) add(day, 19 * 60, 'week', 'Your week with GoFit', 'See what you kept, and set up the next seven days.');
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

export function weekReview(d: Discipline): string {
  const done = d.week.filter((w) => w.state === 'kept').length;
  const missed = d.week.filter((w) => w.state === 'missed').length;
  const left = d.week.filter((w) => w.state === 'ahead' || w.state === 'today').length;
  if (!done && !missed) return left ? `${plural(left, 'session')} ahead this week.` : 'Nothing planned this week.';
  return `${plural(done, 'session')} done${missed ? `, ${missed} missed` : ''}${left ? `, ${left} to go` : ''} this week.`;
}
