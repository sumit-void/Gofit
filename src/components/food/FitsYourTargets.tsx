import { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore } from '../../lib/store';
import { Card, Pressable } from '../ui';
import { commonFoods } from '../../data/foods';
import { FoodItem } from '../../lib/types';
import { colors, spacing, fontSize, fontWeight } from '../../lib/theme';
import { suitsMe } from '../../lib/foodFacts';
import { mealTotals } from '../../lib/meals';

export function FitsYourTargets({ eaten, onAdd }: { eaten: ReturnType<typeof mealTotals>; onAdd: (food: FoodItem) => void }) {
  const profile = useStore((s) => s.profile);
  const remainingCals = Math.round(Math.max(0, profile.calorieTarget - eaten.calories));
  const remainingProtein = Math.max(0, profile.proteinTarget - eaten.protein);
  const remainingCarbs = Math.max(0, profile.carbTarget - eaten.carbs);
  const remainingFat = Math.max(0, profile.fatTarget - eaten.fat);

  const mealSuggestions = useMemo(() => {
    if (remainingCals <= 0) return [];
    return commonFoods
      .filter((f) => suitsMe(f, profile) && f.calories <= remainingCals && f.protein <= remainingProtein + 10 && f.carbs <= remainingCarbs + 20 && f.fat <= remainingFat + 10)
      .sort((a, b) => {
        const aScore = (a.protein / Math.max(1, remainingProtein)) * 3 + (a.calories / Math.max(1, remainingCals));
        const bScore = (b.protein / Math.max(1, remainingProtein)) * 3 + (b.calories / Math.max(1, remainingCals));
        return bScore - aScore;
      })
      .slice(0, 5);
  }, [remainingCals, remainingProtein, remainingCarbs, remainingFat, profile.diet, profile.vegan, profile.allergies]);

  if (remainingCals <= 100 || !mealSuggestions.length) return null;

  return (
    <Card style={styles.suggestCard}>
      <View style={styles.suggestHeader}>
        <View style={styles.suggestLeft}>
          <Ionicons name="bulb" size={18} color={colors.status.warning} />
          <Text style={styles.suggestTitle}>Fits your targets</Text>
        </View>
        <Text style={styles.suggestSub}>{remainingCals} kcal left</Text>
      </View>
      <Text style={styles.suggestHint}>
        Need {Math.round(remainingProtein)}g protein, {Math.round(remainingCarbs)}g carbs, {Math.round(remainingFat)}g fat
      </Text>
      {mealSuggestions.map((food) => (
        <Pressable
          key={food.id}
          onPress={() => onAdd(food)}
          style={({ pressed }) => [styles.suggestItem, pressed && { backgroundColor: colors.bg.elevated }]}
        >
          <View style={styles.suggestInfo}>
            <Text style={styles.suggestName}>{food.name}</Text>
            <Text style={styles.suggestMeta}>
              {food.calories} kcal · P:{food.protein}g C:{food.carbs}g F:{food.fat}g
            </Text>
          </View>
          <Ionicons name="add-circle" size={22} color={colors.accent.green} />
        </Pressable>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  suggestCard: { marginBottom: spacing.md },
  suggestHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  suggestLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  suggestTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  suggestSub: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.accent.green },
  suggestHint: { fontSize: fontSize.xs, color: colors.text.muted, marginBottom: spacing.md },
  suggestItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border.subtle,
  },
  suggestInfo: { flex: 1, marginRight: spacing.sm },
  suggestName: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, color: colors.text.primary },
  suggestMeta: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
});
