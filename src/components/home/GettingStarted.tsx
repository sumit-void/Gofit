import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Bar, Card, Pressable } from '../ui';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, spacing } from '../../lib/theme';

export function GettingStarted() {
  const hasWater = useStore((s) => Object.values(s.waterLog).some((ml) => ml > 0));
  const hasMeal = useStore((s) => Object.values(s.meals).some((m) => m.length > 0));
  const hasActivity = useStore((s) => s.runs.length + s.workouts.length > 0);
  const addWater = useStore((s) => s.addWater);

  const steps = [
    { done: hasWater, title: 'Drink a glass of water', hint: 'Tap to add 250 ml', run: () => addWater(250) },
    { done: hasMeal, title: 'Log your first meal', hint: 'Search idli, dal, rice and more', run: () => { useStore.setState({ foodRequested: true }); router.navigate('/(tabs)/nutrition'); } },
    { done: hasActivity, title: 'Go for a short walk or run', hint: 'We\'ll map it for you', run: () => router.navigate('/(tabs)/run') },
  ];
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;

  return (
    <Card style={{ marginBottom: spacing.lg }}>
      <View style={styles.head}>
        <Text style={styles.title}>Get started</Text>
        <Text style={styles.count}>{done} of {steps.length}</Text>
      </View>
      <Bar progress={done / steps.length} color={colors.accent.green} height={6} />
      {steps.map((s) => (
        <Pressable key={s.title} haptic="success" disabled={s.done} onPress={s.run} style={styles.step}>
          <Ionicons name={s.done ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={s.done ? colors.accent.green : colors.text.muted} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.stepTitle, s.done && styles.stepDone]}>{s.title}</Text>
            {!s.done && <Text style={styles.hint}>{s.hint}</Text>}
          </View>
          {!s.done && <Ionicons name="chevron-forward" size={16} color={colors.text.muted} />}
        </Pressable>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: spacing.md },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.text.primary },
  count: { fontSize: fontSize.sm, color: colors.text.secondary },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.lg },
  stepTitle: { fontSize: fontSize.md, fontWeight: fontWeight.medium, color: colors.text.primary },
  stepDone: { color: colors.text.muted, textDecorationLine: 'line-through' },
  hint: { fontSize: fontSize.xs, color: colors.text.secondary, marginTop: 1 },
});
