import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { format } from 'date-fns/format';
import { Appear, Bar, BarChart, Button, Card, CountUp, Pressable, Screen } from '../components/ui';
import { parseDay, relativeDay, shiftDay, useToday, weekStartKey } from '../lib/dates';
import { confirm, toast } from '../lib/feedback';
import { stepsSupported, syncSteps, turnOffSteps, turnOnSteps } from '../lib/steps';
import { walkMinutes } from '../lib/stepStats';
import { useStore } from '../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../lib/theme';

const GOALS = [5000, 6000, 8000, 10000, 12000];

export default function StepsScreen() {
  const today = useToday();
  const { width } = useWindowDimensions();
  const steps = useStore((s) => s.steps);
  const runs = useStore((s) => s.runs);
  const prefs = useStore((s) => s.prefs);
  const updatePrefs = useStore((s) => s.updatePrefs);
  const refreshDerived = useStore((s) => s.refreshDerived);
  const [day, setDay] = useState(today);
  const [range, setRange] = useState<7 | 30>(7);

  useEffect(() => { syncSteps(); }, []);

  const enable = async () => {
    const result = await turnOnSteps();
    if (result === 'denied') toast('Allow physical activity in the app\'s settings first');
    if (result === 'unsupported') toast('This phone needs a newer Google Play services');
  };

  if (!prefs.steps) {
    return (
      <Screen title="Steps">
        <Card>
          <Text style={styles.heading}>Count my steps all day</Text>
          <Text style={styles.body}>
            Your phone counts your walking in the background, even when GoFit is closed. Cars, buses and trains don't count because you aren't stepping. It uses very little battery and stays on this phone.
          </Text>
          {Platform.OS === 'android' && stepsSupported()
            ? <Button title="Turn on step counting" onPress={enable} fullWidth style={{ marginTop: spacing.lg }} />
            : <Text style={[styles.body, { color: colors.status.warning }]}>Step counting needs an Android phone with up-to-date Google Play services.</Text>}
        </Card>
      </Screen>
    );
  }

  const data = steps[day];
  const count = data?.steps ?? 0;
  const from = range === 7 ? weekStartKey(today) : shiftDay(today, -29);
  const days = Array.from({ length: range }, (_, i) => shiftDay(from, i));
  const counted = days.filter((d) => d <= today && steps[d]);
  const average = counted.length ? Math.round(counted.reduce((t, d) => t + steps[d].steps, 0) / counted.length) : 0;
  const chartWidth = width - spacing.lg * 4;

  return (
    <Screen title="Steps">
      <Appear>
        <Text style={styles.day}>{relativeDay(day, today)}</Text>
        <CountUp value={count} format={(n) => Math.round(n).toLocaleString()} style={styles.count} />
        <Text style={styles.goalText}>
          {count >= prefs.stepGoal ? 'Goal reached' : `${(prefs.stepGoal - count).toLocaleString()} to go of ${prefs.stepGoal.toLocaleString()}`}
        </Text>
        <Bar progress={count / prefs.stepGoal} color={colors.accent.green} height={10} />
        <View style={styles.facts}>
          {[[((data?.meters ?? 0) / 1000).toFixed(1), 'km'], [String(data?.kcal ?? 0), 'kcal'], [String(walkMinutes(data, runs, day)), 'min walking']].map(([v, l]) => (
            <View key={l} style={styles.fact}><Text style={styles.factValue}>{v}</Text><Text style={styles.factLabel}>{l}</Text></View>
          ))}
        </View>
      </Appear>

      <Appear index={1}>
        <Card style={styles.card}>
          <Text style={styles.heading}>By hour</Text>
          <BarChart
            width={chartWidth} color={colors.accent.green} summary={`Steps by hour, ${count} in total`}
            bars={(data?.hours ?? Array<number>(24).fill(0)).map((value, h) => ({ value, label: h % 6 === 0 ? `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}` : '' }))}
          />
        </Card>
      </Appear>

      <Appear index={2}>
        <Card style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.heading}>{range === 7 ? 'This week' : 'Last 30 days'}</Text>
            <Pressable haptic="select" onPress={() => setRange(range === 7 ? 30 : 7)}><Text style={styles.link}>{range === 7 ? '30 days' : 'Week'}</Text></Pressable>
          </View>
          <BarChart
            width={chartWidth} color={colors.accent.green} goal={prefs.stepGoal} summary={`Average ${average} steps a day`}
            bars={days.map((d, i) => ({ value: steps[d]?.steps ?? 0, label: range === 7 ? format(parseDay(d), 'EEEEE') : i % 7 === 0 ? format(parseDay(d), 'd MMM') : '' }))}
          />
          <Text style={styles.body}>Average {average.toLocaleString()} a day</Text>
        </Card>
      </Appear>

      <Text style={styles.section}>History</Text>
      {Object.keys(steps).sort().reverse().slice(0, 14).map((d) => (
        <Pressable key={d} haptic="select" onPress={() => setDay(d)} style={[styles.history, d === day && styles.historyOn]}>
          <Text style={styles.historyDay}>{relativeDay(d, today)}</Text>
          <Text style={styles.historyCount}>{steps[d].steps.toLocaleString()}</Text>
        </Pressable>
      ))}

      <Text style={styles.section}>Daily goal</Text>
      <View style={styles.goals}>
        {GOALS.map((g) => (
          <Pressable key={g} haptic="select" onPress={() => { updatePrefs({ stepGoal: g }); refreshDerived(); }} style={[styles.goal, prefs.stepGoal === g && styles.goalOn]}>
            <Text style={[styles.goalLabel, prefs.stepGoal === g && { color: colors.accent.greenLight }]}>{g.toLocaleString()}</Text>
          </Pressable>
        ))}
      </View>
      <Button
        title="Stop counting steps" variant="ghost" style={{ marginTop: spacing.xl }}
        onPress={() => confirm('Stop counting?', 'Your past days are kept.', 'Stop', () => { turnOffSteps().catch(() => {}); refreshDerived(); })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  day: { color: colors.text.secondary, fontSize: fontSize.md },
  count: { color: colors.text.primary, fontSize: 56, lineHeight: 64, fontWeight: fontWeight.black },
  goalText: { color: colors.text.secondary, fontSize: fontSize.md, marginBottom: spacing.md },
  facts: { flexDirection: 'row', marginVertical: spacing.xl },
  fact: { flex: 1, alignItems: 'center' },
  factValue: { color: colors.text.primary, fontSize: fontSize.xl, fontWeight: fontWeight.bold },
  factLabel: { color: colors.text.secondary, fontSize: fontSize.xs },
  card: { marginBottom: spacing.lg },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  heading: { color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.md },
  body: { color: colors.text.secondary, fontSize: fontSize.md, lineHeight: 21, marginTop: spacing.sm },
  link: { color: colors.brand.blueLight, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  section: { color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginTop: spacing.lg, marginBottom: spacing.md },
  history: { flexDirection: 'row', justifyContent: 'space-between', padding: spacing.lg, borderRadius: radius.md },
  historyOn: { backgroundColor: colors.bg.card },
  historyDay: { color: colors.text.secondary, fontSize: fontSize.md },
  historyCount: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  goals: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  goal: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.full, backgroundColor: colors.bg.card },
  goalOn: { backgroundColor: colors.accent.greenBg },
  goalLabel: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
});
