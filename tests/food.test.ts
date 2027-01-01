import { describe, expect, it } from 'vitest';
import { commonFoods } from '../src/data/foods';
import { allergensIn, foodWarning, suitsMe, tastesOf } from '../src/lib/foodFacts';
import { amountText, understandMeal } from '../src/lib/foodText';
import { buildPersona, dayLevel } from '../src/lib/persona';
import { MealEntry, UserProfile } from '../src/lib/types';
import { ago, TODAY } from './helpers';

const say = (text: string) => understandMeal(text).items.map((i) => `${i.food.name.replace(/ \(.*/, '')} x${i.servings}`);
const food = (name: string) => commonFoods.find((f) => f.name.startsWith(name))!;
const profile: UserProfile = { name: 'Sam', calorieTarget: 2000, proteinTarget: 100, carbTarget: 250, fatTarget: 60, waterTarget: 3000, unit: 'metric' };

describe('understanding what was eaten', () => {
  it.each([
    ['2 rotis and a katori of dal', ['Chapati / Roti x2', 'Dal Tadka x1']],
    ['do roti aur ek katori dahi', ['Chapati / Roti x2', 'Curd / Dahi x1.5']],
    ['I had masala dosa with sambar and coconut chutney for breakfast', ['Masala Dosa x1', 'Sambhar x1', 'Coconut Chutney x1']],
    ['3 idli, 1 vada', ['Idli x3', 'Medu Vada x1']],
    ['half plate chicken biryani', ['Chicken Biryani x0.5']],
    ['200g rice and 100 gm paneer', ['White Rice x1.33', 'Paneer x1']],
    ['rice 200 g, dal 1 katori', ['White Rice x1.33', 'Dal Tadka x1']],
    ['one and a half paratha', ['Plain Paratha x1.5']],
    ['dedh paratha', ['Plain Paratha x1.5']],
    ['4 pani puri', ['Pani Puri x0.67']],
    ['pani puri', ['Pani Puri x1']],
    ['10 almonds and 2 eggs', ['Almonds x0.43', 'Egg x2']],
    ['a cup of chai and 2 marie biscuits', ['Masala Chai x1', 'Marie Biscuit x0.5']],
    ['pav bhaji', ['Pav Bhaji x1']],
    ['ek plate chole bhature aur lassi', ['Chole Bhature x1', 'Sweet Lassi x1']],
    ['dal chawal', ['Dal Tadka x1', 'White Rice x1']],
    ['biriyani', ['Veg Biryani x1']],
    ['maine do anda khaya', ['Egg x2']],
    ['2 roti and 1 roti', ['Chapati / Roti x3']],
    ['large banana', ['Banana x1.4']],
    ['', []],
  ])('%s', (text, expected) => expect(say(text)).toEqual(expected));

  it('says what it did not understand instead of guessing', () => {
    const r = understandMeal('2 roti and sushi platter');
    expect(r.items).toHaveLength(1);
    expect(r.unknown).toEqual(['sushi platter']);
    expect(understandMeal('hello there').items).toEqual([]);
  });

  it('counts eggs and dosas in pieces, and curry in servings', () => {
    expect(['2 eggs', '1 masala dosa', 'egg curry', 'chicken biryani'].map((t) => understandMeal(t).items[0].unit)).toEqual(['piece', 'piece', 'serving', 'serving']);
  });

  it('knows your own foods', () => {
    const mine = { ...food('Banana'), id: 'mine', name: 'Mom Special Laddu Shake' };
    expect(understandMeal('mom special laddu shake', [mine]).items[0].food.id).toBe('mine');
  });

  it('finds every built-in food by its own name', () => {
    const lost = commonFoods.filter((f) => {
      const r = understandMeal(f.name.replace(/\(.*?\)/g, '').trim());
      return r.items.length !== 1 || r.unknown.length > 0;
    }).map((f) => f.name);
    expect(lost).toEqual([]);
  });

  it('never returns a nonsense amount', () => {
    for (const t of ['0 roti', '-2 roti', '99999 roti', '1/2 roti', '.5 roti', 'roti roti roti', '2 2 2 roti', '1/0 roti']) {
      for (const i of understandMeal(t).items) { expect(i.servings).toBeGreaterThan(0); expect(i.servings).toBeLessThan(5000); }
    }
  });

  it('writes amounts naturally', () => {
    expect([amountText(1, 'katori'), amountText(2, 'piece'), amountText(200, 'g'), amountText(0.5, 'plate')]).toEqual(['1 katori', '2 pieces', '200 g', '0.5 plates']);
  });
});

