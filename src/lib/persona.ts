import { dayKey, parseDay, shiftDay } from './dates';
import { isFried, isPlant, Taste, TASTES, tastesOf } from './foodFacts';
import { MealEntry, UserProfile } from './types';

export const PERSONA_DAYS = 30;
/** Fewer days than this would be a guess about one weekend, not a habit. */
export const PERSONA_MIN_DAYS = 5;

export interface Persona {
  days: number;
  ready: boolean;
  name: string;
  about: string;
  tastes: { taste: Taste; share: number }[];
  habits: { icon: string; text: string }[];
  nutrition: { label: string; value: string; note: string; good: boolean }[];
  favourites: { name: string; times: number }[];
  next: string;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);
const clock = (minute: number) => {
  const m = Math.round(minute / 15) * 15;
  const h = Math.floor(m / 60) % 24;
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};

export const dayKcal = (meals: MealEntry[] = []) => meals.reduce((s, m) => s + m.foodItem.calories * m.servings, 0);

/** How a day looks on the calendar. Within 10% of the target counts as on target. */
export function dayLevel(meals: MealEntry[] | undefined, target: number): 'none' | 'under' | 'on' | 'over' {
  const kcal = dayKcal(meals);
  if (!kcal) return 'none';
  return kcal > target * 1.1 ? 'over' : kcal < target * 0.75 ? 'under' : 'on';
}

