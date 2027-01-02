import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { Card, MacroBar, Pressable, ProgressRing } from '../../components/ui';
import { commonFoods } from '../../data/foods';
import { FoodItem, MealEntry, MealType } from '../../lib/types';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { adviseFood } from '../../lib/coach';
import { parseDay, relativeDay, shiftDay, useToday } from '../../lib/dates';
import { toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { suitsMe } from '../../lib/foodFacts';
import { MEALS, mealForNow, mealTotals } from '../../lib/meals';
import { native } from '../../native';
import { EditEntry } from '../../components/food/EditEntry';
import { FoodPreferences } from '../../components/food/FoodPreferences';
import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays';
import { MealCard } from '../../components/food/MealCard';
import { WaterIntake } from '../../components/food/WaterIntake';
import { FitsYourTargets } from '../../components/food/FitsYourTargets';
import { FoodSearchModal } from '../../components/food/FoodSearch';
import { ManualEntryModal } from '../../components/food/ManualEntry';

export default function NutritionScreen() {
  const profile = useStore((s) => s.profile);
  const addMealEntry = useStore((s) => s.addMealEntry);
  const removeMealEntry = useStore((s) => s.removeMealEntry);

  const today = useToday();
  const [daysBack, setDaysBack] = useState(0);
  const day = shiftDay(today, -daysBack);
  const entries = useStore((s) => s.meals[day]) ?? [];
  const eaten = mealTotals(entries);

  const [addingMeal, setAddingMeal] = useState<MealType | null>(null);
  const [showManual, setShowManual] = useState(false);

  const requested = useStore((s) => s.foodRequested);
  useEffect(() => {
    if (!requested) return;
    useStore.setState({ foodRequested: false });
    setDaysBack(0);
    setAddingMeal(mealForNow());
  }, [requested]);

  const foodDay = useStore((s) => s.foodDay);
  useEffect(() => {
    if (!foodDay) return;
    useStore.setState({ foodDay: null });
    setDaysBack(Math.max(0, differenceInCalendarDays(parseDay(today), parseDay(foodDay))));
  }, [foodDay]);
  const [editing, setEditing] = useState<MealEntry | null>(null);
  const [showPrefs, setShowPrefs] = useState(false);
  const log = (mode: string) => router.push({ pathname: '/food/log', params: { mode, date: day } });

  const remainingCals = Math.round(Math.max(0, profile.calorieTarget - eaten.calories));

  const nudge = adviseFood(profile, { kcal: eaten.calories, protein: eaten.protein }, commonFoods, daysBack ? 21 : new Date().getHours(), (f) => suitsMe(f, profile));

  const handleAddFood = (food: FoodItem, mealType: MealType, servings: number = 1) => {
    addMealEntry({
      foodItem: food,
      servings,
      mealType,
      date: day,
      time: new Date().toISOString(),
    });
    setAddingMeal(null);
    haptics.success();
    const added = useStore.getState().meals[day];
    const id = added[added.length - 1].id;
    toast(`${food.name} added to ${mealType}`, { label: 'Undo', onPress: () => removeMealEntry(day, id) });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.titleRow}>
        <Text style={styles.screenTitle}>Food</Text>
        <Pressable onPress={() => setShowPrefs(true)} style={styles.dayBtn} accessibilityLabel="What you eat"><Ionicons name="options" size={20} color={colors.text.primary} /></Pressable>
        <Pressable onPress={() => router.push('/food/story')} style={styles.dayBtn} accessibilityLabel="Your food story"><Ionicons name="calendar" size={20} color={colors.text.primary} /></Pressable>
      </View>

      <View style={styles.dayRow}>
        <Pressable haptic="select" onPress={() => setDaysBack(daysBack + 1)} style={styles.dayBtn} accessibilityLabel="Previous day">
          <Ionicons name="chevron-back" size={20} color={colors.text.primary} />
        </Pressable>
        <Text style={styles.dayText}>{relativeDay(day, today)}</Text>
        <Pressable
          haptic="select" disabled={daysBack === 0} onPress={() => setDaysBack(daysBack - 1)}
          style={[styles.dayBtn, daysBack === 0 && { opacity: 0.3 }]} accessibilityLabel="Next day"
        >
          <Ionicons name="chevron-forward" size={20} color={colors.text.primary} />
        </Pressable>
      </View>

      <Pressable onPress={() => log('text')} style={styles.tell} accessibilityLabel="Tell me what you ate">
        <Text style={styles.tellText}>What did you eat?</Text>
        {!!native && <Pressable haptic="medium" onPress={() => log('voice')} style={styles.tellBtn} accessibilityLabel="Say what you ate"><Ionicons name="mic" size={22} color={colors.text.inverse} /></Pressable>}
        <Pressable haptic="medium" onPress={() => log('photo')} style={styles.tellBtn} accessibilityLabel="Photograph your plate"><Ionicons name="camera" size={22} color={colors.text.inverse} /></Pressable>
      </Pressable>

      {/* Daily Summary */}
      <Card style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <ProgressRing
            progress={profile.calorieTarget > 0 ? eaten.calories / profile.calorieTarget : 0}
            size={130}
            strokeWidth={12}
            color={eaten.calories > profile.calorieTarget ? colors.status.error : colors.accent.green}
            value={`${Math.round(eaten.calories)}`}
            label="kcal eaten"
            sublabel={`${remainingCals} left`}
          />
          <View style={styles.macroSummary}>
            <MacroBar label="Protein" current={eaten.protein} target={profile.proteinTarget} color={colors.macro.protein} />
            <MacroBar label="Carbs" current={eaten.carbs} target={profile.carbTarget} color={colors.macro.carbs} />
            <MacroBar label="Fat" current={eaten.fat} target={profile.fatTarget} color={colors.macro.fat} />
          </View>
        </View>
      </Card>

      <Card style={styles.nudge}>
        <View style={styles.nudgeRow}>
          <Ionicons name="fitness" size={18} color={colors.accent.greenLight} />
          <Text style={styles.nudgeText}>{nudge.text}</Text>
        </View>
        {nudge.food && (
          <Pressable haptic="medium" onPress={() => handleAddFood(nudge.food!, mealForNow(), nudge.servings)} style={styles.nudgeAdd}>
            <Text style={styles.nudgeFood}>
              {nudge.servings !== 1 ? `${nudge.servings} × ` : ''}{nudge.food.name}, {Math.round(nudge.food.protein * nudge.servings!)} g protein
            </Text>
            <Ionicons name="add-circle" size={24} color={colors.accent.green} />
          </Pressable>
        )}
      </Card>

      {/* Quick Actions */}
      <View style={styles.quickRow}>
        <Pressable
          onPress={() => router.push({ pathname: '/food/barcode', params: { date: day } })}
          style={({ pressed }) => [styles.quickBtn, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="barcode" size={20} color={colors.status.info} />
          <Text style={styles.quickBtnText}>Scan Barcode</Text>
        </Pressable>
        <Pressable
          onPress={() => setShowManual(true)}
          style={({ pressed }) => [styles.quickBtn, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="create" size={20} color={colors.accent.green} />
          <Text style={styles.quickBtnText}>Manual Entry</Text>
        </Pressable>
      </View>

      {MEALS.map((m) => (
        <MealCard key={m.key} meal={m} entries={entries.filter((e) => e.mealType === m.key)} day={day} onAdd={() => setAddingMeal(m.key)} onEdit={setEditing} />
      ))}

      <WaterIntake day={day} />

      <FitsYourTargets eaten={eaten} onAdd={(food) => handleAddFood(food, mealForNow())} />

      <View style={{ height: 90 }} />

      <EditEntry entry={editing} onClose={() => setEditing(null)} />
      <FoodPreferences visible={showPrefs} onClose={() => setShowPrefs(false)} />

      {/* Food Search Modal */}
      {addingMeal && (
        <FoodSearchModal
          visible={true}
          mealType={addingMeal}
          onClose={() => setAddingMeal(null)}
          onSelect={handleAddFood}
        />
      )}

      {/* Manual Entry Modal */}
      {showManual && (
        <ManualEntryModal
          visible={true}
          onClose={() => setShowManual(false)}
          onSave={(food, meal) => {
            handleAddFood(food, meal);
            setShowManual(false);
          }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  tell: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.bg.card, borderRadius: radius.xl, padding: spacing.sm, paddingLeft: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.accent.green },
  tellText: { flex: 1, color: colors.text.secondary, fontSize: fontSize.lg },
  tellBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent.green, alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, backgroundColor: colors.bg.primary },
  content: { padding: spacing.lg, paddingTop: 60 },
  screenTitle: { flex: 1,
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    color: colors.text.primary,
    marginBottom: spacing.xxl,
  },
  summaryCard: { marginBottom: spacing.lg },
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  macroSummary: { flex: 1, marginLeft: spacing.xl },
  quickRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xxl },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.card,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    gap: spacing.sm,
  },
  quickBtnText: { fontSize: fontSize.sm, color: colors.text.secondary, fontWeight: fontWeight.medium },
  nudge: { marginBottom: spacing.lg },
  nudgeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  nudgeText: { flex: 1, color: colors.text.primary, fontSize: fontSize.md, lineHeight: 21 },
  nudgeAdd: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.accent.greenBg },
  nudgeFood: { flex: 1, color: colors.accent.greenLight, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  dayRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: -spacing.md, marginBottom: spacing.lg },
  dayBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.bg.card, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
});
