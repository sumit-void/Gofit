import { describe, expect, it } from 'vitest';
import { toGpx } from '../src/lib/gpx';
import { flatten, intervalAt, PRESETS, totalSeconds } from '../src/lib/intervals';
import { gymState, nextSet, runState } from '../src/lib/liveState';
import { mergeBuckets, walkMinutes } from '../src/lib/stepStats';
import { isNewer, readRelease } from '../src/lib/versions';
import { liveRun, pastRun, pastWorkout, simulate, START, TODAY } from './helpers';

describe('steps', () => {
  const nine = new Date(2026, 11, 29, 9).getTime();
  it('puts buckets in the right local hour and day', () => {
    const s = mergeBuckets({}, [{ start: nine, steps: 1200, meters: 900 }, { start: nine + 3600000, steps: 800, meters: 0 }], 70);
    expect(s[TODAY]).toMatchObject({ steps: 2000, meters: 1476 });
    expect(s[TODAY].hours[9]).toBe(1200);
  });
  it('never lets a partial read lower a saved count', () => {
    const s = mergeBuckets({}, [{ start: nine, steps: 1200, meters: 900 }], 70);
    expect(mergeBuckets(s, [{ start: nine, steps: 300, meters: 200 }], 70)[TODAY].steps).toBe(1200);
  });
  it('does not count a recorded run as walking', () => {
    const s = mergeBuckets({}, [{ start: nine, steps: 6000, meters: 0 }], 70);
    expect(walkMinutes(s[TODAY], [], TODAY)).toBe(60);
    expect(walkMinutes(s[TODAY], [{ ...pastRun(0, 5), activeDuration: 1800 }], TODAY)).toBe(12);
  });
});

describe('intervals', () => {
  const steps = flatten(PRESETS[1]);
  it('runs warm-up, repeats and cool-down in order', () => {
    expect(steps[0].type).toBe('warmup');
    expect(steps.at(-1)!.type).toBe('cooldown');
    expect(steps.at(-2)!.type).toBe('run');
    expect(steps.filter((s) => s.type === 'run')).toHaveLength(8);
  });
  it('knows where you are', () => {
    expect(intervalAt(steps, 0)).toMatchObject({ index: 0, left: 600 });
    expect(intervalAt(steps, 630).step!.label).toBe('Fast 1 of 8');
    expect(intervalAt(steps, 630).left).toBe(30);
    expect(intervalAt(steps, totalSeconds(steps)).step).toBeNull();
  });
});

describe('live notification', () => {
  it('shows distance with a clock that matches active time', () => {
    const run = simulate(liveRun({ goalKm: 1 }), 200, () => 3);
    const s = runState(run, START + 200000);
    expect(s).toMatchObject({ chip: '0.6 km', progress: 59, actions: [{ id: 'pause', label: 'Pause' }] });
    expect(s.clockAt).toBe(START);
  });
  it('freezes the clock when paused', () => {
    const s = runState({ ...liveRun(), status: 'paused', lastPausedAt: START + 60000 }, START + 90000);
    expect(s).toMatchObject({ clockAt: 0, actions: [{ id: 'resume', label: 'Resume' }] });
    expect(s.text).toContain('1:00');
  });
  it('walks through a workout set by set', () => {
    const w = pastWorkout(0, 'bench_press', 60, [8, 8]);
    w.exercises[0].sets[1].completed = false;
    expect(nextSet(w)).toEqual({ exercise: 0, set: 1 });
    expect(gymState(w, null, START)).toMatchObject({ chip: '1/2', progress: 50, countDown: false });
    expect(gymState(w, START + 60000, START)).toMatchObject({ title: 'Rest', clockAt: START + 60000, countDown: true });
    w.exercises[0].sets[1].completed = true;
    expect(gymState(w, null, START).actions).toEqual([]);
  });
});

describe('updates', () => {
  const release = (over = {}) => ({ tag_name: 'v1.3.0', assets: [{ name: 'GoFit-arm64.apk', browser_download_url: 'https://x/y.apk', digest: `sha256:${'a'.repeat(64)}`, size: 45e6 }], ...over });
  it('compares versions as numbers', () => {
    expect(isNewer('1.10.0', '1.9.9')).toBe(true);
    expect(isNewer('v1.2.0', '1.2.0')).toBe(false);
    expect(isNewer('1.1.9', '1.2.0')).toBe(false);
  });
  it('only accepts a published APK with a checksum', () => {
    expect(readRelease(release())).toMatchObject({ version: '1.3.0', sizeMb: 45 });
    expect(readRelease(release({ prerelease: true }))).toBeNull();
    expect(readRelease(release({ assets: [{ name: 'a.apk', browser_download_url: '', size: 1 }] }))).toBeNull();
    expect(readRelease(release({ assets: [] }))).toBeNull();
  });
});

it('exports a GPX file with pauses and safe names', () => {
  const run = { ...simulate(liveRun(), 60, () => 3), title: 'Hills & <fun>' };
  run.route = run.route.map((p, i) => (i === 5 ? { ...p, gap: true } : p));
  const gpx = toGpx(run);
  expect(gpx.match(/<trkseg>/g)).toHaveLength(2);
  expect(gpx).toContain('Hills &amp; &lt;fun&gt;');
  expect(gpx.match(/<trkpt /g)!.length).toBe(run.route.length);
});