export function buildPersona(meals: Record<string, MealEntry[]>, p: UserProfile, today: string): Persona {
  const days = Array.from({ length: PERSONA_DAYS }, (_, i) => shiftDay(today, -i)).filter((d) => meals[d]?.length);
  const entries = days.flatMap((d) => meals[d]);
  // Today isn't finished, so it can't count as a low day.
  const full = days.filter((d) => d !== today && dayKcal(meals[d]) >= 600);

  const tasteCount = Object.fromEntries(TASTES.map((t) => [t, entries.filter((e) => tastesOf(e.foodItem).includes(t)).length])) as Record<Taste, number>;
  const tastes = TASTES.map((taste) => ({ taste, share: pct(tasteCount[taste], entries.length) })).sort((a, b) => b.share - a.share);

  // The clock only means something when the food was logged on the day it was eaten.
  const timed = entries.filter((e) => dayKey(new Date(e.time)) === e.date);
  const minute = (e: MealEntry) => { const t = new Date(e.time); return t.getHours() * 60 + t.getMinutes(); };
  const lastMeals = days.map((d) => timed.filter((e) => e.date === d)).filter((l) => l.length).map((l) => Math.max(...l.map(minute)));
  const late = lastMeals.filter((m) => m >= 22 * 60).length;
  const breakfast = days.filter((d) => meals[d].some((m) => m.mealType === 'breakfast')).length;
  const weekend = full.filter((d) => [0, 6].includes(parseDay(d).getDay()));
  const weekday = full.filter((d) => !weekend.includes(d));
  const extra = weekend.length >= 2 && weekday.length >= 3 ? Math.round(mean(weekend.map((d) => dayKcal(meals[d]))) - mean(weekday.map((d) => dayKcal(meals[d])))) : 0;

  const counts = new Map<string, number>();
  entries.forEach((e) => counts.set(e.foodItem.name, (counts.get(e.foodItem.name) ?? 0) + 1));
  const favourites = [...counts].map(([name, times]) => ({ name, times })).sort((a, b) => b.times - a.times).slice(0, 5);

  const protein = (d: string) => meals[d].reduce((s, m) => s + m.foodItem.protein * m.servings, 0);
  const avgKcal = Math.round(mean(full.map((d) => dayKcal(meals[d]))));
  const avgProtein = Math.round(mean(full.map(protein)));
  const proteinDays = full.filter((d) => protein(d) >= p.proteinTarget * 0.9).length;
  const onTarget = full.filter((d) => dayLevel(meals[d], p.calorieTarget) === 'on').length;
  const plantDays = days.filter((d) => meals[d].some((m) => isPlant(m.foodItem))).length;
  const friedShare = pct(entries.filter((e) => isFried(e.foodItem)).length, entries.length);

  const habits: Persona['habits'] = [
    { icon: 'sunny', text: breakfast >= days.length * 0.8 ? 'You rarely skip breakfast' : `You logged breakfast on ${breakfast} of ${days.length} days` },
  ];
  if (lastMeals.length >= 3) habits.push({ icon: 'moon', text: `Your last food is usually around ${clock([...lastMeals].sort((a, b) => a - b)[Math.floor(lastMeals.length / 2)])}` });
  if (Math.abs(extra) >= 150) habits.push({ icon: 'calendar', text: `You eat about ${Math.abs(extra)} kcal ${extra > 0 ? 'more' : 'less'} on weekends` });
  habits.push({ icon: 'shuffle', text: `${counts.size} different foods in ${days.length} days` });

  const nutrition: Persona['nutrition'] = full.length ? [
    { label: 'Calories', value: `${avgKcal}`, note: `a day, target ${p.calorieTarget}`, good: onTarget >= full.length / 2 },
    { label: 'Protein', value: `${avgProtein} g`, note: `target reached ${proteinDays} of ${full.length} days`, good: proteinDays >= full.length / 2 },
    { label: 'Fruit and veg', value: `${plantDays} days`, note: `of ${days.length} logged`, good: plantDays >= days.length * 0.7 },
    { label: 'Fried food', value: `${friedShare}%`, note: 'of what you log', good: friedShare <= 10 },
  ] : [];

  const top = tastes[0];
  const TYPE: [boolean, string, string][] = [
    [full.length >= 5 && proteinDays >= full.length * 0.7, 'The Builder', 'Protein comes first on your plate, nearly every day.'],
    [lastMeals.length >= 5 && late >= lastMeals.length * 0.5, 'The Midnight Muncher', 'Your kitchen is busiest when everyone else is asleep.'],
    [counts.size >= days.length * 2.5, 'The Explorer', 'You rarely eat the same thing twice.'],
    [top.share >= 20 && top.taste === 'spicy', 'The Spice Chaser', 'If it has masala, you\'re in.'],
    [top.share >= 20 && top.taste === 'sweet', 'The Sweet Tooth', 'There\'s always room for something sweet.'],
    [top.share >= 20 && top.taste === 'tangy', 'The Chaat Lover', 'Sour, sharp and lively is your style.'],
    [top.share >= 20 && top.taste === 'crispy', 'The Crunch Seeker', 'You like your food to make a noise.'],
    [top.share >= 20 && top.taste === 'creamy', 'The Comfort Eater', 'Rich, warm and creamy makes you happy.'],
    [plantDays >= days.length * 0.7, 'The Fresh Plate', 'Fruit and vegetables turn up almost every day.'],
  ];
  const type = TYPE.find(([fits]) => fits) ?? [true, 'The Steady One', 'Simple food you trust, day after day.'];

  const next = !full.length ? 'Log a few full days and I\'ll tell you the one change worth making.'
    : proteinDays < full.length / 2 ? `Add about ${Math.max(10, Math.round((p.proteinTarget - avgProtein) / 5) * 5)} g of protein a day. Dal, curd, eggs or paneer all help.`.replace(/, eggs/, p.diet === 'veg' || p.vegan || p.allergies?.includes('egg') ? '' : ', eggs').replace('curd', p.vegan || p.allergies?.includes('milk') ? 'soya' : 'curd').replace(' or paneer', p.vegan || p.allergies?.includes('milk') ? ' or chana' : ' or paneer')
      : plantDays < days.length * 0.7 ? 'Put one fruit or one vegetable on the plate every day.'
        : friedShare > 10 ? 'Swap one fried snack this week for roasted chana or makhana.'
          : extra >= 300 ? 'Your weekdays are solid. Watch the weekend portions.'
            : 'You\'re doing the basics well. Keep logging.';

  return { days: days.length, ready: days.length >= PERSONA_MIN_DAYS, name: type[1], about: type[2], tastes, habits, nutrition, favourites, next };
}
