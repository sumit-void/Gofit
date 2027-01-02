import { simplifyRoute } from '../runEngine';
import type { RunAchievement, RunSession, RunSettings } from '../types';
import { DEFAULT_ACHIEVEMENTS, DEFAULT_PREFS, DEFAULT_PROFILE, DEFAULT_RUN_SETTINGS, INITIAL } from './defaults';
import { today } from './helpers';
import { deleteRoutesExcept, readActiveRun, readData, readRoutes, saveRoute, writeData } from './storage';
import { AppState, BackupData, GetState, SAVED_KEYS, SetState } from './types';

/** Enough routes for the first screens; older ones are read after the app is open. */
const ROUTES_UP_FRONT = 20;

let saveTimer: ReturnType<typeof setTimeout> | null = null;
// If stored data exists but can't be read, saving would replace it with an empty app.
let readable = true;
let writing: Promise<void> = Promise.resolve();
let routesReady: Promise<void> = Promise.resolve();

const snapshot = (s: AppState) => Object.fromEntries(SAVED_KEYS.map((k) => [k, s[k]])) as BackupData;

export const dataActions = (set: SetState, get: GetState) => {
  const withRoutes = (routes: Map<string, RunSession['route']>) => (runs: RunSession[]) =>
    runs.map((r) => (!r.route?.length && routes.has(r.id) ? { ...r, route: routes.get(r.id)! } : r));

  /** Turns saved data into app state, filling in whatever an older version didn't have. */
  const open = async (data: Partial<BackupData>) => {
    const onDisk = new Map(get().runs.map((r) => [r.id, r.route]));
    // Backups and very old versions carry routes inside the runs.
    const runs = (data.runs ?? []).map((r) => {
      if (!r.route?.length) return { ...r, route: [] };
      if (onDisk.get(r.id) === r.route) return r;
      const route = simplifyRoute(r.route);
      saveRoute(r.id, route);
      return { ...r, route };
    });
    const missing = runs.filter((r) => !r.route.length);
    const first = await readRoutes(missing.slice(0, ROUTES_UP_FRONT));
    const saved = Object.fromEntries(SAVED_KEYS.filter((k) => data[k] !== undefined && data[k] !== null).map((k) => [k, data[k]]));
    set({
      ...Object.fromEntries(SAVED_KEYS.map((k) => [k, INITIAL[k]])),
      ...saved,
      profile: { ...DEFAULT_PROFILE, ...data.profile },
      prefs: { ...DEFAULT_PREFS, ...data.prefs, firstDay: data.prefs?.firstDay ?? firstDayOf(data) },
      runSettings: pickSettings(data.runSettings),
      runAchievements: mergeAchievements(data.runAchievements),
      runs: withRoutes(first)(runs),
    });
    get().refreshDerived();

    const older = missing.slice(ROUTES_UP_FRONT);
    routesReady = !older.length ? Promise.resolve() : readRoutes(older).then((routes) => {
      if (routes.size) set((s) => ({ runs: withRoutes(routes)(s.runs) }));
    });
  };

  return {
    loadData: async () => {
      let data: Partial<BackupData> | null;
      try {
        data = await readData();
      } catch {
        readable = false;
        return;
      }
      if (data) await open(data);
      set(await readActiveRun());
    },

    saveData: () => {
      set({ changedAt: Date.now() });
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(() => get().flush(), 200);
    },

    flush: () => {
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = null;
      // One at a time: two saves at once could finish in the wrong order.
      writing = writing.then(async () => {
        if (!readable) return;
        try {
          await writeData(snapshot(get()));
          if (get().saveFailed) set({ saveFailed: false });
        } catch {
          set({ saveFailed: true });
        }
      });
      return writing;
    },

    toBackup: async () => {
      await routesReady;
      return { app: 'gofit' as const, version: 1 as const, data: { ...snapshot(get()), activeWorkout: null } };
    },

    restoreBackup: async (backup) => {
      await routesReady;
      await open({ ...backup.data, isLoggedIn: true });
      await get().flush();
      await deleteRoutesExcept(get().runs);
    },
  } satisfies Partial<AppState>;
};

function mergeAchievements(saved?: RunAchievement[]): RunAchievement[] {
  return DEFAULT_ACHIEVEMENTS.map((d) => {
    const existing = saved?.find((s) => s.id === d.id);
    return existing ? { ...d, progress: existing.progress, unlockedAt: existing.unlockedAt } : d;
  });
}

function firstDayOf(data: Partial<BackupData>): string {
  const days = [...(data.runs ?? []).map((r) => r.date), ...(data.workouts ?? []).map((w) => w.date), ...Object.keys(data.meals ?? {}), ...Object.keys(data.waterLog ?? {})];
  return days.reduce((m, d) => (d < m ? d : m), today());
}

function pickSettings(saved?: Partial<RunSettings>): RunSettings {
  const known = Object.keys(DEFAULT_RUN_SETTINGS) as (keyof RunSettings)[];
  return { ...DEFAULT_RUN_SETTINGS, ...Object.fromEntries(known.filter((k) => saved?.[k] !== undefined).map((k) => [k, saved![k]])) };
}
