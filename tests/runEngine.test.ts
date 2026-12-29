import { describe, expect, it } from 'vitest';
import { applyFix, bestEffort, packRoute, simplifyRoute, unpackRoute } from '../src/lib/runEngine';
import { liveRun, simulate, START } from './helpers';

describe('GPS engine', () => {
  it('measures a clean 5 km run', () => {
    const run = simulate(liveRun(), 1680, () => 3);
    expect(run.distance).toBeCloseTo(5, 1);
    expect(run.splits).toHaveLength(5);
    expect(run.splits[2].duration).toBeCloseTo(333, -1);
  });
  it('stays within 4% with noisy GPS', () => {
    const run = simulate(liveRun(), 1668, () => 3, { noiseM: 3 });
    expect(Math.abs(run.distance - 5) / 5).toBeLessThan(0.04);
    expect(run.elevationGain).toBeLessThan(30);
  });
  it('adds no distance while standing still', () => {
    expect(simulate(liveRun(), 600, () => 0, { noiseM: 3 }).distance).toBeLessThan(0.03);
  });
  it('auto-pause stops the clock during a five minute stop', () => {
    const run = simulate(liveRun(), 1500, (s) => (s >= 600 && s < 900 ? 0 : 3), { noiseM: 1, autoPause: true });
    expect(Math.abs(run.activeDuration - 1200)).toBeLessThan(10);
  });
  it('ignores an impossible jump', () => {
    const run = simulate(liveRun(), 100, () => 3);
    const jumped = applyFix(run, { latitude: 13.2, longitude: 77.59, timestamp: START + 101000, accuracy: 10 }, { autoPause: false, autoPauseSpeed: 1, weightKg: 70 });
    expect(jumped.distance).toBe(run.distance);
  });
  it('does not count ground covered while paused', () => {
    const first = simulate(liveRun(), 300, () => 3);
    const resumed = { ...first, pausedTime: 300, needsAnchor: true };
    expect(simulate(resumed, 300, () => 3, { from: 600, startM: 1400 }).distance).toBeCloseTo(1.8, 1);
  });
  it('finds the fastest kilometre inside a longer run', () => {
    const run = simulate(liveRun(), 2400, (s) => (s < 1200 ? 2.5 : 4));
    expect(Math.abs(bestEffort(run.route, 1)! - 250)).toBeLessThan(4);
  });
  it('shrinks routes for storage without losing distance', () => {
    const run = simulate(liveRun(), 1668, () => 3, { noiseM: 3 });
    const small = simplifyRoute(run.route);
    expect(small.length).toBeLessThan(run.route.length / 2);
    expect(unpackRoute(packRoute(small), START).at(-1)!.d).toBeCloseTo(run.distance, 2);
  });
});
