import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays';
import { dayKey, parseDay, shiftDay } from './dates';
import { MealEntry, RunSession, WaterEntry, Workout } from './types';

export type ReminderKind = 'breakfast' | 'lunch' | 'dinner' | 'water' | 'run' | 'gym' | 'coach';

export interface Habit {
  kind: ReminderKind;
  /** 0 = Sunday. The weekdays this time applies to. */
  days: number[];
  /** Minutes after midnight. */
  minute: number;
  seen: number;
}

export interface Reminder { id: string; kind: ReminderKind; at: Date; title: string; body: string }

export interface History {
  meals: Record<string, MealEntry[]>;
  waterEntries: Record<string, WaterEntry[]>;
  runs: RunSession[];
  workouts: Workout[];
}

export const LEARNING_DAYS = 14;
const LOOK_BACK_DAYS = 28;
const MIN_SEEN = 4;
const MAX_SPREAD_MIN = 75;
const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKEND = [0, 6];

const median = (list: number[]) => {
  const s = [...list].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

const minuteOf = (d: Date) => d.getHours() * 60 + d.getMinutes();

/** A steady time of day, or null when the times are too few or too scattered to trust. */
function usualTime(minutes: number[]): number | null {
  if (minutes.length < MIN_SEEN) return null;
  const mid = median(minutes);
  return median(minutes.map((m) => Math.abs(m - mid))) <= MAX_SPREAD_MIN ? Math.round(mid) : null;
}

export function daysLearned(firstDay: string | undefined, today: string): number {
  return firstDay ? Math.max(0, differenceInCalendarDays(parseDay(today), parseDay(firstDay))) : 0;
}

export function learnHabits(h: History, today: string, firstDay: string | undefined): Habit[] {
  if (daysLearned(firstDay, today) < LEARNING_DAYS) return [];
  const from = shiftDay(today, -LOOK_BACK_DAYS);
  const inWindow = (day: string) => day >= from && day < today;
  const weekday = (day: string) => parseDay(day).getDay();
  const habits: Habit[] = [];

  const addSplit = (kind: ReminderKind, times: { day: string; minute: number }[]) => {
    const found = [WEEKDAYS, WEEKEND].flatMap((days) => {
      const list = times.filter((t) => days.includes(weekday(t.day)));
      const minute = usualTime(list.map((t) => t.minute));
      return minute === null ? [] : [{ kind, days, minute, seen: list.length }];
    });
    const [a, b] = found;
    if (a && b && Math.abs(a.minute - b.minute) <= 20) habits.push({ kind, days: [...WEEKDAYS, ...WEEKEND], minute: a.minute, seen: a.seen + b.seen });
    else habits.push(...found);
  };

  for (const kind of ['breakfast', 'lunch', 'dinner'] as const) {
    const times = Object.entries(h.meals).filter(([d]) => inWindow(d)).flatMap(([day, list]) => {
      // Meals filled in later say nothing about when they were eaten.
      const live = list.filter((m) => m.mealType === kind && dayKey(new Date(m.time)) === day);
      return live.length ? [{ day, minute: Math.min(...live.map((m) => minuteOf(new Date(m.time)))) }] : [];
    });
    addSplit(kind, times);
  }

  const waterDays = Object.entries(h.waterEntries).filter(([d, l]) => inWindow(d) && l.length > 0);
  if (waterDays.length >= 7) {
    const perHour = new Map<number, number[]>();
    for (const [, list] of waterDays) {
      const seen = new Set<number>();
      for (const e of list) {
        const m = minuteOf(new Date(e.time));
        const hour = Math.floor(m / 60);
        if (!seen.has(hour)) { seen.add(hour); perHour.set(hour, [...(perHour.get(hour) ?? []), m]); }
      }
    }
    const usual = [...perHour.entries()].filter(([, l]) => l.length >= waterDays.length * 0.5)
      .sort((a, b) => b[1].length - a[1].length).slice(0, 3);
    usual.forEach(([, l]) => habits.push({ kind: 'water', days: [...WEEKDAYS, ...WEEKEND], minute: Math.round(median(l)), seen: l.length }));
  }

  const training = (kind: 'run' | 'gym', list: { date: string; startTime: string }[]) => {
    const recent = list.filter((a) => inWindow(a.date));
    for (let day = 0; day < 7; day++) {
      const same = recent.filter((a) => weekday(a.date) === day);
      // At least half of the last four of this weekday.
      if (new Set(same.map((a) => a.date)).size < 2) continue;
      const minutes = same.map((a) => minuteOf(new Date(a.startTime)));
      const mid = median(minutes);
      if (Math.max(...minutes.map((m) => Math.abs(m - mid))) <= MAX_SPREAD_MIN * 1.5) {
        habits.push({ kind, days: [day], minute: Math.round(mid), seen: same.length });
      }
    }
  };
  training('run', h.runs);
  training('gym', h.workouts);
  return habits;
}

export interface ReminderPrefs { meals: boolean; water: boolean; training: boolean; quietFrom: number; quietTo: number }

const TEXT: Record<ReminderKind, [string, string]> = {
  breakfast: ['Breakfast time', 'You usually eat about now. Tap to log it.'],
  lunch: ['It\'s about your lunch time', 'Tap to log what you\'re having.'],
  dinner: ['Dinner time', 'Log it and see how your day adds up.'],
  water: ['Water break', 'You usually have a glass about now.'],
  run: ['Your usual run is in 30 minutes', 'Your coach has a plan ready.'],
  gym: ['Your workout is in 30 minutes', 'Your weights are already set.'],
  coach: ['', ''],
};

export const isQuiet = (minute: number, from: number, to: number) => (from > to ? minute >= from || minute < to : minute >= from && minute < to);

/** Reminders for the coming week, leaving out anything already logged today. */
export function planReminders(habits: Habit[], h: History, prefs: ReminderPrefs, now: Date, days = 7): Reminder[] {
  const today = dayKey(now);
  const allowed = (k: ReminderKind) => (k === 'water' ? prefs.water : k === 'run' || k === 'gym' ? prefs.training : prefs.meals);
  const trainedToday = [...h.runs, ...h.workouts].some((a) => a.date === today);
  const out: Reminder[] = [];

  for (let i = 0; i < days; i++) {
    const day = shiftDay(today, i);
    const date = parseDay(day);
    for (const habit of habits) {
      if (!allowed(habit.kind) || !habit.days.includes(date.getDay())) continue;
      const training = habit.kind === 'run' || habit.kind === 'gym';
      const minute = habit.minute - (training ? 30 : 0);
      if (minute < 0 || isQuiet(minute, prefs.quietFrom, prefs.quietTo)) continue;
      const at = new Date(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(minute / 60), minute % 60);
      if (at <= now) continue;
      if (i === 0) {
        if (training && trainedToday) continue;
        if (h.meals[today]?.some((m) => m.mealType === habit.kind)) continue;
        const lastWater = habit.kind === 'water' ? h.waterEntries[today]?.at(-1) : undefined;
        if (lastWater && at.getTime() - new Date(lastWater.time).getTime() < 45 * 60000) continue;
      }
      const [title, body] = TEXT[habit.kind];
      out.push({ id: `${habit.kind}-${day}-${habit.minute}`, kind: habit.kind, at, title, body });
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 48);
}

export function clockText(minute: number): string {
  const h = Math.floor(minute / 60) % 24;
  return `${h % 12 || 12}:${String(minute % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
