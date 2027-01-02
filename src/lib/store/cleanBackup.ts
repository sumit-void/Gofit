import type { BackupData } from './types';
import { DEFAULT_PREFS, DEFAULT_PROFILE, DEFAULT_RUN_SETTINGS } from './defaults';

/*
 * A backup is a file from outside the app. It may be damaged, half-downloaded or made by someone else, and once
 * restored it is read on every start. So only known fields of the right kind get in, and a broken entry is left
 * out instead of breaking the app.
 */
type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isDay = (v: unknown): v is string => isText(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isTime = (v: unknown): v is string => isText(v) && !Number.isNaN(Date.parse(v));
const num = (v: unknown, fallback = 0) => (isNum(v) ? v : fallback);
const text = (v: unknown, fallback = '') => (isText(v) ? v.slice(0, 20000) : fallback);

/** Goes through a list, keeping what `read` accepts. */
const list = <T>(v: unknown, read: (o: Obj) => T | null): T[] =>
  Array.isArray(v) ? v.flatMap((o) => { const item = isObj(o) ? read(o) : null; return item === null ? [] : [item]; }) : [];

/** Entries are found and deleted by id, so one without an id is useless. */
const withId = (v: unknown, read: (o: Obj) => object | null) => {
  const seen = new Set<string>();
  return list(v, (o) => {
    if (!isText(o.id) || !o.id || seen.has(o.id)) return null;
    const item = read(o);
    if (item) seen.add(o.id);
    return item && { ...o, ...item };
  });
};

const byDay = (v: unknown, read: (value: unknown) => unknown) =>
  Object.fromEntries(Object.entries(isObj(v) ? v : {}).filter(([d]) => isDay(d)).map(([d, value]) => [d, read(value)]));

/** Keeps the fields whose type matches the default's; other fields are kept only if `extra` allows them. */
function like(defaults: object, v: unknown, extra: Record<string, (x: unknown) => boolean> = {}): Obj {
  const out: Obj = { ...defaults };
  if (!isObj(v)) return out;
  for (const [key, standard] of Object.entries(defaults)) {
    if (typeof v[key] === typeof standard && (typeof standard !== 'number' || isNum(v[key]))) out[key] = v[key];
  }
  for (const [key, ok] of Object.entries(extra)) if (v[key] !== undefined && ok(v[key])) out[key] = v[key];
  return out;
}

const food = (v: unknown) => (isObj(v) && isText(v.name) ? {
  ...v, id: text(v.id, 'unknown'), name: text(v.name), servingSize: num(v.servingSize, 100), servingUnit: text(v.servingUnit, 'g'),
  calories: num(v.calories), protein: num(v.protein), carbs: num(v.carbs), fat: num(v.fat),
} : null);

const MEALS = ['breakfast', 'lunch', 'dinner', 'snack'];
const ACTIVITIES = ['run', 'walk', 'hike', 'bike'];
const RUN_NUMBERS = [
  'distance', 'duration', 'activeDuration', 'avgPace', 'avgSpeed', 'maxSpeed', 'calories', 'elevationGain', 'elevationLoss', 'pausedTime',
  'currentSpeed', 'currentPace',
] as const;

const point = (p: Obj) => (isNum(p.latitude) && isNum(p.longitude) && Math.abs(p.latitude) <= 90 && Math.abs(p.longitude) <= 180 ? {
  latitude: p.latitude, longitude: p.longitude, timestamp: num(p.timestamp), altitude: isNum(p.altitude) ? p.altitude : undefined,
  d: isNum(p.d) ? p.d : undefined, t: isNum(p.t) ? p.t : undefined, gap: p.gap === true,
} : null);

const efforts = (v: unknown) => (isObj(v) ? Object.fromEntries(Object.entries(v).filter(([, t]) => isNum(t))) : undefined);

const run = (r: Obj) => (isDay(r.date) && isTime(r.startTime) ? {
  ...Object.fromEntries(RUN_NUMBERS.map((k) => [k, num(r[k])])),
  status: 'completed', runType: text(r.runType, 'easy'), activityType: ACTIVITIES.includes(r.activityType as string) ? r.activityType : 'run',
  route: list(r.route, point), bestEfforts: efforts(r.bestEfforts),
  splits: list(r.splits, (s) => (isNum(s.km) && isNum(s.pace) && isNum(s.duration) ? s : null)),
  title: isText(r.title) ? text(r.title) : undefined, notes: isText(r.notes) ? text(r.notes) : undefined,
  perceivedEffort: isNum(r.perceivedEffort) ? r.perceivedEffort : undefined,
} : null);

const set = (s: Obj) => ({ ...s, id: text(s.id), weight: num(s.weight), reps: num(s.reps), completed: s.completed === true });
const workout = (w: Obj) => (isDay(w.date) && isTime(w.startTime) ? {
  name: text(w.name, 'Workout'), endTime: isTime(w.endTime) ? w.endTime : undefined,
  exercises: list(w.exercises, (e) => (isText(e.exerciseId) ? { ...e, id: text(e.id), exerciseName: text(e.exerciseName, e.exerciseId), sets: list(e.sets, set) } : null)),
} : null);

const template = (t: Obj) => ({
  name: text(t.name, 'Workout'), color: text(t.color, '#22C55E'), icon: text(t.icon, 'barbell'),
  exercises: list(t.exercises, (e) => (isText(e.exerciseId) ? {
    exerciseId: e.exerciseId, exerciseName: text(e.exerciseName, e.exerciseId), defaultSets: Math.min(20, num(e.defaultSets, 3)), defaultReps: num(e.defaultReps, 10), defaultWeight: num(e.defaultWeight),
  } : null)),
});

const optionalNumber = (x: unknown) => isNum(x);
const oneOf = (...allowed: string[]) => (x: unknown) => allowed.includes(x as string);
const PROFILE_EXTRAS = {
  email: isText, age: optionalNumber, height: optionalNumber, currentWeight: optionalNumber, targetWeight: optionalNumber, createdAt: isText,
  gender: oneOf('male', 'female', 'other'), goal: oneOf('lose', 'muscle', 'fit'), level: oneOf('beginner', 'experienced'), focus: oneOf('run', 'gym', 'both'),
  trainingDays: optionalNumber, diet: oneOf('veg', 'egg', 'all'), vegan: (x: unknown) => typeof x === 'boolean', coachReady: (x: unknown) => typeof x === 'boolean',
  allergies: (x: unknown) => Array.isArray(x) && x.every(isText), activityLevel: oneOf('sedentary', 'light', 'moderate', 'active', 'very_active'),
  commitment: (x: unknown) => isObj(x) && Array.isArray(x.days) && x.days.every(isNum) && isNum(x.minute) && isDay(x.since) && oneOf('kind', 'strict')(x.style) && (x.moved === undefined || isObj(x.moved)),
};

const steps = (v: unknown) => {
  const o = isObj(v) ? v : {};
  const hours = (x: unknown) => (Array.isArray(x) ? x.map((h) => num(h)) : []);
  return { steps: num(o.steps), meters: num(o.meters), kcal: num(o.kcal), hours: hours(o.hours), hourMeters: hours(o.hourMeters) };
};

/** Returns null when this isn't a GoFit backup at all. */
export function cleanBackup(raw: unknown): { app: 'gofit'; version: 1; data: BackupData } | null {
  if (!isObj(raw) || raw.app !== 'gofit' || !isObj(raw.data) || !Array.isArray(raw.data.runs)) return null;
  const d = raw.data;
  const clean = {
    isLoggedIn: true, authMode: 'guest', activeWorkout: null,
    profile: like(DEFAULT_PROFILE, d.profile, PROFILE_EXTRAS),
    runSettings: like(DEFAULT_RUN_SETTINGS, d.runSettings),
    prefs: like(DEFAULT_PREFS, d.prefs, { firstDay: isDay, islandSeen: (x) => typeof x === 'boolean' }),
    runs: withId(d.runs, run),
    workouts: withId(d.workouts, workout),
    templates: withId(d.templates, template),
    meals: byDay(d.meals, (day) => withId(day, (m) => {
      const foodItem = food(m.foodItem);
      return foodItem && isDay(m.date) ? { foodItem, servings: num(m.servings, 1), mealType: MEALS.includes(m.mealType as string) ? m.mealType : 'snack', time: text(m.time) } : null;
    })),
    waterLog: byDay(d.waterLog, (ml) => num(ml)),
    waterEntries: byDay(d.waterEntries, (day) => withId(day, (w) => (isNum(w.amount) && isTime(w.time) ? {} : null))),
    customFoods: withId(d.customFoods, food),
    measurements: withId(d.measurements, (m) => (isDay(m.date) ? {} : null)),
    shoes: withId(d.shoes, (s) => ({ name: text(s.name, 'Shoes'), brand: text(s.brand), totalDistance: num(s.totalDistance), totalRuns: num(s.totalRuns), maxDistance: num(s.maxDistance, 800) })),
    runGoals: withId(d.runGoals, (g) => (isNum(g.target) && g.target > 0 ? {} : null)),
    intervalWorkouts: withId(d.intervalWorkouts, (w) => (Array.isArray(w.steps) && w.steps.every(isObj) ? { name: text(w.name, 'Intervals'), repeats: num(w.repeats, 1) } : null)),
    challenges: withId(d.challenges, (c) => (isNum(c.target) && c.target > 0 && isDay(c.startDate) && isDay(c.endDate) ? { title: text(c.title), description: text(c.description), progress: num(c.progress), color: text(c.color, '#22C55E') } : null)),
    runAchievements: withId(d.runAchievements, (a) => ({ progress: num(a.progress), unlockedAt: isTime(a.unlockedAt) ? a.unlockedAt : undefined })),
    steps: byDay(d.steps, steps),
    favoriteFoods: Array.isArray(d.favoriteFoods) ? d.favoriteFoods.filter(isText) : [],
    deleted: Object.fromEntries(Object.entries(isObj(d.deleted) ? d.deleted : {}).filter(([, at]) => isNum(at))),
    restTimerSeconds: num(d.restTimerSeconds, 90),
    changedAt: num(d.changedAt),
    // These are worked out again from the history above.
    personalRecords: [], runningPRs: [], achievements: [], streak: undefined,
  };
  return { app: 'gofit', version: 1, data: clean as unknown as BackupData };
}
