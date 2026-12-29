import { ActivityType, RoutePoint, RunSession, RunSplit } from './types';

export interface GpsFix {
  latitude: number;
  longitude: number;
  timestamp: number;
  altitude?: number;
  accuracy?: number;
  speed?: number;
}

export const MAX_ACCURACY_M = 35;
const AUTO_PAUSE_AFTER_MS = 6000;
const PACE_WINDOW_S = 25;
const ELEVATION_STEP_M = 6;
const DRIFT_KMH = 1.5;

const MAX_SPEED_KMH: Record<ActivityType, number> = { run: 36, walk: 15, hike: 15, bike: 90 };
const KCAL_PER_KG_KM: Record<ActivityType, number> = { run: 1.036, walk: 0.75, hike: 0.95, bike: 0.4 };

export function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function activeSeconds(run: RunSession, now: number): number {
  const frozenAt = run.lastPausedAt ?? run.autoPausedAt;
  const end = frozenAt ? Math.min(frozenAt, now) : now;
  return Math.max(0, (end - new Date(run.startTime).getTime()) / 1000 - run.pausedTime);
}

export function applyFix(
  run: RunSession, fix: GpsFix,
  opts: { autoPause: boolean; autoPauseSpeed: number; weightKg: number },
): RunSession {
  if (run.status !== 'active') return run;
  if (fix.accuracy !== undefined && fix.accuracy > MAX_ACCURACY_M) return run;

  const now = fix.timestamp;
  const last = run.route[run.route.length - 1];
  if (now < new Date(run.startTime).getTime() - 2000 || (last && now <= last.timestamp)) return run;

  const makePoint = (d: number, t: number, gap?: boolean): RoutePoint => ({
    latitude: fix.latitude, longitude: fix.longitude, timestamp: now, altitude: fix.altitude, d, t, gap,
  });

  if (!last || run.needsAnchor) {
    return {
      ...run,
      route: [...run.route, makePoint(run.distance, activeSeconds(run, now), !!last)],
      needsAnchor: false,
      lastMovedAt: now,
      altSmooth: fix.altitude, altRef: fix.altitude,
    };
  }

  const segKm = haversine(last.latitude, last.longitude, fix.latitude, fix.longitude);
  const segSeconds = (now - last.timestamp) / 1000;
  const segKmh = (segKm / segSeconds) * 3600;
  const lastMovedAt = run.lastMovedAt ?? last.timestamp;

  if (segKmh > MAX_SPEED_KMH[run.activityType]) {
    // A long-standing disagreement with the anchor means the anchor was the bad point.
    return segSeconds > 20 ? { ...run, needsAnchor: true } : run;
  }

  // Standing still, GPS wanders a few metres; ignore movement smaller than its own uncertainty.
  const accuracy = fix.accuracy ?? 8;
  const jitterM = segKmh < DRIFT_KMH ? Math.min(25, Math.max(8, accuracy * 1.5)) : Math.min(12, Math.max(4, accuracy * 0.5));
  const jitterKm = jitterM / 1000;
  const speedKmh = fix.speed !== undefined && fix.speed >= 0 ? fix.speed * 3.6 : null;

  if (run.autoPausedAt) {
    const resumed = speedKmh !== null
      ? speedKmh >= opts.autoPauseSpeed && segKm * 1000 >= 4
      : segKm >= jitterKm;
    if (!resumed) return run;
    const pausedTime = run.pausedTime + (now - run.autoPausedAt) / 1000;
    const next = { ...run, pausedTime, autoPausedAt: undefined, isAutoPaused: false, lastMovedAt: now };
    return { ...next, route: [...run.route, makePoint(run.distance, activeSeconds(next, now), true)] };
  }

  if (segKm < jitterKm) {
    const idleMs = now - lastMovedAt;
    if (idleMs < AUTO_PAUSE_AFTER_MS) return run;
    const idle = { ...run, currentSpeed: 0, currentPace: 0 };
    if (!opts.autoPause) return idle;
    return { ...idle, autoPausedAt: lastMovedAt, isAutoPaused: true };
  }

  const moving = segKmh >= opts.autoPauseSpeed;
  const t = Math.max(activeSeconds(run, now), last.t ?? 0);
  const prevT = last.t ?? 0;
  const distance = run.distance + segKm;
  const route = [...run.route, makePoint(distance, t)];

  let { elevationGain, elevationLoss, altSmooth, altRef } = run;
  if (fix.altitude !== undefined) {
    altSmooth = altSmooth === undefined ? fix.altitude : altSmooth + 0.08 * (fix.altitude - altSmooth);
    altRef = altRef ?? altSmooth;
    const diff = altSmooth - altRef;
    if (Math.abs(diff) >= ELEVATION_STEP_M) {
      if (diff > 0) elevationGain += diff; else elevationLoss -= diff;
      altRef = altSmooth;
    }
  }

  const splits: RunSplit[] = [...run.splits];
  let splitTime = splits.reduce((s, sp) => s + sp.duration, 0);
  while (distance >= splits.length + 1) {
    const km = splits.length + 1;
    const crossing = prevT + ((km - run.distance) / segKm) * (t - prevT);
    const duration = Math.max(1, crossing - splitTime);
    splits.push({ km, duration, pace: duration / 60 });
    splitTime += duration;
  }

  let w = route.length - 1;
  while (w > 0 && t - (route[w - 1].t ?? 0) <= PACE_WINDOW_S && !route[w].gap) w--;
  const windowKm = distance - (route[w].d ?? distance);
  const windowS = t - (route[w].t ?? t);
  const hasWindow = windowS >= 4 && windowKm > 0;
  const currentSpeed = hasWindow ? (windowKm / windowS) * 3600 : run.currentSpeed;

  return {
    ...run, route, distance, splits, elevationGain, elevationLoss, altSmooth, altRef,
    lastMovedAt: moving ? now : lastMovedAt,
    activeDuration: t,
    duration: (now - new Date(run.startTime).getTime()) / 1000,
    avgPace: distance > 0.02 ? t / 60 / distance : 0,
    avgSpeed: t > 0 ? (distance / t) * 3600 : 0,
    currentSpeed,
    currentPace: currentSpeed > 0.5 ? 60 / currentSpeed : 0,
    maxSpeed: hasWindow && windowS >= 8 ? Math.max(run.maxSpeed, currentSpeed) : run.maxSpeed,
    calories: Math.round(distance * opts.weightKg * KCAL_PER_KG_KM[run.activityType]),
  };
}

