import { formatDuration } from './calculators';
import { shiftDay, weekEndKey, weekStartKey } from './dates';
import { mealTotals } from './meals';
import type { BodyMeasurement, MealEntry, RunGoal, RunSession, Workout } from './types';

export interface RunTotals { count: number; km: number; seconds: number }

export function runTotals(runs: RunSession[], from: string, to = '9999'): RunTotals {
  const inside = runs.filter((r) => r.date >= from && r.date <= to);
  return {
    count: inside.length,
    km: inside.reduce((t, r) => t + r.distance, 0),
    seconds: inside.reduce((t, r) => t + (r.activeDuration || r.duration), 0),
  };
}

const done = (goal: RunGoal, t: RunTotals) => (goal.metric === 'distance' ? t.km : goal.metric === 'count' ? t.count : t.seconds);

export const goalProgress = (goal: RunGoal, totals: RunTotals) => (goal.target > 0 ? done(goal, totals) / goal.target : 0);

export const goalText = (goal: RunGoal, t: RunTotals) =>
  goal.metric === 'distance' ? `${t.km.toFixed(1)} / ${goal.target} km`
    : goal.metric === 'count' ? `${t.count} / ${goal.target} runs`
    : `${formatDuration(t.seconds)} / ${formatDuration(goal.target)}`;

interface History {
  runs: RunSession[];
  workouts: Workout[];
  meals: Record<string, MealEntry[]>;
  waterLog: Record<string, number>;
  measurements: BodyMeasurement[];
}

/** The week so far. Food and water are averaged over the days that have any. */
export function weekReport({ runs, workouts, meals, waterLog, measurements }: History, today: string) {
  const from = weekStartKey(today);
  const to = weekEndKey(today);
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(from, i)).filter((d) => d <= today);
  const total = runTotals(runs, from, to);
  const eaten = mealTotals(days.flatMap((d) => meals[d] ?? []));
  const foodDays = Math.max(1, days.filter((d) => meals[d]?.length).length);
  const waterDays = Math.max(1, days.filter((d) => waterLog[d]).length);
  const weights = measurements.filter((m) => m.weight).sort((a, b) => b.date.localeCompare(a.date));
  return {
    totalWorkouts: workouts.filter((w) => w.date >= from && w.date <= to).length,
    totalRuns: total.count,
    totalRunDistance: total.km,
    totalRunTime: total.seconds,
    totalCaloriesBurned: runs.filter((r) => r.date >= from && r.date <= to).reduce((t, r) => t + r.calories, 0),
    totalCaloriesConsumed: Math.round(eaten.calories),
    avgProtein: Math.round(eaten.protein / foodDays),
    avgCarbs: Math.round(eaten.carbs / foodDays),
    avgFat: Math.round(eaten.fat / foodDays),
    avgWater: Math.round(days.reduce((t, d) => t + (waterLog[d] ?? 0), 0) / waterDays),
    weightChange: weights.length >= 2 ? weights[0].weight! - weights[1].weight! : null,
  };
}

export type WeeklyReport = ReturnType<typeof weekReport>;
