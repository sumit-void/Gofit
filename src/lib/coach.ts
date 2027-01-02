import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays';
import { exercises } from '../data/exercises';
import { calcBMI, calcBMR, calcTDEE, formatPace } from './calculators';
import { parseDay, shiftDay, weekStartKey } from './dates';
import { activities, readDiscipline } from './discipline';
import {
  BodyMeasurement, Exercise, FoodItem, MealEntry, RunSession, UserProfile, Workout, WorkoutTemplate,
} from './types';

const daysBetween = (from: string, to: string) => differenceInCalendarDays(parseDay(to), parseDay(from));
const roundTo = (n: number, step: number) => Math.round((Math.round(n / step) * step) * 100) / 100;

// ---------- Lifting: double progression ----------

export type LiftMove = 'first' | 'up' | 'reps' | 'repeat' | 'lighter' | 'comeback';

export interface LiftAdvice {
  move: LiftMove;
  weight: number;
  reps: number;
  sets: number;
  headline: string;
  why: string;
}

const HIGH_REP = new Set(['calves', 'abs', 'forearms']);
const HIGH_REP_IDS = new Set(['lateral_raise', 'face_pull', 'chest_fly', 'pec_deck']);
const HEAVY_IDS = new Set(['deadlift', 'squat', 'front_squat', 'romanian_dl']);

export function repRange(ex?: Exercise): [number, number] {
  if (!ex) return [8, 12];
  if (HEAVY_IDS.has(ex.id)) return [5, 8];
  if (HIGH_REP.has(ex.muscleGroup) || HIGH_REP_IDS.has(ex.id)) return [12, 15];
  return [8, 12];
}

export function weightStep(ex: Exercise | undefined, weight: number): number {
  if (ex?.equipment === 'dumbbell') return 2;
  if (ex?.equipment === 'kettlebell') return 4;
  const lower = ex?.muscleGroup === 'legs' || ex?.muscleGroup === 'glutes' || ex?.id === 'deadlift';
  return lower && weight >= 40 ? 5 : 2.5;
}

interface LiftSession { date: string; weight: number; reps: number[] }

function liftHistory(workouts: Workout[], exerciseId: string): LiftSession[] {
  return [...workouts]
    .sort((a, b) => b.startTime.localeCompare(a.startTime))
    .flatMap((w) => {
      const sets = w.exercises.filter((e) => e.exerciseId === exerciseId)
        .flatMap((e) => e.sets).filter((s) => s.completed && !s.isWarmup && s.reps > 0);
      if (!sets.length) return [];
      const weight = Math.max(...sets.map((s) => s.weight));
      return [{ date: w.date, weight, reps: sets.filter((s) => s.weight === weight).map((s) => s.reps) }];
    });
}