describe('allergies and diet', () => {
  it('warns from the usual recipe', () => {
    expect(allergensIn(food('Chapati'))).toContain('gluten');
    expect(allergensIn(food('Bajra Roti'))).not.toContain('gluten');
    expect(allergensIn(food('Pani Puri'))).toContain('gluten');
    expect(allergensIn(food('Prawn'))).toContain('shellfish');
    expect(allergensIn(food('Poha'))).toContain('peanut');
    expect(allergensIn(food('Banana'))).toEqual([]);
    expect(allergensIn({ name: 'Mystery', contains: ['soy', 'junk'] })).toEqual(['soy']);
  });
  it('respects diet, vegan and allergies together', () => {
    expect(foodWarning(food('Chicken Curry'), { diet: 'veg' })).toBe('Not in your diet');
    expect(foodWarning(food('Palak Paneer'), { diet: 'veg', vegan: true })).toBe('Usually not vegan');
    expect(foodWarning(food('Palak Paneer'), { diet: 'veg', allergies: ['milk'] })).toBe('Usually contains milk');
    expect(suitsMe(food('Rajma'), { diet: 'veg', vegan: true, allergies: ['nuts'] })).toBe(true);
  });
});

describe('food persona', () => {
  const day = (n: number, items: [string, number, MealEntry['mealType'], number][]): [string, MealEntry[]] => [ago(n), items.map(([name, servings, mealType, hour], i) => ({
    id: `${n}-${i}`, foodItem: food(name), servings, mealType, date: ago(n), time: new Date(`${ago(n)}T${String(hour).padStart(2, '0')}:00:00`).toISOString(),
  }))];
  it('waits for enough days', () => {
    const p = buildPersona({}, profile, TODAY);
    expect(p.ready).toBe(false);
    expect(p.days).toBe(0);
  });
  it('sees spicy food, late dinners and low protein', () => {
    const meals = Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => day(n, [['Misal Pav', 2, 'breakfast', 9], ['Chicken Biryani', 2, 'dinner', 21]])));
    const p = buildPersona(meals, profile, TODAY);
    expect(p.ready).toBe(true);
    expect(p.name).toBe('The Spice Chaser');
    expect(p.tastes[0].taste).toBe('spicy');
    expect(p.habits.some((h) => h.text.includes('9:00 pm'))).toBe(true);
    expect(p.favourites[0].times).toBe(6);
  });
  it('never suggests eggs or dairy to someone who avoids them', () => {
    const meals = Object.fromEntries([1, 2, 3, 4, 5].map((n) => day(n, [['White Rice', 6, 'lunch', 13]])));
    const p = buildPersona(meals, { ...profile, diet: 'veg', vegan: true }, TODAY);
    expect(p.next).toMatch(/protein/);
    expect(p.next).not.toMatch(/egg|curd|paneer/);
  });
  it('colours calendar days', () => {
    const [, m] = day(1, [['White Rice', 10, 'lunch', 13]]);
    expect([dayLevel(undefined, 2000), dayLevel(m, 2000), dayLevel(m, 1500), dayLevel(m, 4000)]).toEqual(['none', 'on', 'over', 'under']);
  });
  it('gives every taste word something to match', () => expect(new Set(commonFoods.flatMap(tastesOf)).size).toBe(6));
});
