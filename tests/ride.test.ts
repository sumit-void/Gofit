import { describe, expect, it } from 'vitest';
import { humanlyPossible } from '../src/lib/records';
import { newWatch, trackFix } from '../src/lib/ride';
import { computeRunningPRs } from '../src/lib/stats';
import { ActivityType, RunSession } from '../src/lib/types';
import { liveRun, pastRun, START } from './helpers';

type Leg = { s: number; kmh: number; cadence: number; /** no GPS, like a tunnel */ dark?: boolean };
const run = (s: number, kmh = 10): Leg => ({ s, kmh, cadence: 160 });
const ride = (s: number, kmh: number): Leg => ({ s, kmh, cadence: 0 });

/** Plays a journey through the app second by second, with wobbling GPS. */
function journey(legs: Leg[], o: { sensor?: boolean; activity?: ActivityType; lag?: number; check?: boolean } = {}) {
  const { sensor = true, activity = 'run', lag = 0, check = true } = o;
  let state = { watch: newWatch(), run: liveRun({ activityType: activity }), held: null as RunSession | null };
  const steps: number[] = [0];
  const events: string[] = [];
  let x = 0, sec = 0, seed = 7, nx = 0, ny = 0;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  for (const leg of legs) {
    for (let i = 0; i < leg.s; i++) {
      sec++;
      x += leg.kmh / 3.6;
      steps.push(steps[steps.length - 1] + leg.cadence / 60);
      if (leg.dark) continue;
      // Real GPS error drifts slowly; it doesn't jump to a new place every second.
      nx = nx * 0.95 + rnd() * 2; ny = ny * 0.95 + rnd() * 2;
      const at = START + sec * 1000;
      const out = trackFix(state.watch, state.run, state.held, {
        latitude: 12.97 + (x + nx) / 111195, longitude: 77.59 + ny / 108360, timestamp: at, accuracy: 8, speed: leg.kmh / 3.6,
      }, { autoPause: false, autoPauseSpeed: 1, weightKg: 70, rideCheck: check }, (ms) => {
        if (!sensor) return null;
        return steps[Math.max(0, Math.min(sec - lag, Math.round((ms - START) / 1000)))] ?? 0;
      }, at);
      if (out.event) events.push(`${out.event}@${sec}`);
      state = out;
    }
  }
  return { ...state, events, kinds: events.map((e) => e.split('@')[0]) };
}

describe('telling a run from a ride', () => {
  it('measures a plain run correctly in this simulation', () => expect(journey([run(600)]).run.distance).toBeCloseTo(1.667, 1));
  it.each([['slow train', 22], ['crawling bus', 13], ['scooter', 34], ['fast train', 90]])('spots a %s with the step sensor', (_, kmh) => {
    const j = journey([run(600), ride(600, kmh)]);
    expect(j.kinds).toEqual(['vehicle']);
    expect(j.run.distance).toBeGreaterThan(1.58);
    expect(j.run.distance).toBeLessThan(1.75);
  });
  it('carries on by itself after the ride, without the ride', () => {
    const j = journey([run(600), ride(300, 28), run(600)]);
    expect(j.kinds).toEqual(['vehicle', 'on-foot']);
    expect(j.run.distance).toBeGreaterThan(3.2);
    expect(j.run.distance).toBeLessThan(3.45);
    expect(j.run.activeDuration).toBeLessThan(1230);
    expect(j.run.avgPace).toBeCloseTo(6, 0);
  });
  it('keeps the full version so a wrong guess can be undone', () => {
    const j = journey([run(600), ride(300, 28), run(600)]);
    expect(j.held!.distance).toBeCloseTo(3.33 + 2.33, 1);
  });
  it('handles a train that stops at stations', () => {
    const train = [20, 60, 80, 60, 20, 0].map((v) => ride(25, v));
    const j = journey([run(300), ...train, ...train, ...train, run(300)]);
    expect(j.kinds).toEqual(['vehicle', 'on-foot']);
    expect(j.run.distance).toBeLessThan(1.8);
  });
  it('is not fooled by walking inside a fast train', () => {
    expect(journey([run(300), { s: 300, kmh: 60, cadence: 100 }]).kinds).toEqual(['vehicle']);
  });
  it('notices a metro that loses GPS in a tunnel', () => {
    const j = journey([run(300), { ...ride(300, 30), dark: true }, ride(60, 20)]);
    expect(j.kinds).toEqual(['vehicle']);
    expect(j.run.distance).toBeLessThan(1);
  });
  it.each([
    ['easy run', [run(1800, 9)]], ['fast 5K', [run(900, 20)]], ['sprint repeats', Array.from({ length: 8 }, () => [run(25, 30), run(90, 7)]).flat()],
    ['stops at lights', [run(300), ride(60, 0), run(300), ride(90, 0), run(300)]], ['slow walk', [{ s: 1200, kmh: 4, cadence: 95 }]],
  ] as [string, Leg[]][])('leaves a real %s alone', (_, legs) => {
    for (const sensor of [true, false]) expect(journey(legs, { sensor }).events).toEqual([]);
  });
  it('waits for a step sensor that reports late', () => {
    expect(journey([run(1200)], { lag: 10 }).events).toEqual([]);
  });
  it('still catches faster rides without a step sensor', () => {
    expect(journey([run(600), ride(300, 32)], { sensor: false }).kinds).toEqual(['vehicle']);
    expect(journey([run(600), ride(300, 32), run(300)], { sensor: false }).kinds).toEqual(['vehicle', 'on-foot']);
  });
  it('lets a cyclist go fast, but not a car on the highway', () => {
    expect(journey([ride(900, 38)], { activity: 'bike' }).events).toEqual([]);
    expect(journey([ride(600, 30), ride(200, 85), ride(120, 24)], { activity: 'bike' }).kinds).toEqual(['vehicle', 'on-foot']);
  });
  it('can be switched off', () => expect(journey([run(300), ride(300, 28)], { check: false }).events).toEqual([]));
});

describe('record protection', () => {
  it('knows what a person can do', () => {
    expect([humanlyPossible(1, 120), humanlyPossible(1, 133), humanlyPossible(5, 600), humanlyPossible(5, 1200), humanlyPossible(42.195, 7230), humanlyPossible(30, 3600)]).toEqual([false, true, false, true, true, false]);
  });
  it('never makes a train ride a record, and keeps the real one', () => {
    const prs = computeRunningPRs([pastRun(9, 5, 5.5), pastRun(1, 12, 1.9)]);
    expect(prs.every((p) => p.runId === 'r9')).toBe(true);
    expect(prs.map((p) => p.distance)).toEqual(['1km', '5km', 'longest']);
  });
});