export function adviseLift(
  exerciseId: string, workouts: Workout[], today: string,
  start?: { weight: number; reps: number; sets: number; beginner: boolean },
): LiftAdvice {
  const ex = exercises.find((e) => e.id === exerciseId);
  const [low, high] = repRange(ex);
  const history = liftHistory(workouts, exerciseId);
  const last = history[0];

  if (!last) {
    const barbell = ex?.equipment === 'barbell';
    const suggested = start?.weight ?? 0;
    const weight = !start?.beginner ? suggested
      : ex?.equipment === 'bodyweight' ? 0
        : Math.max(barbell ? 20 : suggested ? 2 : 0, roundTo(suggested * 0.4, ex?.equipment === 'dumbbell' ? 2 : 2.5));
    return {
      move: 'first', weight, reps: start?.reps ?? low, sets: start?.sets ?? 3,
      headline: weight ? `Start light, around ${weight} kg` : 'Find your starting weight',
      why: 'First time here. Pick a weight that leaves about 2 reps in the tank on every set.',
    };
  }

  const sets = Math.min(6, Math.max(2, last.reps.length, last.reps.length === 1 ? start?.sets ?? 3 : 0));
  const step = weightStep(ex, last.weight);
  const worst = Math.min(...last.reps);
  const sameWeight = history.findIndex((h) => h.weight !== last.weight);
  const streak = sameWeight === -1 ? history.length : sameWeight;
  const away = daysBetween(last.date, today);
  const solid = last.reps.length >= 2;
  const lastText = `${last.weight ? `${last.weight} kg × ` : ''}${last.reps.join(', ')}`;

  if (last.weight === 0) {
    const reps = Math.min(30, worst + 1);
    return worst >= 15 && ex?.equipment === 'bodyweight'
      ? { move: 'up', weight: 0, reps: 10, sets, headline: 'Make it harder', why: `You did ${lastText}. Slow each rep to 3 seconds down, or add a loaded backpack.` }
      : { move: 'reps', weight: 0, reps, sets, headline: `Aim for ${reps} reps each set`, why: `Last time: ${lastText}. One more rep per set is progress.` };
  }

  if (away > 21) {
    const weight = Math.max(step, roundTo(last.weight * 0.9, step));
    return { move: 'comeback', weight, reps: low, sets, headline: `Ease back in at ${weight} kg`, why: `It's been ${away} days. A lighter first session saves your joints and strength returns quickly.` };
  }

  const missed = (h?: LiftSession) => !!h && h.weight === last.weight && Math.min(...h.reps) < low;
  if (missed(last)) {
    if (missed(history[1])) {
      const weight = Math.max(step, Math.min(last.weight - step, roundTo(last.weight * 0.9, step)));
      return { move: 'lighter', weight, reps: low + 1, sets, headline: `Drop to ${weight} kg, then build back`, why: `${last.weight} kg stopped short of ${low} reps twice running. A small step back usually gets you past it.` };
    }
    return { move: 'repeat', weight: last.weight, reps: low, sets, headline: `Stay at ${last.weight} kg`, why: `Last time: ${lastText}. Get every set to ${low} reps before adding weight.` };
  }

  const next = roundTo(last.weight + step, 0.5);
  if (solid && worst >= high) {
    return { move: 'up', weight: next, reps: low, sets, headline: `Go up to ${next} kg`, why: `You hit ${high}+ reps on every set at ${last.weight} kg. Expect about ${low} reps at the new weight.` };
  }
  if (solid && streak >= 3) {
    return { move: 'up', weight: next, reps: low, sets, headline: `Time to try ${next} kg`, why: `You've lifted ${last.weight} kg for ${streak} sessions and your reps are solid. ${low} good reps is enough.` };
  }
  const reps = Math.min(high, worst + 1);
  return { move: 'reps', weight: last.weight, reps, sets, headline: `${last.weight} kg for ${reps} reps`, why: `Last time: ${lastText}. Reach ${high} on every set and you'll go up to ${next} kg.` };
}

// ---------- Running ----------

export type RunKind = 'first' | 'longer' | 'faster' | 'easy' | 'comeback';

export interface RunPlan {
  kind: RunKind;
  title: string;
  km: number;
  /** Target pace in min/km, when speed is the point of the run. */
  pace?: number;
  why: string;
  stretchKm?: number;
}

export interface RunAdvice { best: RunPlan; options: RunPlan[]; tip?: string }

const half = (km: number) => Math.max(1, Math.round(km * 2) / 2);

