import { View, Text, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore } from '../../lib/store';
import { Card, Pressable } from '../ui';
import { MealEntry } from '../../lib/types';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { toast } from '../../lib/feedback';
import { MEALS, mealTotals } from '../../lib/meals';

export function MealCard({ meal: { label, icon, color }, entries, day, onAdd, onEdit }: {
  meal: (typeof MEALS)[number]; entries: MealEntry[]; day: string; onAdd: () => void; onEdit: (entry: MealEntry) => void;
}) {
  const remove = (entry: MealEntry) => {
    const { removeMealEntry, addMealEntry } = useStore.getState();
    removeMealEntry(day, entry.id);
    toast(`${entry.foodItem.name} removed`, { label: 'Undo', onPress: () => addMealEntry(entry) });
  };

  return (
    <Card style={styles.mealCard}>
      <Pressable
        onPress={onAdd}
        style={styles.mealHeader}
      >
        <View style={styles.mealHeaderLeft}>
          <View style={[styles.mealIcon, { backgroundColor: color + '20' }]}>
            <Ionicons name={icon} size={18} color={color} />
          </View>
          <View>
            <Text style={styles.mealTitle}>{label}</Text>
            <Text style={styles.mealCals}>{Math.round(mealTotals(entries).calories)} kcal</Text>
          </View>
        </View>
        <Ionicons name="add-circle" size={28} color={color} />
      </Pressable>
      {entries.map((entry) => (
        <View key={entry.id} style={styles.entryRow}>
          <Pressable onPress={() => onEdit(entry)} style={styles.entryInfo} accessibilityLabel={`Edit ${entry.foodItem.name}`}>
            <Text style={styles.entryName}>{entry.foodItem.name}</Text>
            <Text style={styles.entryMeta}>
              {entry.servings !== 1 ? `${Math.round(entry.servings * 100) / 100}x ` : ''}
              {Math.round(entry.foodItem.calories * entry.servings)} kcal &middot;{' '}
              P:{Math.round(entry.foodItem.protein * entry.servings)}g{' '}
              C:{Math.round(entry.foodItem.carbs * entry.servings)}g{' '}
              F:{Math.round(entry.foodItem.fat * entry.servings)}g
            </Text>
          </Pressable>
          <Pressable onPress={() => remove(entry)} accessibilityLabel={`Remove ${entry.foodItem.name}`}>
            <Ionicons name="close-circle" size={20} color={colors.text.muted} />
          </Pressable>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  mealCard: { marginBottom: spacing.md },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mealHeaderLeft: { flexDirection: 'row', alignItems: 'center' },
  mealIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  mealTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  mealCals: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  entryInfo: { flex: 1, marginRight: spacing.sm },
  entryName: { fontSize: fontSize.sm, color: colors.text.primary, fontWeight: fontWeight.medium },
  entryMeta: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
});
