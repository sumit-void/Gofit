import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { format } from 'date-fns/format';
import { useLocalSearchParams } from 'expo-router';
import { Card, LineChart, Pressable, Screen } from '../components/ui';
import { parseDay } from '../lib/dates';
import { liftProgress, paceProgress } from '../lib/stats';
import { formatPace } from '../lib/calculators';
import { useStore } from '../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../lib/theme';

const label = (day: string) => format(parseDay(day), 'd MMM');

export default function ProgressScreen() {
  const { exercise } = useLocalSearchParams<{ exercise?: string }>();
  const { width } = useWindowDimensions();
  const chartWidth = width - spacing.lg * 4;
  const workouts = useStore((s) => s.workouts);
  const runs = useStore((s) => s.runs);
  const measurements = useStore((s) => s.measurements);

  const lifts = useMemo(() => {
    const seen = new Map<string, { id: string; name: string; count: number }>();
    workouts.forEach((w) => w.exercises.forEach((e) => {
      const old = seen.get(e.exerciseId);
      seen.set(e.exerciseId, { id: e.exerciseId, name: e.exerciseName, count: (old?.count ?? 0) + 1 });
    }));
    return [...seen.values()].sort((a, b) => b.count - a.count);
  }, [workouts]);
  const [picked, setPicked] = useState<string | undefined>(exercise);
  const selected = lifts.find((l) => l.id === picked) ?? lifts[0];
  const lift = selected ? liftProgress(workouts, selected.id) : [];
  const weights = measurements.filter((m) => m.weight).slice().sort((a, b) => a.date.localeCompare(b.date));
  const paces = paceProgress(runs);

  return (
    <Screen title="Progress">
      <Text style={styles.section}>Strength</Text>
      {selected ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md }}>
            {lifts.map((l) => (
              <Pressable key={l.id} haptic="select" onPress={() => setPicked(l.id)} style={[styles.chip, l.id === selected.id && styles.chipOn]}>
                <Text style={[styles.chipText, l.id === selected.id && { color: colors.accent.greenLight }]}>{l.name}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Card>
            <Text style={styles.title}>{selected.name}</Text>
            <Text style={styles.body}>Best single rep, estimated from your sets (kg)</Text>
            <LineChart points={lift.map((p) => ({ label: label(p.date), value: p.value }))} width={chartWidth} color={colors.accent.green} unit="kg" />
            {lift.length > 1 && <Change from={lift[0].value} to={lift[lift.length - 1].value} unit="kg" />}
          </Card>
        </>
      ) : <Card><Text style={styles.body}>Finish a workout to see your strength here.</Text></Card>}

      <Text style={styles.section}>Running pace</Text>
      <Card>
        {paces.length ? (
          <>
            <Text style={styles.body}>Average minutes per km. Lower is faster.</Text>
            <LineChart points={paces.map((p) => ({ label: label(p.date), value: Math.round(p.value * 100) / 100 }))} width={chartWidth} color={colors.brand.blue} unit="minutes per km" />
            <Text style={styles.body}>Latest {formatPace(paces[paces.length - 1].value)}/km</Text>
          </>
        ) : <Text style={styles.body}>Record a run of 1 km or more to see your pace here.</Text>}
      </Card>

      <Text style={styles.section}>Body weight</Text>
      <Card>
        {weights.length ? (
          <>
            <LineChart points={weights.map((m) => ({ label: label(m.date), value: m.weight! }))} width={chartWidth} color="#A78BFA" unit="kg" />
            {weights.length > 1 && <Change from={weights[0].weight!} to={weights[weights.length - 1].weight!} unit="kg" />}
          </>
        ) : <Text style={styles.body}>Log your weight to see the trend.</Text>}
      </Card>
    </Screen>
  );
}

function Change({ from, to, unit }: { from: number; to: number; unit: string }) {
  const diff = Math.round((to - from) * 10) / 10;
  return <View><Text style={styles.body}>{diff === 0 ? 'No change' : `${diff > 0 ? 'Up' : 'Down'} ${Math.abs(diff)} ${unit}`} since you started</Text></View>;
}

const styles = StyleSheet.create({
  section: { color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginTop: spacing.lg, marginBottom: spacing.md },
  title: { color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  body: { color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 19, marginVertical: 2 },
  chip: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.bg.card, marginRight: spacing.sm },
  chipOn: { backgroundColor: colors.accent.greenBg },
  chipText: { color: colors.text.secondary, fontSize: fontSize.sm, fontWeight: fontWeight.medium },
});
