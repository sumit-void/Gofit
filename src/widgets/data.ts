import { format } from 'date-fns';
import { gymTemplates } from '../data/templates';
import { formatDuration, formatPace } from '../lib/calculators';
import { adviseLift, planToday } from '../lib/coach';
import { dayKey, parseDay, relativeDay, shiftDay } from '../lib/dates';
import { moveMinutes } from '../lib/stats';
import { useStore } from '../lib/store';
import { RoutePoint } from '../lib/types';
import type { WidgetData } from './GoFitWidgets';

/** A route drawn into a 100 × 100 box. */
export function routePath(route: RoutePoint[]): string {
  if (route.length < 2) return '';
  const step = Math.ceil(route.length / 120);
  const pts = route.filter((p, i) => i % step === 0 || p.gap || i === route.length - 1);
  const cos = Math.cos((pts[0].latitude * Math.PI) / 180);
  const xs = pts.map((p) => p.longitude * cos);
  const ys = pts.map((p) => -p.latitude);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - x0, Math.max(...ys) - y0];
  const k = 88 / Math.max(w, h, 1e-9);
  return pts.map((p, i) => `${i && !p.gap ? 'L' : 'M'}${(50 + (xs[i] - x0 - w / 2) * k).toFixed(1)} ${(50 + (ys[i] - y0 - h / 2) * k).toFixed(1)}`).join('');
}

export function widgetData(): WidgetData {
  const s = useStore.getState();
  const today = dayKey();
  const templates = gymTemplates(s.templates);
  const plan = planToday(s.profile, s.runs, s.workouts, templates, today);
  const gym = planToday({ ...s.profile, focus: 'gym', trainingDays: 7 }, [], s.workouts.filter((w) => w.date !== today), templates, today);
  const template = gym.type === 'gym' ? gym.template : templates[0];
  const meals = s.meals[today] ?? [];
  const run = s.runs[0];
  return {
    style: s.prefs.widgetStyle,
    planTitle: s.profile.coachReady ? plan.title : 'GoFit',
    planWhy: s.profile.coachReady ? plan.why : 'Tap to set up your coach',
    streak: s.streak.currentStreak,
    activeToday: s.streak.lastActivityDate === today,
    steps: s.steps[today]?.steps ?? 0,
    stepGoal: s.prefs.stepGoal,
    stepsOn: s.prefs.steps,
    week: Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6))
      .map((d) => ({ label: format(parseDay(d), 'EEEEE'), steps: s.steps[d]?.steps ?? 0, today: d === today })),
    moveMin: Math.round(moveMinutes(s.runs, s.workouts, today)),
    kcal: Math.round(meals.reduce((t, m) => t + m.foodItem.calories * m.servings, 0)),
    kcalGoal: s.profile.calorieTarget,
    protein: Math.round(meals.reduce((t, m) => t + m.foodItem.protein * m.servings, 0)),
    proteinGoal: s.profile.proteinTarget,
    waterMl: s.waterLog[today] ?? 0,
    waterGoal: s.profile.waterTarget,
    workoutName: template.name,
    lifts: template.exercises.slice(0, 3).map((e) => {
      const a = adviseLift(e.exerciseId, s.workouts, today, { weight: e.defaultWeight, reps: e.defaultReps, sets: e.defaultSets, beginner: s.profile.level !== 'experienced' });
      return { name: e.exerciseName, target: a.weight ? `${a.weight} kg × ${a.reps}` : `${a.reps} reps` };
    }),
    lastRun: run ? {
      title: `${run.distance.toFixed(2)} km`,
      stats: `${relativeDay(run.date, today)}, ${formatDuration(run.activeDuration)}, ${formatPace(run.avgPace)}/km`,
      path: routePath(run.route),
    } : null,
  };
}