export function adviseRun(allRuns: RunSession[], today: string): RunAdvice {
  const runs = allRuns.filter((r) => (r.activityType ?? 'run') === 'run' && r.distance >= 0.5)
    .sort((a, b) => b.startTime.localeCompare(a.startTime));
  if (!runs.length) {
    const first: RunPlan = { kind: 'first', title: 'Your first run', km: 2, why: 'Run 1 minute, walk 1 minute, and repeat. Go slowly enough to talk.' };
    return { best: first, options: [first] };
  }

  const last = runs[0];
  const away = daysBetween(last.date, today);
  const month = runs.filter((r) => daysBetween(r.date, today) <= 30);

  if (!month.length) {
    const usual = runs.slice(0, 4).reduce((t, r) => t + r.distance, 0) / Math.min(4, runs.length);
    const plan: RunPlan = { kind: 'comeback', title: 'Welcome back run', km: half(usual * 0.6), why: `Your last run was ${away} days ago. Start shorter than usual, and build again from here.` };
    return { best: plan, options: [plan] };
  }

  const longest = Math.max(...month.map((r) => r.distance));
  const typical = [...month.slice(0, 4).map((r) => r.distance)].sort((a, b) => a - b)[Math.floor((Math.min(4, month.length) - 1) / 2)];
  // Runs more than 10% beyond the month's longest carry more injury risk (Frandsen et al., BJSM 2025).
  const longerKm = Math.max(Math.floor(longest * 11) / 10, Math.round((longest + 0.2) * 10) / 10);
  const similar = runs.slice(0, 5).filter((r) => Math.abs(r.distance - last.distance) <= last.distance * 0.08).length;

  const longer: RunPlan = {
    kind: 'longer', title: `Go ${longerKm} km`, km: longerKm, stretchKm: Math.round(longest * 1.2 * 2) / 2,
    why: similar >= 3
      ? `Your last ${similar} runs were all about ${last.distance.toFixed(1)} km. Your body is ready for a little more, at an easy pace.`
      : `Your longest run this month is ${longest.toFixed(1)} km. Add up to 10% and keep it relaxed.`,
  };

  const comparable = runs.filter((r) => r.distance >= typical * 0.9 && r.avgPace > 0).map((r) => r.avgPace);
  const bestPace = comparable.length ? Math.min(...comparable) : last.avgPace;
  const fasterKm = Math.max(1, Math.round(typical * 10) / 10);
  const target = bestPace * 0.985;
  const faster: RunPlan = {
    kind: 'faster', title: 'Beat your best pace', km: fasterKm, pace: target,
    why: `Your best over this distance is ${formatPace(bestPace)}/km. Start easy, then hold ${formatPace(target)}/km for the second half.`,
  };
  const easyPace = (month.reduce((t, r) => t + r.avgPace, 0) / month.length) * 1.1;
  const easy: RunPlan = {
    kind: 'easy', title: 'Easy recovery run', km: half(typical * 0.7), pace: easyPace,
    why: `Slow and short, around ${formatPace(easyPace)}/km. Easy running builds fitness without wearing you down.`,
  };

  const recent = month.filter((r) => daysBetween(r.date, today) < 7).length;
  const previousLongest = Math.max(0, ...runs.slice(1).filter((r) => daysBetween(r.date, today) <= 37).map((r) => r.distance));
  const justWentLonger = runs.length > 1 && last.distance > previousLongest * 1.03;

  let best = longer;
  if ((last.perceivedEffort ?? 0) >= 8 && away <= 3) {
    best = { ...easy, why: `Your last run was a hard ${last.perceivedEffort}/10. ${easy.why}` };
  } else if (away <= 1 || recent >= 4) best = easy;
  else if (justWentLonger) best = { ...faster, why: `You went further last time, so work on speed today. ${faster.why}` };

  const perWeek = month.length / 4.3;
  const tip = perWeek < 1.6
    ? 'You run about once a week. Adding one short, easy run midweek will improve you faster than one long run.' : undefined;
  return { best, options: [longer, faster, easy], tip };
}

// ---------- Food ----------

const KCAL_PER_KG = 7700;

export interface Targets { calorieTarget: number; proteinTarget: number; carbTarget: number; fatTarget: number }
export interface FoodPlan extends Targets { why: string; adapted: boolean }

export function safeGoal(p: UserProfile): { goal: NonNullable<UserProfile['goal']>; note?: string } {
  const goal = p.goal ?? 'fit';
  if (goal !== 'lose') return { goal };
  if (p.age && p.age < 18) return { goal: 'fit', note: 'Under 18, eating less can hold back growth, so your target keeps weight steady. Talk to a doctor about weight loss.' };
  if (p.currentWeight && p.height && calcBMI(p.currentWeight, p.height) < 18.5) {
    return { goal: 'fit', note: 'Your weight is already low for your height, so your target won\'t cut calories.' };
  }
  return { goal };
}

/** Real daily burn, worked out from logged food against the weight trend. Null until there is enough data. */
export function measuredBurn(meals: Record<string, MealEntry[]>, measurements: BodyMeasurement[], today: string): number | null {
  const from = shiftDay(today, -28);
  const weights = measurements.filter((m) => m.weight && m.date >= from).sort((a, b) => a.date.localeCompare(b.date));
  if (weights.length < 4 || daysBetween(weights[0].date, weights[weights.length - 1].date) < 14) return null;
  const intake = Object.entries(meals)
    .filter(([d]) => d >= weights[0].date && d < today)
    .map(([, list]) => list.reduce((t, m) => t + m.foodItem.calories * m.servings, 0))
    .filter((kcal) => kcal >= 800);
  const span = daysBetween(weights[0].date, today);
  if (intake.length < 10 || intake.length < span * 0.7) return null;

  const xs = weights.map((m) => daysBetween(weights[0].date, m.date));
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = weights.reduce((t, m) => t + m.weight!, 0) / weights.length;
  const slope = xs.reduce((t, x, i) => t + (x - mx) * (weights[i].weight! - my), 0) / xs.reduce((t, x) => t + (x - mx) ** 2, 0);
  return intake.reduce((a, b) => a + b, 0) / intake.length - slope * KCAL_PER_KG;
}

