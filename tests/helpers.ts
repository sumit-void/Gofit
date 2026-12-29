import { shiftDay } from '../src/lib/dates';
import { applyFix } from '../src/lib/runEngine';
import { RunSession, Workout } from '../src/lib/types';

export const TODAY = '2026-12-29';
export const START = Date.parse('2026-12-29T01:00:00Z');
export const ago = (days: number) => shiftDay(TODAY, -days);

export function liveRun(over: Partial<RunSession> = {}): RunSession {
  return {
    id: 'live', date: TODAY, startTime: new Date(START).toISOString(), distance: 0, duration: 0, activeDuration: 0,
    avgPace: 0, avgSpeed: 0, maxSpeed: 0, calories: 0, route: [], splits: [], status: 'active', runType: 'easy',
    activityType: 'run', elevationGain: 0, elevationLoss: 0, pausedTime: 0, currentSpeed: 0, currentPace: 0, ...over,
  };
}

function gaussian(seed: number) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
}

/** Feeds one GPS fix per second with drifting error, like a phone in a city. */
export function simulate(run: RunSession, seconds: number, speedAt: (s: number) => number, opts: {
  noiseM?: number; autoPause?: boolean; from?: number; startM?: number;
} = {}) {
  const { noiseM = 0, autoPause = false, from = 0, startM = 0 } = opts;
  const g = gaussian(7);
  let x = startM, nx = 0, ny = 0, alt = 0, out = run;
  for (let s = from; s < from + seconds; s++) {
    x += speedAt(s);
    nx = nx * 0.95 + g() * noiseM * 0.31;
    ny = ny * 0.95 + g() * noiseM * 0.31;
    alt = alt * 0.9 + g() * (noiseM ? 1.5 : 0);
    out = applyFix(out, {
      latitude: 12.97 + (x + nx) / 111195, longitude: 77.59 + ny / 108360, altitude: 900 + alt,
      timestamp: START + s * 1000, accuracy: 8, speed: speedAt(s),
    }, { autoPause, autoPauseSpeed: 1, weightKg: 70 });
  }
  return out;
}

export const pastRun = (daysAgo: number, km: number, pace = 6, effort?: number) => liveRun({
  id: `r${daysAgo}`, date: ago(daysAgo), startTime: `${ago(daysAgo)}T01:00:00Z`, status: 'completed',
  distance: km, avgPace: pace, activeDuration: km * pace * 60, perceivedEffort: effort,
});

export const pastWorkout = (daysAgo: number, exerciseId: string, weight: number, reps: number[]): Workout => ({
  id: `w${daysAgo}`, name: 'Test', date: ago(daysAgo), startTime: `${ago(daysAgo)}T01:00:00Z`, endTime: `${ago(daysAgo)}T02:00:00Z`,
  exercises: [{ id: 'e', exerciseId, exerciseName: exerciseId, sets: reps.map((r, i) => ({ id: `${i}`, weight, reps: r, completed: true })) }],
});
