import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Pressable, Sheet } from '../ui';
import { ALLERGENS } from '../../lib/foodFacts';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';
import { UserProfile } from '../../lib/types';

const DIETS: { label: string; diet: UserProfile['diet']; vegan: boolean }[] = [
  { label: 'Everything', diet: 'all', vegan: false }, { label: 'Vegetarian', diet: 'veg', vegan: false },
  { label: 'Veg + eggs', diet: 'egg', vegan: false }, { label: 'Vegan', diet: 'veg', vegan: true },
];

export function FoodPreferences({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const profile = useStore((s) => s.profile);
  const update = useStore((s) => s.updateProfile);
  const avoid = profile.allergies ?? [];
  return (
    <Sheet visible={visible} onClose={onClose} title="What you eat">
      <Text style={styles.label}>My diet</Text>
      <View style={styles.wrap}>
        {DIETS.map((d) => <Chip key={d.label} label={d.label} on={(profile.diet ?? 'all') === d.diet && !!profile.vegan === d.vegan} onPress={() => update({ diet: d.diet, vegan: d.vegan })} />)}
      </View>
      <Text style={styles.label}>I avoid</Text>
      <View style={styles.wrap}>
        {ALLERGENS.map((a) => <Chip key={a} label={a[0].toUpperCase() + a.slice(1)} on={avoid.includes(a)} onPress={() => update({ allergies: avoid.includes(a) ? avoid.filter((x) => x !== a) : [...avoid, a] })} />)}
      </View>
      <Text style={styles.note}>I won't suggest these and I'll warn you when you log them. I go by usual recipes and can miss things, so with a real allergy always check the ingredients yourself.</Text>
    </Sheet>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable haptic="select" onPress={onPress} accessibilityState={{ selected: on }} style={[styles.chip, on && styles.chipOn]}>
      <Text style={[styles.chipText, on && { color: colors.text.inverse }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginTop: spacing.md, marginBottom: spacing.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  chip: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.full, backgroundColor: colors.bg.card },
  chipOn: { backgroundColor: colors.accent.green },
  chipText: { color: colors.text.primary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  note: { color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 20, marginTop: spacing.md },
});
