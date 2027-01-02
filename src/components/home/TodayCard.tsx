import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { ActivityRings, Card, CountUp, Pressable } from '../ui';
import { moveMinutes } from '../../lib/stats';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, spacing } from '../../lib/theme';

const MOVE_GOAL_MIN = 30;

export function TodayCard({ today, kcal, water }: { today: string; kcal: number; water: number }) {
  const profile = useStore((s) => s.profile);
  const runs = useStore((s) => s.runs);
  const workouts = useStore((s) => s.workouts);
  const steps = useStore((s) => s.steps);
  const prefs = useStore((s) => s.prefs);

  const moveMin = moveMinutes(runs, workouts, today);

  const walked = steps[today]?.steps ?? 0;
  const rows = [
    ...(prefs.steps ? [{ label: 'Steps', value: walked, goal: prefs.stepGoal.toLocaleString(), progress: walked / prefs.stepGoal, color: colors.status.info, to: '/steps' as const, decimals: 0 }] : []),
    { label: 'Move', value: moveMin, goal: `${MOVE_GOAL_MIN} min`, progress: moveMin / MOVE_GOAL_MIN, color: colors.accent.green, to: '/(tabs)/gym' as const },
    { label: 'Eat', value: kcal, goal: `${profile.calorieTarget} kcal`, progress: kcal / profile.calorieTarget, color: colors.status.warning, to: '/(tabs)/nutrition' as const },
    { label: 'Drink', value: water / 1000, goal: `${(profile.waterTarget / 1000).toFixed(1)} L`, progress: water / profile.waterTarget, color: colors.brand.blueLight, to: '/(tabs)/nutrition' as const, decimals: 1 },
  ];

  return (
    <Card style={styles.card}>
      <ActivityRings rings={rows} stroke={rows.length > 3 ? 11 : 13} />
      <View style={styles.rows}>
        {rows.map((r) => (
          <Pressable key={r.label} onPress={() => router.navigate(r.to)} style={styles.row} accessibilityLabel={`${r.label}, ${Math.round(r.progress * 100)}% of goal`}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: r.color }]}>{r.label}</Text>
              <View style={styles.valueRow}>
                <CountUp value={r.value} format={(n) => (r.decimals ? n.toFixed(r.decimals) : Math.round(n).toLocaleString())} style={styles.value} />
                <Text style={styles.goal}> / {r.goal}</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={14} color={colors.text.muted} />
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl, marginBottom: spacing.lg },
  rows: { flex: 1, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center' },
  label: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  valueRow: { flexDirection: 'row', alignItems: 'baseline' },
  value: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary },
  goal: { fontSize: fontSize.xs, color: colors.text.secondary },
});
