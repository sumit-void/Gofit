import type { LiveState } from '../native';
import { activityNoun } from './activities';
import { formatDuration, formatPace } from './calculators';
import { intervalAt } from './intervals';
import { activeSeconds } from './runEngine';
import { colors } from './theme';
import { RunSession, Workout } from './types';

export function runState(run: RunSession, now: number): LiveState {
  const active = activeSeconds(run, now);
  const frozen = run.status === 'paused' || !!run.autoPausedAt;
  const km = run.distance.toFixed(2);
  if (run.inVehicle) {
    return {
      kind: 'run', title: `Looks like a ride, paused at ${km} km`, text: `I'll carry on when you're ${run.activityType === 'bike' ? 'riding' : 'on foot'} again.`, chip: 'Paused',
      progress: -1, clockAt: 0, countDown: false, color: colors.status.warning,
      actions: [{ id: 'stillRunning', label: run.activityType === 'bike' ? 'I\'m still riding' : 'I\'m on foot' }, { id: 'pause', label: 'Pause' }],
    };
  }
  const pace = run.activityType === 'bike' ? `${run.avgSpeed.toFixed(1)} km/h` : `${formatPace(run.avgPace)} /km`;
  const interval = run.intervals ? intervalAt(run.intervals, active) : null;

  const parts = [frozen ? formatDuration(active) : null, pace];
  if (interval?.step) parts.push(`${interval.step.label}, ${formatDuration(interval.left)} left`);
  else if (run.goalKm) parts.push(run.distance >= run.goalKm ? 'Goal reached' : `${(run.goalKm - run.distance).toFixed(1)} km to go`);

  return {
    kind: 'run',
    title: `${frozen ? `${activityNoun(run.activityType)} paused, ` : ''}${km} km`,
    text: parts.filter(Boolean).join('  ·  '),
    chip: `${run.distance.toFixed(1)} km`,
    progress: interval?.step ? Math.round(interval.progress * 100) : run.goalKm ? Math.min(100, Math.round((run.distance / run.goalKm) * 100)) : -1,
    clockAt: frozen ? 0 : now - active * 1000,
    countDown: false,
    color: frozen ? colors.status.warning : colors.brand.blue,
    actions: [run.status === 'paused' ? { id: 'resume', label: 'Resume' } : { id: 'pause', label: 'Pause' }],
  };
}

export function nextSet(w: Workout): { exercise: number; set: number } | null {
  for (let e = 0; e < w.exercises.length; e++) {
    const s = w.exercises[e].sets.findIndex((x) => !x.completed);
    if (s >= 0) return { exercise: e, set: s };
  }
  return null;
}

export function gymState(w: Workout, restEndsAt: number | null, now: number): LiveState {
  const sets = w.exercises.flatMap((e) => e.sets);
  const done = sets.filter((s) => s.completed).length;
  const next = nextSet(w);
  const resting = !!restEndsAt && restEndsAt > now;
  const ex = next && w.exercises[next.exercise];
  const set = ex && next && ex.sets[next.set];
  const upNext = ex && set ? `${ex.exerciseName}, set ${next!.set + 1} of ${ex.sets.length}: ${set.weight ? `${set.weight} kg × ` : ''}${set.reps}` : 'All sets done. Finish in the app.';
  return {
    kind: 'gym',
    title: resting ? 'Rest' : w.name,
    text: resting ? `Next: ${upNext}` : upNext,
    chip: resting ? 'Rest' : sets.length ? `${done}/${sets.length}` : 'Gym',
    progress: sets.length ? Math.round((done / sets.length) * 100) : -1,
    clockAt: resting ? restEndsAt! : new Date(w.startTime).getTime(),
    countDown: resting,
    color: resting ? colors.brand.blue : colors.accent.green,
    actions: resting ? [{ id: 'skipRest', label: 'Skip rest' }] : next && set?.reps ? [{ id: 'setDone', label: 'Set done' }] : [],
  };
}
