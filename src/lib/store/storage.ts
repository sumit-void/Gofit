import AsyncStorage from '@react-native-async-storage/async-storage';
import { packRoute, unpackRoute } from '../runEngine';
import type { RoutePoint, RunSession } from '../types';
import { BackupData, SAVED_KEYS } from './types';

/*
 * How GoFit keeps data on the phone.
 *
 * Android can't read back a stored value over 2 MB, and a year of meals and workouts comes close. So
 * everything that grows is kept in one small part per month, and a save writes only the parts that changed.
 */
const PREFIX = 'gofit/2/';
const CORE = 'core';
/** One value holding everything, used up to version 1.5. */
export const LEGACY_KEY = 'gofit_data';
const ACTIVE_RUN_KEY = 'gofit_active_run';
const ROUTE_PREFIX = 'gofit_route_';
const BATCH = 50;

const LISTS = ['runs', 'workouts'] as const;
const DAYS = ['meals', 'waterEntries', 'steps'] as const;
type Grouped = (typeof LISTS)[number] | (typeof DAYS)[number];
type Core = Omit<BackupData, Grouped>;

const isGrouped = (key: string): key is Grouped => ([...LISTS, ...DAYS] as string[]).includes(key);
const monthOf = (date?: string) => (/^\d{4}-\d{2}/.test(date ?? '') ? date!.slice(0, 7) : 'undated');

/** A month's entries, with the objects it was made from so an unchanged month can be skipped. */
interface Part { items: readonly unknown[]; toJson: () => string }

function split(data: BackupData): Map<string, Part> {
  const parts = new Map<string, Part>();
  for (const key of LISTS) {
    const months = new Map<string, { date: string }[]>();
    for (const item of data[key]) {
      const month = monthOf(item.date);
      const list = months.get(month);
      if (list) list.push(item); else months.set(month, [item]);
    }
    // Routes are stored on their own, one per run.
    for (const [month, items] of months) {
      parts.set(`${key}/${month}`, { items, toJson: () => JSON.stringify(key === 'runs' ? items.map((r) => ({ ...r, route: [] })) : items) });
    }
  }
  for (const key of DAYS) {
    const months = new Map<string, [string, unknown][]>();
    for (const day of Object.entries(data[key])) {
      const month = monthOf(day[0]);
      const list = months.get(month);
      if (list) list.push(day); else months.set(month, [day]);
    }
    for (const [month, days] of months) {
      parts.set(`${key}/${month}`, { items: days.flat(), toJson: () => JSON.stringify(Object.fromEntries(days)) });
    }
  }
  return parts;
}

/** A run whose route was just read from disk is still the same run. */
const sameRun = (a: object, b: object) => {
  const [x, y] = [a, b] as Record<string, unknown>[];
  const keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((k) => k === 'route' || x[k] === y[k]);
};
const same = (name: string, a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((x, i) => x === b[i] || (name.startsWith('runs/') && sameRun(x as object, b[i] as object)));

/** What is on the disk now, by part. */
let saved = new Map<string, readonly unknown[]>();

/** Writes the parts that changed, all together or not at all. Throws when the phone refuses. */
export async function writeData(data: BackupData): Promise<void> {
  const core = Object.fromEntries(SAVED_KEYS.filter((k) => !isGrouped(k)).map((k) => [k, data[k]]));
  const parts = split(data);
  const entries: Record<string, string> = { [PREFIX + CORE]: JSON.stringify(core) };
  const next = new Map<string, readonly unknown[]>();
  for (const [name, part] of parts) {
    const before = saved.get(name);
    if (!before || !same(name, before, part.items)) entries[PREFIX + name] = part.toJson();
    next.set(name, part.items);
  }
  // A month that lost its last entry is emptied in the same write, so a crash can't bring it back.
  for (const name of saved.keys()) {
    if (parts.has(name)) continue;
    if (saved.get(name)!.length) entries[PREFIX + name] = DAYS.some((d) => name.startsWith(`${d}/`)) ? '{}' : '[]';
    next.set(name, []);
  }
  await AsyncStorage.setMany(entries);
  saved = next;
}

/** Tells the writer that this state is what the disk holds. */
function remember(data: Partial<BackupData>, names: string[]) {
  const parts = split({ runs: [], workouts: [], meals: {}, waterEntries: {}, steps: {}, ...data } as unknown as BackupData);
  saved = new Map(names.map((n) => [n, parts.get(n)?.items ?? []]));
}

async function readMany(keys: string[]): Promise<Record<string, string | null>> {
  const out: Record<string, string | null> = {};
  for (let i = 0; i < keys.length; i += BATCH) Object.assign(out, await AsyncStorage.getMany(keys.slice(i, i + BATCH)));
  return out;
}

/** Moves something unreadable out of the way, so the next save can't destroy it. */
async function setAside(key: string, raw: string) {
  try {
    await AsyncStorage.setItem(`gofit_broken_${key}_${Date.now()}`, raw);
    await AsyncStorage.removeItem(key);
  } catch { /* stays where it is, and is tried again next time */ }
}

/** Null on a new phone. Throws if the phone's storage can't be read at all. */
export async function readData(): Promise<Partial<BackupData> | null> {
  const names = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX)).map((k) => k.slice(PREFIX.length));
  if (!names.length) return readLegacy();

  const raw = await readMany(names.map((n) => PREFIX + n));
  const parts = new Map<string, unknown>();
  for (const name of names) {
    const text = raw[PREFIX + name];
    if (!text) continue;
    try { parts.set(name, JSON.parse(text)); } catch { await setAside(PREFIX + name, text); }
  }
  const newestFirst = [...parts.keys()].sort().reverse();
  const values = (key: Grouped) => newestFirst.filter((n) => n.startsWith(`${key}/`)).map((n) => parts.get(n));
  // If the core is damaged right after the move from 1.5, the old copy still has the profile and settings.
  const core = parts.get(CORE) ?? await readLegacy().catch(() => null);
  const data = { ...(core as Partial<Core> | null) } as Partial<BackupData>;
  data.runs = values('runs').flat() as RunSession[];
  data.workouts = values('workouts').flat() as BackupData['workouts'];
  data.meals = Object.assign({}, ...values('meals'));
  data.waterEntries = Object.assign({}, ...values('waterEntries'));
  data.steps = Object.assign({}, ...values('steps'));
  remember(data, names.filter((n) => n !== CORE));
  // The new parts have now been read back once, so the old copy has done its job.
  if (parts.has(CORE)) AsyncStorage.removeItem(LEGACY_KEY).catch(() => {});
  return data;
}

