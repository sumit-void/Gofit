import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, NumberInput, Sheet } from '../ui';
import { MealPicker } from './MealPicker';
import { toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { useStore } from '../../lib/store';
import { colors, fontSize, radius, spacing } from '../../lib/theme';
import { MealEntry, MealType } from '../../lib/types';

const FIELDS = [['calories', 'Calories'], ['protein', 'Protein (g)'], ['carbs', 'Carbs (g)'], ['fat', 'Fat (g)']] as const;
type Totals = Record<(typeof FIELDS)[number][0], number>;

/** Shows and edits what was eaten in total, which is the number people actually know. */
export function EditEntry({ entry, onClose }: { entry: MealEntry | null; onClose: () => void }) {
  const update = useStore((s) => s.updateMealEntry);
  const [servings, setServings] = useState(1);
  const [totals, setTotals] = useState<Totals>({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  const [meal, setMeal] = useState<MealType>('lunch');

  const scale = (e: MealEntry, by: number): Totals => ({
    calories: Math.round(e.foodItem.calories * by), protein: Math.round(e.foodItem.protein * by * 10) / 10,
    carbs: Math.round(e.foodItem.carbs * by * 10) / 10, fat: Math.round(e.foodItem.fat * by * 10) / 10,
  });
  useEffect(() => {
    if (!entry) return;
    setServings(entry.servings); setTotals(scale(entry, entry.servings)); setMeal(entry.mealType);
  }, [entry]);
  if (!entry) return null;

  const save = () => {
    if (!(servings > 0)) { haptics.error(); toast('The amount must be more than zero'); return; }
    const before = scale(entry, servings);
    // Leave the food alone when only the amount changed, so rounding can't creep in.
    const edited = FIELDS.some(([k]) => totals[k] !== before[k]);
    const foodItem = edited
      ? { ...entry.foodItem, id: `${entry.foodItem.id}_edited`, ...Object.fromEntries(FIELDS.map(([k]) => [k, totals[k] / servings])) }
      : entry.foodItem;
    update(entry.date, entry.id, { servings, mealType: meal, foodItem });
    haptics.success(); onClose(); toast('Updated');
  };

  return (
    <Sheet visible onClose={onClose} title={entry.foodItem.name}>
      <View style={styles.row}>
        <Text style={styles.label}>Servings of {entry.foodItem.servingSize} {entry.foodItem.servingUnit}</Text>
        <NumberInput style={styles.input} value={servings} onChange={(n) => { setServings(n); setTotals(scale(entry, n)); }} accessibilityLabel="Servings" />
      </View>
      {FIELDS.map(([key, label]) => (
        <View key={key} style={styles.row}>
          <Text style={styles.label}>{label}</Text>
          <NumberInput style={styles.input} value={totals[key]} onChange={(n) => setTotals({ ...totals, [key]: n })} accessibilityLabel={label} />
        </View>
      ))}
      <View style={{ marginVertical: spacing.lg }}><MealPicker value={meal} onChange={setMeal} /></View>
      <Button title="Save" size="lg" onPress={save} fullWidth />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  label: { flex: 1, color: colors.text.secondary, fontSize: fontSize.md },
  input: { width: 104, height: 48, textAlign: 'center', backgroundColor: colors.bg.card, borderRadius: radius.md, color: colors.text.primary, fontSize: fontSize.md },
});
