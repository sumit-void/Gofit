import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from '../ui';
import { formatPace } from '../../lib/calculators';
import { adviseRun, RunKind, RunPlan } from '../../lib/coach';
import { useToday } from '../../lib/dates';
import { useStore } from '../../lib/store';
import { beginRun } from '../../lib/useCoach';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

const ICONS: Record<RunKind, keyof typeof Ionicons.glyphMap> = {
  first: 'leaf', longer: 'trending-up', faster: 'flash', easy: 'leaf', comeback: 'refresh',
};

export function RunOptions({ onlyBest }: { onlyBest?: boolean }) {
  const today = useToday();
  const runs = useStore((s) => s.runs);
  const { best, options, tip } = adviseRun(runs, today);
  const list: RunPlan[] = onlyBest ? [best] : [best, ...options.filter((o) => o.kind !== best.kind)];

  return (
    <View style={{ gap: spacing.sm, marginBottom: spacing.xl }}>
      {list.map((p) => (
        <Pressable key={p.kind} haptic="heavy" onPress={() => beginRun(p)} style={[styles.row, p.kind === best.kind && styles.best]}>
          <Ionicons name={ICONS[p.kind]} size={22} color={p.kind === best.kind ? colors.brand.blueLight : colors.text.secondary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{p.title}</Text>
            <Text style={styles.meta}>{p.km} km{p.pace ? ` at ${formatPace(p.pace)}/km` : ''}{p.stretchKm && p.stretchKm > p.km ? `, up to ${p.stretchKm} km if you feel great` : ''}</Text>
            <Text style={styles.why}>{p.why}</Text>
          </View>
          <Ionicons name="play-circle" size={30} color={colors.brand.blue} />
        </Pressable>
      ))}
      {tip && !onlyBest && <Text style={styles.tip}>{tip}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg, backgroundColor: colors.bg.card, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.bg.card },
  best: { borderColor: colors.brand.blue },
  title: { color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  meta: { color: colors.brand.blueLight, fontSize: fontSize.sm, fontWeight: fontWeight.medium, marginTop: 1 },
  why: { color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 18, marginTop: spacing.xs },
  tip: { color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 18, paddingHorizontal: spacing.xs, marginTop: spacing.xs },
});
