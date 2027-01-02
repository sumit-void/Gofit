import { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { useStore } from '../../lib/store';
import { Button, Pressable, Sheet } from '../ui';
import { FoodItem, MealType } from '../../lib/types';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { parseNum } from '../../lib/calculators';
import { toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { MEALS, mealForNow } from '../../lib/meals';

export function ManualEntryModal({ visible, onClose, onSave }: {
  visible: boolean; onClose: () => void; onSave: (food: FoodItem, meal: MealType) => void;
}) {
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [meal, setMeal] = useState<MealType>(mealForNow());
  const addCustomFood = useStore((s) => s.addCustomFood);

  const handleSave = () => {
    if (!name.trim() || !parseNum(calories)) { haptics.error(); toast('Add a name and calories first'); return; }
    const food: FoodItem = {
      id: 'custom_' + Date.now(),
      name: name.trim(),
      servingSize: 1,
      servingUnit: 'serving',
      calories: parseNum(calories),
      protein: parseNum(protein),
      carbs: parseNum(carbs),
      fat: parseNum(fat),
      isCustom: true,
    };
    addCustomFood(food);
    onSave(food, meal);
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Manual entry">

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Food Name</Text>
            <TextInput
              style={styles.textInput}
              value={name}
              onChangeText={setName}
              placeholder="e.g., Chicken Salad"
              placeholderTextColor={colors.text.muted}
            />
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Calories</Text>
              <TextInput
                style={styles.textInput}
                value={calories}
                onChangeText={setCalories}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.text.muted}
              />
            </View>
          </View>

          <View style={styles.inputRow}>
            {[
              { label: 'Protein (g)', state: protein, setter: setProtein },
              { label: 'Carbs (g)', state: carbs, setter: setCarbs },
              { label: 'Fat (g)', state: fat, setter: setFat },
            ].map(({ label, state, setter }) => (
              <View key={label} style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.inputLabel}>{label}</Text>
                <TextInput
                  style={styles.textInput}
                  value={state}
                  onChangeText={setter}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.text.muted}
                />
              </View>
            ))}
          </View>

          <View style={styles.mealChips}>
            {MEALS.map((m) => (
              <Pressable key={m.key} haptic="select" onPress={() => setMeal(m.key)} style={[styles.categoryChip, meal === m.key && styles.categoryChipActive]}>
                <Text style={[styles.categoryText, meal === m.key && styles.categoryTextActive]}>{m.label}</Text>
              </Pressable>
            ))}
          </View>
          <Button title="Add food" size="lg" onPress={handleSave} fullWidth style={{ marginTop: spacing.lg }} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  mealChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.bg.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    gap: 4,
  },
  categoryChipActive: {
    backgroundColor: colors.brand.blueBg,
    borderColor: colors.brand.blue,
  },
  categoryText: { fontSize: fontSize.xs, color: colors.text.muted },
  categoryTextActive: { color: colors.brand.blue, fontWeight: fontWeight.semibold },
  inputGroup: { marginBottom: spacing.md },
  inputLabel: { fontSize: fontSize.sm, color: colors.text.muted, marginBottom: spacing.xs },
  textInput: {
    backgroundColor: colors.bg.card,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.md,
    color: colors.text.primary,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  inputRow: { flexDirection: 'row', gap: spacing.md },
});