/** Fastest time over any `km` stretch of the route, in seconds. */
export function bestEffort(route: RoutePoint[], km: number): number | null {
  let best: number | null = null;
  let j = 0;
  for (let i = 0; i < route.length; i++) {
    const startD = route[i].d ?? 0;
    const target = startD + km;
    while (j < route.length && (route[j].d ?? 0) < target) j++;
    if (j >= route.length) break;
    const a = route[j - 1];
    const b = route[j];
    const span = b.d! - a.d!;
    const end = a.t! + (span > 0 ? (target - a.d!) / span : 0) * (b.t! - a.t!);
    const time = end - (route[i].t ?? 0);
    if (best === null || time < best) best = time;
  }
  return best;
}

/** Drops points that don't change the line's shape so long routes stay small in storage. */
export function simplifyRoute(route: RoutePoint[], maxPoints = 500): RoutePoint[] {
  if (route.length <= 3) return route;
  const cos = Math.cos((route[0].latitude * Math.PI) / 180);
  const xy = route.map((p) => [p.longitude * cos * 111320, p.latitude * 110540]);

  const reduce = (toleranceM: number) => {
    const keep = new Uint8Array(route.length);
    const stack: [number, number][] = [];
    let from = 0;
    keep[0] = 1;
    for (let i = 1; i < route.length; i++) {
      if (route[i].gap || i === route.length - 1) {
        const to = route[i].gap ? i - 1 : i;
        keep[to] = 1; keep[i] = 1;
        stack.push([from, to]);
        from = i;
      }
    }
    while (stack.length) {
      const [a, b] = stack.pop()!;
      if (b - a < 2) continue;
      const dx = xy[b][0] - xy[a][0];
      const dy = xy[b][1] - xy[a][1];
      const len2 = dx * dx + dy * dy;
      let worst = -1;
      let worstI = a;
      for (let i = a + 1; i < b; i++) {
        const u = len2 ? Math.max(0, Math.min(1, ((xy[i][0] - xy[a][0]) * dx + (xy[i][1] - xy[a][1]) * dy) / len2)) : 0;
        const dist = Math.hypot(xy[i][0] - xy[a][0] - u * dx, xy[i][1] - xy[a][1] - u * dy);
        if (dist > worst) { worst = dist; worstI = i; }
      }
      if (worst > toleranceM) {
        keep[worstI] = 1;
        stack.push([a, worstI], [worstI, b]);
      }
    }
    // Keep a point at least every ~100 m so elevation and pace detail survive on straight roads.
    let lastD = route[0].d ?? 0;
    route.forEach((p, i) => {
      if (keep[i]) lastD = p.d ?? lastD;
      else if ((p.d ?? 0) - lastD >= 0.1) { keep[i] = 1; lastD = p.d!; }
    });
    return route.filter((_, i) => keep[i]);
  };

  let tolerance = 2;
  let out = reduce(tolerance);
  while (out.length > maxPoints && tolerance < 100) {
    tolerance *= 2;
    out = reduce(tolerance);
  }
  return out;
}

export function packRoute(route: RoutePoint[]): string {
  return JSON.stringify(route.map((p) => [
    Math.round(p.latitude * 1e5), Math.round(p.longitude * 1e5),
    p.altitude === undefined ? null : Math.round(p.altitude),
    Math.round((p.d ?? 0) * 1000), Math.round(p.t ?? 0), p.gap ? 1 : 0,
  ]));
}

export function unpackRoute(raw: string, startMs: number): RoutePoint[] {
  return (JSON.parse(raw) as (number | null)[][]).map(([lat, lng, alt, d, t, gap]) => ({
    latitude: lat! / 1e5, longitude: lng! / 1e5, altitude: alt ?? undefined,
    d: d! / 1000, t: t!, timestamp: startMs + t! * 1000, gap: gap === 1,
  }));
}
