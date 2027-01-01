import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Pressable } from '../ui';
import { MEALS } from '../../lib/meals';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';
import { MealType } from '../../lib/types';

export function MealPicker({ value, onChange }: { value: MealType; onChange: (m: MealType) => void }) {
  return (
    <View style={styles.row}>
      {MEALS.map((m) => (
        <Pressable key={m.key} haptic="select" onPress={() => onChange(m.key)} accessibilityState={{ selected: value === m.key }} style={[styles.item, value === m.key && styles.on]}>
          <Text style={[styles.text, value === m.key && { color: colors.text.primary }]}>{m.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', backgroundColor: colors.bg.card, borderRadius: radius.md, padding: 4 },
  item: { flex: 1, height: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: colors.bg.elevated },
  text: { color: colors.text.secondary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
});
