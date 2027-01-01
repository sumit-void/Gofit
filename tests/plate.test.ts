import { describe, expect, it, vi } from 'vitest';
vi.mock('expo-secure-store', () => ({}));
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
const { readPlate } = await import('../src/lib/api/plate');

const item = { name: 'Roti', count: 2, unit: 'piece', grams: 80, kcal: 208, protein: 6, carbs: 36, fat: 4, contains: ['gluten'] };
describe('reading Google\'s reply', () => {
  it('turns totals into one unit so the amount can be changed', () => {
    const [h] = readPlate({ items: [item] });
    expect([h.food.calories, h.servings, h.food.servingSize, h.food.contains]).toEqual([104, 2, 40, ['gluten']]);
  });
  it('treats grams as grams', () => {
    const [h] = readPlate({ items: [{ ...item, count: 200, unit: 'g', grams: 200, kcal: 260 }] });
    expect([h.food.servingSize, h.food.calories, h.servings]).toEqual([100, 130, 2]);
  });
  it('fixes calories lower than the food itself', () => expect(readPlate({ items: [{ ...item, kcal: 5 }] })[0].food.calories * 2).toBe(204));
  it('survives junk', () => {
    for (const bad of [null, {}, { items: 'x' }, { items: [null, 3, {}, { name: '' }] }]) expect(readPlate(bad)).toEqual([]);
    const [h] = readPlate({ items: [{ name: 'X', count: -4, unit: '<b>', kcal: 1e12, protein: 'a', contains: 'milk' }] });
    expect(h.unit).toBe('serving');
    expect(h.food.calories).toBeLessThanOrEqual(6000);
    expect(h.food.contains).toBeUndefined();
  });
});
