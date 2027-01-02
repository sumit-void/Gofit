import { stepsAt } from '../motion';
import { newWatch, trackFix } from '../ride';
import { simplifyRoute } from '../runEngine';
import { computeEfforts } from '../stats';
import type { RunSession } from '../types';
import { forget, generateId, today } from './helpers';
import { clearActiveRun, deleteRoutes, lastActiveRunSave, saveActiveRun, saveRoute } from './storage';
import type { AppState, GetState, SetState } from './types';

let rideWatch = newWatch();

export const runActions = (set: SetState, get: GetState) => ({
  startRun: (runType = 'easy', activityType = 'run', shoeId) => {
    const { shoes, runPlan, intervalPlan } = get();
    const resolvedShoeId = shoeId || shoes.find((s) => s.isDefault && !s.retiredDate)?.id;
    set({
      activeRun: {
        id: generateId(),
        date: today(),
        startTime: new Date().toISOString(),
        distance: 0,
        duration: 0,
        activeDuration: 0,
        avgPace: 0,
        avgSpeed: 0,
        maxSpeed: 0,
        currentSpeed: 0,
        currentPace: 0,
        calories: 0,
        route: [],
        splits: [],
        status: 'active',
        runType,
        activityType,
        elevationGain: 0,
        elevationLoss: 0,
        pausedTime: 0,
        shoeId: resolvedShoeId,
        goalKm: runPlan?.km,
        goalPace: runPlan?.pace,
        intervals: intervalPlan ?? undefined,
      },
      rideHeld: null,
      runPlan: null,
      intervalPlan: null,
    });
  },

  ingestFix: (fix) => {
    const { activeRun, rideHeld, runSettings, profile } = get();
    if (!activeRun) { set({ gpsAccuracy: fix.accuracy ?? null }); return; }
    const step = trackFix(rideWatch, activeRun, rideHeld, fix, {
      autoPause: runSettings.autoPause,
      autoPauseSpeed: runSettings.autoPauseSpeed,
      rideCheck: runSettings.rideCheck,
      weightKg: profile.currentWeight || 70,
    }, stepsAt);
    rideWatch = step.watch;
    const changed = step.run !== activeRun || step.held !== rideHeld;
    set({ gpsAccuracy: fix.accuracy ?? null, ...(changed ? { activeRun: step.run, rideHeld: step.held } : {}) });
    if (changed && (step.event || Date.now() - lastActiveRunSave() > 10000)) saveActiveRun(step.run, step.held);
  },
  /** Swaps to the version that counts (or leaves out) the suspected ride. */

  swapRide: () => {
    const { activeRun, rideHeld } = get();
    if (!activeRun || !rideHeld) return;
    const next: RunSession = { ...rideHeld, rideOff: !activeRun.rideOff || undefined };
    // Mid-run the other version would fall behind, so only the save screen can swap back.
    const other = activeRun.status === 'paused' ? { ...activeRun, rideOff: undefined } : null;
    rideWatch = newWatch();
    set({ activeRun: next, rideHeld: other });
    saveActiveRun(next, other);
  },

  pauseRun: () => {
    const { activeRun, rideHeld } = get();
    if (!activeRun || activeRun.status !== 'active') return;
    const now = Date.now();
    const pause = (run: RunSession): RunSession => ({
      ...run, status: 'paused',
      lastPausedAt: run.autoPausedAt ?? now,
      autoPausedAt: undefined, isAutoPaused: false, inVehicle: undefined, currentSpeed: 0, currentPace: 0,
    });
    const paused = pause(activeRun);
    const held = rideHeld && pause(rideHeld);
    set({ activeRun: paused, rideHeld: held });
    saveActiveRun(paused, held);
  },

  resumeRun: () => {
    const { activeRun, rideHeld } = get();
    if (!activeRun?.lastPausedAt) return;
    const now = Date.now();
    const resume = (run: RunSession): RunSession => ({
      ...run, status: 'active',
      pausedTime: run.pausedTime + (now - (run.lastPausedAt ?? now)) / 1000,
      lastPausedAt: undefined, needsAnchor: true,
    });
    const resumed = resume(activeRun);
    const held = rideHeld && resume(rideHeld);
    rideWatch = newWatch();
    set({ activeRun: resumed, rideHeld: held });
    saveActiveRun(resumed, held);
  },

  completeRun: (details) => {
    const { activeRun, shoes, runs, runningPRs, runAchievements } = get();
    if (!activeRun) return;
    const now = Date.now();
    const endedAt = activeRun.lastPausedAt ?? activeRun.autoPausedAt ?? now;
    const startMs = new Date(activeRun.startTime).getTime();
    const activeDuration = Math.max(0, (endedAt - startMs) / 1000 - activeRun.pausedTime);
    const { distance } = activeRun;

    const splits = [...activeRun.splits];
    const rest = distance - splits.length;
    if (rest >= 0.05) {
      const duration = Math.max(1, activeDuration - splits.reduce((t, sp) => t + sp.duration, 0));
      splits.push({ km: splits.length + 1, duration, pace: duration / 60 / rest, distance: rest });
    }

    const { lastPausedAt, autoPausedAt, isAutoPaused, lastMovedAt, needsAnchor, altSmooth, altRef, inVehicle, rideOff, ...kept } = activeRun;
    const completed: RunSession = {
      ...kept, ...details,
      status: 'completed',
      endTime: new Date(endedAt).toISOString(),
      duration: (endedAt - startMs) / 1000,
      activeDuration,
      splits,
      avgPace: distance > 0.02 ? activeDuration / 60 / distance : 0,
      avgSpeed: activeDuration > 0 ? (distance / activeDuration) * 3600 : 0,
      bestEfforts: computeEfforts({ ...activeRun, activeDuration }),
      route: simplifyRoute(activeRun.route),
    };

    set({
      runs: [completed, ...runs],
      activeRun: null,
      rideHeld: null,
      shoes: shoes.map((sh) => sh.id === completed.shoeId
        ? { ...sh, totalDistance: sh.totalDistance + distance, totalRuns: sh.totalRuns + 1 } : sh),
    });
    get().refreshDerived();

    const hadBadge = new Set(runAchievements.filter((a) => a.unlockedAt).map((a) => a.id));
    set({
      lastRunResult: {
        id: completed.id,
        prs: get().runningPRs
          .filter((p) => p.runId === completed.id && runningPRs.some((o) => o.distance === p.distance))
          .map((p) => p.distance),
        badges: get().runAchievements.filter((a) => a.unlockedAt && !hadBadge.has(a.id)),
      },
    });
    if (completed.route.length > 0) {
      saveRoute(completed.id, completed.route);
    }
    clearActiveRun();
    get().flush();
  },

  discardRun: () => {
    set({ activeRun: null, rideHeld: null });
    clearActiveRun();
  },

  clearRunResult: () => set({ lastRunResult: null }),

  deleteRun: (id) => {
    forget(set, get, id);
    const run = get().runs.find((r) => r.id === id);
    if (!run) return;
    set((s) => ({
      runs: s.runs.filter((r) => r.id !== id),
      shoes: s.shoes.map((sh) => sh.id === run.shoeId ? {
        ...sh,
        totalDistance: Math.max(0, sh.totalDistance - run.distance),
        totalRuns: Math.max(0, sh.totalRuns - 1),
      } : sh),
    }));
    deleteRoutes([id]);
    get().refreshDerived();
  },
} satisfies Partial<AppState>);
