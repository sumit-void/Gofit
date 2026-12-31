import { IntervalStep, IntervalWorkout } from './types';

const min = (m: number) => Math.round(m * 60);

export const PRESETS: IntervalWorkout[] = [
  { id: 'first', name: 'Run and walk', repeats: 8, steps: [
    { type: 'run', label: 'Easy run', durationSeconds: 60 }, { type: 'recover', label: 'Walk', durationSeconds: 90 },
  ], warmupSeconds: min(5), cooldownSeconds: min(5) },
  { id: 'speed', name: 'Short and fast', repeats: 8, steps: [
    { type: 'run', label: 'Fast', durationSeconds: 60 }, { type: 'recover', label: 'Easy jog', durationSeconds: 90 },
  ], warmupSeconds: min(10), cooldownSeconds: min(5) },
  { id: 'threshold', name: 'Long repeats', repeats: 4, steps: [
    { type: 'run', label: 'Hard but steady', durationSeconds: min(4) }, { type: 'recover', label: 'Easy jog', durationSeconds: min(2) },
  ], warmupSeconds: min(10), cooldownSeconds: min(5) },
];

/** The full session in order. The last recovery is dropped because the cool-down follows it. */
export function flatten(w: IntervalWorkout): IntervalStep[] {
  const main = Array.from({ length: w.repeats }, (_, i) =>
    w.steps.map((s) => ({ ...s, label: s.type === 'run' ? `${s.label} ${i + 1} of ${w.repeats}` : s.label }))).flat();
  if (w.cooldownSeconds && main.at(-1)?.type === 'recover') main.pop();
  return [
    ...(w.warmupSeconds ? [{ type: 'warmup' as const, label: 'Warm up', durationSeconds: w.warmupSeconds }] : []),
    ...main,
    ...(w.cooldownSeconds ? [{ type: 'cooldown' as const, label: 'Cool down', durationSeconds: w.cooldownSeconds }] : []),
  ];
}

export const totalSeconds = (steps: IntervalStep[]) => steps.reduce((t, s) => t + (s.durationSeconds ?? 0), 0);

export interface IntervalState { index: number; step: IntervalStep | null; next: IntervalStep | null; left: number; progress: number }

export function intervalAt(steps: IntervalStep[], seconds: number): IntervalState {
  let start = 0;
  for (let i = 0; i < steps.length; i++) {
    const length = steps[i].durationSeconds ?? 0;
    if (seconds < start + length) {
      return { index: i, step: steps[i], next: steps[i + 1] ?? null, left: Math.ceil(start + length - seconds), progress: (seconds - start) / length };
    }
    start += length;
  }
  return { index: steps.length, step: null, next: null, left: 0, progress: 1 };
}