export function planFood(
  p: UserProfile, meals: Record<string, MealEntry[]>, measurements: BodyMeasurement[], today: string,
): FoodPlan | null {
  if (!p.currentWeight || !p.height || !p.age) return null;
  const kg = p.currentWeight;
  const formula = calcTDEE(calcBMR(kg, p.height, p.age, p.gender ?? 'other'), p.activityLevel ?? 'light');
  const measured = measuredBurn(meals, measurements, today);
  const burn = measured === null ? formula : Math.min(formula * 1.25, Math.max(formula * 0.75, measured));

  const { goal, note } = safeGoal(p);
  const floor = p.gender === 'female' ? 1200 : 1500;
  const kcal = goal === 'lose' ? Math.max(floor, burn * 0.8, burn - (kg * 0.005 * KCAL_PER_KG) / 7)
    : goal === 'muscle' ? burn + (kg * 0.0025 * KCAL_PER_KG) / 7 : burn;

  const calorieTarget = Math.round(kcal / 10) * 10;
  // Muscle gain from extra protein levels off around 1.6 g/kg (Morton et al., BJSM 2018).
  const refKg = Math.min(kg, 27 * (p.height / 100) ** 2);
  const proteinTarget = Math.round(refKg * (goal === 'fit' ? 1.4 : 1.6));
  const fatTarget = Math.round((calorieTarget * 0.28) / 9);
  const carbTarget = Math.max(50, Math.round((calorieTarget - proteinTarget * 4 - fatTarget * 9) / 4));
  const purpose = goal === 'lose' ? 'to lose about 0.5% of your weight a week'
    : goal === 'muscle' ? 'to gain slowly while you train' : 'to keep your weight steady';
  const basis = measured === null
    ? `Based on your height, weight, age and activity, you burn about ${Math.round(burn / 10) * 10} kcal a day`
    : `Your food log and weight trend show you really burn about ${Math.round(burn / 10) * 10} kcal a day`;
  return { calorieTarget, proteinTarget, fatTarget, carbTarget, adapted: measured !== null, why: note ?? `${basis}. This target is set ${purpose}.` };
}

const MEAT = /chicken|mutton|fish|prawn|lamb|beef|pork|turkey|tuna|salmon|keema|meat|seafood|crab|bacon|ham|shrimp|rogan|nihari|haleem/i;
const EGG = /egg|omelet|anda|bhurji/i;

export function fitsDiet(food: FoodItem, diet: UserProfile['diet']): boolean {
  if (!diet || diet === 'all') return true;
  const isMeat = MEAT.test(food.name) || (food.category === 'Indian Non-Veg' && !EGG.test(food.name));
  if (isMeat) return false;
  return diet === 'egg' || !EGG.test(food.name) || /paneer bhurji/i.test(food.name);
}

export interface FoodNudge { text: string; food?: FoodItem; servings?: number }

