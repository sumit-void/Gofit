import type { BackupData } from './store';

type WithId = { id: string };

/**
 * Joins the data of two phones. Entries are matched by id, so nothing logged on either phone is lost;
 * `deleted` keeps removed entries from coming back; settings come from whichever side changed last.
 */
export function mergeData(a: BackupData, b: BackupData): BackupData {
  const [newer, older] = (a.changedAt ?? 0) >= (b.changedAt ?? 0) ? [a, b] : [b, a];
  const deleted = { ...older.deleted, ...newer.deleted };

  const join = <T extends WithId>(x: T[] = [], y: T[] = []): T[] => {
    const map = new Map<string, T>();
    for (const item of y) map.set(item.id, item);
    for (const item of x) map.set(item.id, item);
    return [...map.values()].filter((i) => !deleted[i.id]);
  };
  const joinDays = <T extends WithId>(x: Record<string, T[]> = {}, y: Record<string, T[]> = {}) =>
    Object.fromEntries([...new Set([...Object.keys(y), ...Object.keys(x)])].map((d) => [d, join(x[d], y[d])]));

  const runs = join(newer.runs, older.runs).map((r) => {
    if (r.route?.length) return r;
    const other = [...(newer.runs ?? []), ...(older.runs ?? [])].find((o) => o.id === r.id && o.route?.length);
    return other ?? r;
  });
  const waterEntries = joinDays(newer.waterEntries, older.waterEntries);
  const waterLog = { ...older.waterLog, ...newer.waterLog };
  for (const [d, list] of Object.entries(waterEntries)) waterLog[d] = list.reduce((t, e) => t + e.amount, 0);

  const steps = { ...older.steps };
  for (const [d, s] of Object.entries(newer.steps ?? {})) if (!steps[d] || s.steps >= steps[d].steps) steps[d] = s;

  const byStart = <T extends { startTime: string }>(l: T[]) => l.sort((p, q) => q.startTime.localeCompare(p.startTime));
  return {
    ...older, ...newer, deleted, waterEntries, waterLog, steps,
    runs: byStart(runs),
    workouts: byStart(join(newer.workouts, older.workouts)),
    meals: joinDays(newer.meals, older.meals),
    measurements: join(newer.measurements, older.measurements).sort((p, q) => q.date.localeCompare(p.date)),
    templates: join(newer.templates, older.templates),
    customFoods: join(newer.customFoods, older.customFoods),
    shoes: join(newer.shoes, older.shoes),
    runGoals: join(newer.runGoals, older.runGoals),
    intervalWorkouts: join(newer.intervalWorkouts, older.intervalWorkouts),
    challenges: join(newer.challenges, older.challenges),
    favoriteFoods: [...new Set([...(newer.favoriteFoods ?? []), ...(older.favoriteFoods ?? [])])],
  };
}
