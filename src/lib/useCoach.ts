import { useMemo } from 'react';
import { router } from 'expo-router';
import { gymTemplates } from '../data/templates';
import { planToday, RunPlan } from './coach';
import { useToday } from './dates';
import { useStore } from './store';
import { WorkoutTemplate } from './types';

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

export function beginRun(plan?: RunPlan) {
  useStore.setState({ runRequested: true, runPlan: plan ?? null });
  router.navigate('/(tabs)/run');
}

export function beginWorkout(template: WorkoutTemplate) {
  useStore.getState().startWorkout(template.name, template);
  router.navigate('/(tabs)/gym');
}
