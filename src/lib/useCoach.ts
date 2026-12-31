import { useMemo } from 'react';
import { router } from 'expo-router';
import { gymTemplates } from '../data/templates';
import { planToday, RunPlan } from './coach';
import { useToday } from './dates';
import { activities, readDiscipline } from './discipline';
import { useStore } from './store';
import { Commitment, WorkoutTemplate } from './types';

export function useTodayPlan() {
  const today = useToday();
  const profile = useStore((s) => s.profile);
  const runs = useStore((s) => s.runs);
  const workouts = useStore((s) => s.workouts);
  const custom = useStore((s) => s.templates);
  return useMemo(
    () => planToday(profile, runs, workouts, gymTemplates(custom), today),
    [profile, runs, workouts, custom, today],
  );
}

export function useDiscipline() {
  const today = useToday();
  const commitment = useStore((s) => s.profile.commitment);
  const runs = useStore((s) => s.runs);
  const workouts = useStore((s) => s.workouts);
  return useMemo(() => (commitment ? readDiscipline(commitment, activities(runs, workouts), today) : null), [commitment, runs, workouts, today]);
}

export function updateCommitment(change: Partial<Commitment>) {
  const { profile, updateProfile } = useStore.getState();
  if (profile.commitment) updateProfile({ commitment: { ...profile.commitment, ...change } });
}

export function beginRun(plan?: RunPlan) {
  useStore.setState({ runRequested: true, runPlan: plan ?? null });
  router.navigate('/(tabs)/run');
}

export function beginWorkout(template: WorkoutTemplate) {
  useStore.getState().startWorkout(template.name, template);
  router.navigate('/(tabs)/gym');
}