export function adviseFood(p: UserProfile, eaten: { kcal: number; protein: number }, foods: FoodItem[], hour: number, allow?: (f: FoodItem) => boolean): FoodNudge {
  const kcalLeft = p.calorieTarget - eaten.kcal;
  const proteinLeft = p.proteinTarget - eaten.protein;
  if (eaten.kcal === 0) return { text: hour < 11 ? 'Log breakfast and I\'ll plan the rest of your day around it.' : 'Nothing logged yet. Add what you\'ve eaten and I\'ll balance the rest.' };
  if (proteinLeft <= 5) {
    return { text: kcalLeft > 150 ? `Protein is done for today. You have ${Math.round(kcalLeft)} kcal left.` : 'You\'ve hit your targets for today.' };
  }
  const mealsLeft = hour < 11 ? 3 : hour < 16 ? 2 : 1;
  const want = Math.min(35, proteinLeft / mealsLeft);
  const pick = foods
    .filter((f) => (allow ? allow(f) : fitsDiet(f, p.diet)) && f.protein >= 5 && f.calories > 0 && !/powder|isolate|bar|whey|shake/i.test(f.name))
    .map((food) => ({ food, servings: Math.min(2, Math.max(1, Math.round((want / food.protein) * 2) / 2)) }))
    .filter(({ food, servings }) => food.calories * servings <= Math.max(200, kcalLeft / mealsLeft + 100))
    .sort((a, b) => Math.abs(want - a.food.protein * a.servings) - Math.abs(want - b.food.protein * b.servings)
      || b.food.protein / b.food.calories - a.food.protein / a.food.calories)[0];
  const gap = `You still need ${Math.round(proteinLeft)} g of protein today.`;
  return pick ? { text: gap, ...pick } : { text: gap };
}

/** The ten-minute version, for days when the full session won't happen. */
export const shortRun: RunPlan = { kind: 'easy', title: 'Just ten minutes', km: 1.2, why: 'Walk or jog, any pace. Ten minutes keeps your promise.' };

export const shortWorkout = (t: WorkoutTemplate): WorkoutTemplate => ({
  ...t, name: `${t.name}, short`, exercises: t.exercises.slice(0, 2).map((e) => ({ ...e, defaultSets: Math.min(3, e.defaultSets) })),
});

// ---------- What to do today ----------

export type TodayPlan =
  | { type: 'done' | 'rest'; title: string; why: string }
  | { type: 'run'; title: string; why: string; run: RunPlan }
  | { type: 'gym'; title: string; why: string; template: WorkoutTemplate };

export function planToday(
  p: UserProfile, runs: RunSession[], workouts: Workout[], templates: WorkoutTemplate[], today: string,
): TodayPlan {
  if ([...runs, ...workouts].some((a) => a.date === today)) {
    return { type: 'done', title: 'Training done for today', why: 'Eat well and sleep. That\'s when you get stronger.' };
  }
  const days = new Set([...runs, ...workouts].map((a) => a.date));
  const monday = weekStartKey(today);
  const thisWeek = [...days].filter((d) => d >= monday).length;
  const goalDays = p.commitment?.days.length ?? p.trainingDays ?? 3;
  const plan = p.commitment && readDiscipline(p.commitment, activities(runs, workouts), today);
  const promised = plan?.today === 'today';
  if (plan?.today === 'excused') return { type: 'rest', title: 'Get well first', why: 'No training until you feel right. Your row is safe.' };
  if (plan && !promised && !plan.missedLast) {
    return { type: 'rest', title: 'Rest day', why: 'Your next session will be better for it. A walk is perfect today.' };
  }
  let inARow = 0;
  while (days.has(shiftDay(today, -1 - inARow))) inARow++;
  if (!promised && thisWeek >= goalDays) {
    return { type: 'rest', title: 'Rest day', why: `You've trained ${thisWeek} days this week, which was the plan. A walk is perfect today.` };
  }
  if (!promised && inARow >= 3) return { type: 'rest', title: 'Take today off', why: `${inARow} days in a row is a good streak. Your muscles need a day to rebuild.` };

  const latest = (list: { date: string }[]) => list.reduce((m, a) => (a.date > m ? a.date : m), '');
  const focus = p.focus ?? 'both';
  const wantRun = focus === 'run' || (focus === 'both' && latest(runs) <= latest(workouts));
  if (wantRun || !templates.length) {
    const { best } = adviseRun(runs, today);
    return { type: 'run', title: best.title, why: best.why, run: best };
  }
  const template = [...templates].sort((a, b) => {
    const when = (t: WorkoutTemplate) => latest(workouts.filter((w) => w.name === t.name));
    return when(a).localeCompare(when(b));
  })[0];
  const ups = template.exercises.filter((e) => adviseLift(e.exerciseId, workouts, today).move === 'up').length;
  return {
    type: 'gym', title: template.name, template,
    why: ups ? `You're ready for more weight on ${ups} exercise${ups > 1 ? 's' : ''}.` : 'I\'ve set your weights and reps from last time.',
  };
}