async function readLegacy(): Promise<Partial<BackupData> | null> {
  saved = new Map();
  const raw = await AsyncStorage.getItem(LEGACY_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { await setAside(LEGACY_KEY, raw); return null; }
}

// Routes

const startOf = (run: RunSession) => new Date(run.startTime).getTime();

export const saveRoute = (id: string, route: RoutePoint[]) =>
  AsyncStorage.setItem(ROUTE_PREFIX + id, packRoute(route)).catch(() => {});

export const deleteRoutes = (ids: string[]) => AsyncStorage.removeMany(ids.map((id) => ROUTE_PREFIX + id)).catch(() => {});

export async function readRoutes(runs: RunSession[]): Promise<Map<string, RoutePoint[]>> {
  const routes = new Map<string, RoutePoint[]>();
  const raw = await readMany(runs.map((r) => ROUTE_PREFIX + r.id)).catch(() => ({} as Record<string, string | null>));
  for (const run of runs) {
    const text = raw[ROUTE_PREFIX + run.id];
    if (!text) continue;
    try { routes.set(run.id, unpackRoute(text, startOf(run))); } catch { /* the run is still worth keeping */ }
  }
  return routes;
}

/** Routes of runs that no longer exist, for example after restoring a backup. */
export async function deleteRoutesExcept(runs: RunSession[]): Promise<void> {
  const keep = new Set(runs.map((r) => ROUTE_PREFIX + r.id));
  const keys = await AsyncStorage.getAllKeys().catch(() => []);
  await AsyncStorage.removeMany(keys.filter((k) => k.startsWith(ROUTE_PREFIX) && !keep.has(k))).catch(() => {});
}

// The run in progress. Its route is packed, or a long hike would pass the 2 MB limit and couldn't be recovered.

interface SavedRun { savedAt: number; run: RunSession; route?: string; held?: RunSession | null; heldRoute?: string }

let activeRunSavedAt = 0;
export const lastActiveRunSave = () => activeRunSavedAt;

export function saveActiveRun(run: RunSession, held: RunSession | null) {
  activeRunSavedAt = Date.now();
  const value: SavedRun = {
    savedAt: activeRunSavedAt, run: { ...run, route: [] }, route: packRoute(run.route),
    held: held && { ...held, route: [] }, heldRoute: held ? packRoute(held.route) : undefined,
  };
  AsyncStorage.setItem(ACTIVE_RUN_KEY, JSON.stringify(value)).catch(() => {});
}

export const clearActiveRun = () => { AsyncStorage.removeItem(ACTIVE_RUN_KEY).catch(() => {}); };

/** A run that was interrupted comes back paused, at the moment it was last saved. */
export async function readActiveRun(): Promise<{ activeRun: RunSession | null; rideHeld: RunSession | null }> {
  try {
    const raw = await AsyncStorage.getItem(ACTIVE_RUN_KEY);
    if (!raw) return { activeRun: null, rideHeld: null };
    const { savedAt, run, route, held, heldRoute } = JSON.parse(raw) as SavedRun;
    const paused = (r: RunSession, packed?: string): RunSession => ({
      ...r, route: packed ? unpackRoute(packed, startOf(r)) : r.route,
      status: 'paused', lastPausedAt: r.lastPausedAt ?? r.autoPausedAt ?? savedAt, autoPausedAt: undefined, isAutoPaused: false, inVehicle: undefined,
    });
    return { activeRun: paused(run, route), rideHeld: held ? paused(held, heldRoute) : null };
  } catch {
    return { activeRun: null, rideHeld: null };
  }
}
