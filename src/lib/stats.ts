import { bestEffort } from './runEngine';
import { humanlyPossible } from './records';
import { dayKey, shiftDay, weekStartKey } from './dates';
import {
  DayStreak, PersonalRecord, PRDistance, RunAchievement, RunningPR, RunSession, Workout,
} from './types';

export const PR_DISTANCES: { key: Exclude<PRDistance, 'longest'>; km: number }[] = [
  { key: '1km', km: 1 },
  { key: '5km', km: 5 },
  { key: '10km', km: 10 },
  { key: 'half', km: 21.0975 },
  { key: 'marathon', km: 42.195 },
];

export function calculate1RM(weight: number, reps: number): number {
  return reps === 1 ? weight : Math.round(weight * (1 + reps / 30));
}

export function computeEfforts(run: RunSession): RunSession['bestEfforts'] {
  const efforts: NonNullable<RunSession['bestEfforts']> = {};
  for (const { key, km } of PR_DISTANCES) {
    if (run.distance < km) continue;
    const hasTimes = run.route.length > 1 && run.route[run.route.length - 1].t !== undefined;
    const time = hasTimes ? bestEffort(run.route, km) : km * (run.activeDuration / run.distance);
    if (time) efforts[key] = time;
  }
  return efforts;
}

const onlyRuns = (runs: RunSession[]) => runs.filter((r) => (r.activityType ?? 'run') === 'run');

export function computeRunningPRs(runs: RunSession[]): RunningPR[] {
  const list = [...onlyRuns(runs)].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const prs: RunningPR[] = [];
  for (const { key, km } of PR_DISTANCES) {
    let best: RunningPR | null = null;
    for (const r of list) {
      const time = (r.bestEfforts ?? computeEfforts(r))?.[key];
      if (time && humanlyPossible(km, time) && (!best || time < best.time)) {
        best = { distance: key, distanceKm: km, time, pace: time / 60 / km, date: r.date, runId: r.id };
      }
    }
    if (best) prs.push(best);
  }
  const longest = list.filter((r) => humanlyPossible(r.distance, r.activeDuration || r.duration)).reduce<RunSession | null>((m, r) => (r.distance > (m?.distance ?? 0) ? r : m), null);
  if (longest) {
    prs.push({
      distance: 'longest', distanceKm: longest.distance, time: longest.activeDuration || longest.duration,
      pace: longest.avgPace, date: longest.date, runId: longest.id,
    });
  }
  return prs;
}

export function computeGymPRs(workouts: Workout[]): PersonalRecord[] {
  const best = new Map<string, PersonalRecord>();
  for (const w of [...workouts].sort((a, b) => a.startTime.localeCompare(b.startTime))) {
    for (const ex of w.exercises) {
      for (const s of ex.sets) {
        if (!s.completed || s.isWarmup || s.weight <= 0 || s.reps <= 0) continue;
        const est = calculate1RM(s.weight, s.reps);
        if (est > (best.get(ex.exerciseId)?.estimated1RM ?? 0)) {
          best.set(ex.exerciseId, {
            exerciseId: ex.exerciseId, exerciseName: ex.exerciseName,
            weight: s.weight, reps: s.reps, date: w.date, estimated1RM: est,
          });
        }
      }
    }
  }
  return [...best.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export function computeStreak(dates: string[], today: string = dayKey()): DayStreak {
  const days = new Set(dates);
  const sorted = [...days].sort();

  let longest = 0;
  let streak = 0;
  sorted.forEach((d, i) => {
    streak = i > 0 && shiftDay(sorted[i - 1], 1) === d ? streak + 1 : 1;
    longest = Math.max(longest, streak);
  });

  let current = 0;
  let cursor = days.has(today) ? today : shiftDay(today, -1);
  while (days.has(cursor)) { current++; cursor = shiftDay(cursor, -1); }

  const monday = weekStartKey(today);
  return {
    currentStreak: current,
    longestStreak: longest,
    lastActivityDate: sorted[sorted.length - 1] ?? '',
    weekActivity: Array.from({ length: 7 }, (_, i) => days.has(shiftDay(monday, i))),
  };
}

export function computeAchievements(
  list: RunAchievement[], allRuns: RunSession[], streak: DayStreak,
): RunAchievement[] {
  const runs = onlyRuns(allRuns).filter((r) => humanlyPossible(r.distance, r.activeDuration || r.duration));
  const total = runs.reduce((s, r) => s + r.distance, 0);
  const longest = Math.max(0, ...runs.map((r) => r.distance));
  const kms = runs.map((r) => (r.bestEfforts ?? computeEfforts(r))?.['1km'] ?? Infinity);
  const fastestKm = Math.min(Infinity, ...kms.filter((t) => humanlyPossible(1, t))) / 60;
  const hours = runs.map((r) => new Date(r.startTime).getHours());

  const progressFor = (id: string): number => {
    if (id === 'first_run' || id.startsWith('runs_')) return runs.length;
    if (id.startsWith('total_')) return total;
    if (id.startsWith('streak_')) return streak.longestStreak;
    if (id === 'pace_sub6') return fastestKm < 6 ? 1 : 0;
    if (id === 'pace_sub5') return fastestKm < 5 ? 1 : 0;
    if (id === 'early_bird') return hours.some((h) => h >= 3 && h < 7) ? 1 : 0;
    if (id === 'night_owl') return hours.some((h) => h >= 21) ? 1 : 0;
    return longest;
  };

  return list.map((a) => {
    const progress = Math.min(a.target, progressFor(a.id));
    const unlockedAt = progress >= a.target ? a.unlockedAt ?? new Date().toISOString() : undefined;
    return { ...a, progress, unlockedAt };
  });
}

export function moveMinutes(runs: RunSession[], workouts: Workout[], day: string): number {
  const running = runs.filter((r) => r.date === day).reduce((t, r) => t + r.activeDuration, 0);
  const lifting = workouts.filter((w) => w.date === day && w.endTime)
    .reduce((t, w) => t + (new Date(w.endTime!).getTime() - new Date(w.startTime).getTime()) / 1000, 0);
  return (running + lifting) / 60;
}

/** Best estimated single per day for one exercise, oldest first. */
export function liftProgress(workouts: Workout[], exerciseId: string): { date: string; value: number }[] {
  const best = new Map<string, number>();
  for (const w of workouts) {
    for (const e of w.exercises) {
      if (e.exerciseId !== exerciseId) continue;
      for (const s of e.sets) {
        if (!s.completed || s.isWarmup || s.weight <= 0 || s.reps <= 0) continue;
        best.set(w.date, Math.max(best.get(w.date) ?? 0, calculate1RM(s.weight, s.reps)));
      }
    }
  }
  return [...best].sort(([a], [b]) => a.localeCompare(b)).map(([date, value]) => ({ date, value }));
}

export const paceProgress = (runs: RunSession[]) => onlyRuns(runs).filter((r) => r.distance >= 1 && r.avgPace > 0)
  .sort((a, b) => a.startTime.localeCompare(b.startTime)).slice(-30).map((r) => ({ date: r.date, value: r.avgPace }));
