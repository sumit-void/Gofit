import { dayKey } from './dates';
import { DaySteps, RunSession } from './types';

/** Merges fresh hourly buckets. A later read can be partial, so a smaller number never replaces a larger one. */
export function mergeBuckets(
  saved: Record<string, DaySteps>, buckets: { start: number; steps: number; meters: number }[], weightKg: number,
): Record<string, DaySteps> {
  if (!buckets.length) return saved;
  const next = { ...saved };
  for (const b of buckets) {
    const at = new Date(b.start);
    const day = dayKey(at);
    const old = next[day];
    const hours = old ? [...old.hours] : Array<number>(24).fill(0);
    const hourMeters = old ? [...old.hourMeters] : Array<number>(24).fill(0);
    const h = at.getHours();
    if (b.steps > hours[h]) hours[h] = Math.round(b.steps);
    const meters = b.meters > 0 ? b.meters : b.steps * 0.72;
    if (meters > hourMeters[h]) hourMeters[h] = Math.round(meters);
    const steps = hours.reduce((a, n) => a + n, 0);
    const total = hourMeters.reduce((a, n) => a + n, 0);
    next[day] = { hours, hourMeters, steps, meters: total, kcal: Math.round((total / 1000) * weightKg * 0.55) };
  }
  return next;
}

const WALK_CADENCE = 100;
const RUN_CADENCE = 160;

/** Walking minutes for a day, leaving out steps taken during recorded activities. */
export function walkMinutes(day: DaySteps | undefined, runs: RunSession[], date: string): number {
  if (!day) return 0;
  const recorded = runs.filter((r) => r.date === date && r.activityType !== 'bike')
    .reduce((t, r) => t + (r.activeDuration / 60) * (r.activityType === 'run' ? RUN_CADENCE : WALK_CADENCE), 0);
  return Math.round(Math.max(0, day.steps - recorded) / WALK_CADENCE);
}
