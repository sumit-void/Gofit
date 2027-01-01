import { applyFix, GpsFix, haversine, MAX_ACCURACY_M } from './runEngine';
import { ActivityType, RunSession } from './types';

/*
 * Notices when a "run" is really a train, bus, car or scooter.
 * Speed alone can't tell a crawling train from a fast runner, so this asks two questions:
 * are there footsteps, and could a person keep this speed up for half a minute?
 */
const WINDOW_MS = 30000;
/** Step counts can arrive ten seconds late, so a suspicion has to last before it counts. */
const SURE_AFTER_MS = 12000;
const SURE_AFTER_WALL_MS = 6000;
const RESUME_MS = 20000;
const RESUME_BLIND_MS = 60000;
const KEEP_MS = 90000;
/** Steps a minute. Walking is about 100 and running 160; a bumpy ride makes a few. */
const ON_FOOT_CADENCE = 25;
/** Faster than standing GPS drift and a slow stroll. */
const MOVING_KMH = 9;

/** Speeds nobody holds for half a minute: without step data, and even with it. */
const TOO_FAST: Record<ActivityType, { blind: number; always: number }> = {
  run: { blind: 25, always: 32 }, walk: { blind: 16, always: 25 }, hike: { blind: 16, always: 25 }, bike: { blind: 75, always: 75 },
};

/** Total steps up to a moment, or null when the phone can't tell. */
export type StepsAt = (ms: number) => number | null;

interface Sample { t: number; lat: number; lng: number }

export interface RideWatch {
  runId: string;
  samples: Sample[];
  snapshots: { t: number; run: RunSession }[];
  suspect: { t: number; wall: number; from: number; noSteps: boolean } | null;
}

export const newWatch = (runId = ''): RideWatch => ({ runId, samples: [], snapshots: [], suspect: null });

export interface RideStep {
  watch: RideWatch;
  run: RunSession;
  /** The same run with everything counted, kept so a wrong guess can be undone. */
  held: RunSession | null;
  event: 'vehicle' | 'on-foot' | null;
}

type EngineOptions = Parameters<typeof applyFix>[2];

/** What happened since `back` ms ago. A tunnel leaves a hole, so the real time span is used. */
function since(samples: Sample[], back: number, stepsAt: StepsAt) {
  const now = samples[samples.length - 1];
  let from: Sample | undefined;
  for (const s of samples) { if (s.t <= now.t - back) from = s; else break; }
  if (!from) return null;
  const minutes = (now.t - from.t) / 60000;
  const a = stepsAt(from.t);
  const b = stepsAt(now.t);
  return {
    from: from.t,
    kmh: haversine(from.lat, from.lng, now.lat, now.lng) / (minutes / 60),
    cadence: a === null || b === null ? null : (b - a) / minutes,
  };
}

/** When the last real walking or running ended, so none of it is thrown away. */
function lastOnFoot(samples: Sample[], from: number, stepsAt: StepsAt): number {
  for (let i = samples.length - 1; i >= 0 && samples[i].t > from; i--) {
    const b = stepsAt(samples[i].t);
    const a = stepsAt(samples[i].t - 10000);
    if (a !== null && b !== null && b - a >= 10) return samples[i].t;
  }
  return from;
}

export function trackFix(
  prev: RideWatch, run: RunSession, held: RunSession | null, fix: GpsFix,
  opts: EngineOptions & { rideCheck: boolean }, stepsAt: StepsAt, wall: number = Date.now(),
): RideStep {
  const nextHeld = held && applyFix(held, fix, opts);
  if (run.status !== 'active' || run.rideOff || !opts.rideCheck) {
    return { watch: newWatch(run.id), run: applyFix(run, fix, opts), held: nextHeld, event: null };
  }
  const watch = prev.runId === run.id ? prev : newWatch(run.id);
  const last = watch.samples[watch.samples.length - 1];
  if ((fix.accuracy ?? 0) > MAX_ACCURACY_M || (last && fix.timestamp <= last.t)) {
    return { watch, run: run.inVehicle ? run : applyFix(run, fix, opts), held: nextHeld, event: null };
  }

  const now = fix.timestamp;
  const all = [...watch.samples, { t: now, lat: fix.latitude, lng: fix.longitude }];
  // Always keep one sample older than the window, however long the gap before it was.
  const firstNeeded = Math.max(0, all.findIndex((s) => s.t > now - KEEP_MS) - 1);
  const samples = all.slice(firstNeeded);

  if (run.inVehicle) {
    const w = since(samples, RESUME_MS, stepsAt);
    // Pedalling barely registers as steps, so a cyclist is judged by speed alone.
    const bike = run.activityType === 'bike';
    const blind = w && (bike || w.cadence === null) ? since(samples, RESUME_BLIND_MS, stepsAt) : null;
    const onFoot = !bike && w?.cadence != null
      ? w.cadence >= 60 && w.kmh < TOO_FAST[run.activityType].blind
      : !!blind && blind.kmh > 3 && blind.kmh < (bike ? 45 : 14);
    if (!onFoot) return { watch: { ...watch, samples }, run, held: nextHeld, event: null };
    const back: RunSession = {
      ...run, inVehicle: undefined, isAutoPaused: false, autoPausedAt: undefined, needsAnchor: true, lastMovedAt: now,
      pausedTime: run.pausedTime + Math.max(0, now - (run.autoPausedAt ?? now)) / 1000,
    };
    return { watch: newWatch(run.id), run: applyFix(back, fix, opts), held: nextHeld, event: 'on-foot' };
  }

  const next = applyFix(run, fix, opts);
  const w = since(samples, WINDOW_MS, stepsAt);
  const limit = TOO_FAST[run.activityType];
  const noSteps = !!w && run.activityType !== 'bike' && w.cadence !== null && w.cadence < ON_FOOT_CADENCE && w.kmh > MOVING_KMH;
  const tooFast = !!w && w.kmh > (w.cadence === null ? limit.blind : limit.always);
  const suspect = w && (noSteps || tooFast) ? watch.suspect ?? { t: now, wall, from: w.from, noSteps } : null;

  if (suspect && now - suspect.t >= SURE_AFTER_MS && wall - suspect.wall >= SURE_AFTER_WALL_MS) {
    const rideStart = noSteps ? lastOnFoot(samples, suspect.from, stepsAt) : suspect.from;
    const before = [...watch.snapshots].reverse().find((s) => s.t <= rideStart)?.run ?? watch.snapshots[0]?.run ?? run;
    const clean: RunSession = {
      ...before, inVehicle: true, isAutoPaused: true, autoPausedAt: before.autoPausedAt ?? rideStart, currentSpeed: 0, currentPace: 0,
    };
    return { watch: { ...newWatch(run.id), samples: [samples[samples.length - 1]] }, run: clean, held: nextHeld ?? next, event: 'vehicle' };
  }

  const newest = watch.snapshots[watch.snapshots.length - 1];
  const shots = newest && now - newest.t < 2000 ? watch.snapshots : [...watch.snapshots, { t: now, run: next }];
  // One from before the oldest sample has to stay, or a ride through a tunnel can't be rewound.
  const snapshots = shots.slice(Math.max(0, shots.findIndex((s) => s.t > samples[0].t) - 1));
  return { watch: { runId: run.id, samples, snapshots, suspect }, run: next, held: nextHeld, event: null };
}
