import { MealType } from './types';
import { colors } from './theme';

export const MEALS: { key: MealType; label: string; icon: 'sunny' | 'restaurant' | 'moon' | 'cafe'; color: string }[] = [
  { key: 'breakfast', label: 'Breakfast', icon: 'sunny', color: colors.status.warning },
  { key: 'lunch', label: 'Lunch', icon: 'restaurant', color: colors.accent.green },
  { key: 'dinner', label: 'Dinner', icon: 'moon', color: colors.brand.blue },
  { key: 'snack', label: 'Snack', icon: 'cafe', color: '#8B5CF6' },
];

export function mealForNow(): MealType {
  const h = new Date().getHours();
  return h < 11 ? 'breakfast' : h < 16 ? 'lunch' : h < 19 ? 'snack' : 'dinner';
}
