import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { Pressable, Sheet, StatCard } from '../ui';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { formatDuration } from '../../lib/calculators';
import { weekReport, WeeklyReport } from '../../lib/week';

export function WeekNumbers({ today }: { today: string }) {
  const runs = useStore((s) => s.runs);
  const workouts = useStore((s) => s.workouts);
  const meals = useStore((s) => s.meals);
  const waterLog = useStore((s) => s.waterLog);
  const measurements = useStore((s) => s.measurements);
  const report = useMemo(() => weekReport({ runs, workouts, meals, waterLog, measurements }, today), [runs, workouts, meals, waterLog, measurements, today]);
  const [open, setOpen] = useState(false);

  return (
    <>
      <View style={styles.statsGrid}>
        <StatCard
          title="Workouts"
          value={report.totalWorkouts.toString()}
          subtitle="this week"
          icon="barbell"
          color={colors.accent.green}
          gradient={colors.gradient.green}
        />
        <View style={{ width: spacing.md }} />
        <StatCard
          title="Runs"
          value={report.totalRuns.toString()}
          subtitle={`${report.totalRunDistance.toFixed(1)} km`}
          icon="footsteps"
          color={colors.brand.blue}
          gradient={colors.gradient.blue}
        />
      </View>

      <Pressable onPress={() => router.push('/progress')} style={styles.progressBtn}>
        <Ionicons name="trending-up" size={20} color={colors.accent.greenLight} />
        <Text style={[styles.reportBtnTitle, { flex: 1 }]}>Progress charts</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
      </Pressable>

      <Pressable onPress={() => setOpen(true)} style={({ pressed }) => [pressed && { opacity: 0.9 }]}>
        <LinearGradient
          colors={['#1F2937', '#18181B']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={styles.reportBtn}
        >
          <Ionicons name="stats-chart" size={20} color="#fff" />
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <Text style={styles.reportBtnTitle}>Weekly Report</Text>
            <Text style={styles.reportBtnSub}>
              {report.totalWorkouts + report.totalRuns} sessions · {report.totalRunDistance.toFixed(1)}km run
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.7)" />
        </LinearGradient>
      </Pressable>
      <WeekReportSheet report={report} visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

function WeekReportSheet({ report, visible, onClose }: { report: WeeklyReport; visible: boolean; onClose: () => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Your week so far">
      <View style={styles.reportGrid}>
        <View style={styles.reportItem}>
          <Ionicons name="barbell" size={20} color={colors.brand.blue} />
          <Text style={styles.reportValue}>{report.totalWorkouts}</Text>
          <Text style={styles.reportLabel}>Workouts</Text>
        </View>
        <View style={styles.reportItem}>
          <Ionicons name="footsteps" size={20} color={colors.accent.green} />
          <Text style={styles.reportValue}>{report.totalRuns}</Text>
          <Text style={styles.reportLabel}>Runs</Text>
        </View>
        <View style={styles.reportItem}>
          <Ionicons name="navigate" size={20} color="#8B5CF6" />
          <Text style={styles.reportValue}>{report.totalRunDistance.toFixed(1)}</Text>
          <Text style={styles.reportLabel}>km Run</Text>
        </View>
        <View style={styles.reportItem}>
          <Ionicons name="time" size={20} color={colors.status.warning} />
          <Text style={styles.reportValue}>{formatDuration(report.totalRunTime)}</Text>
          <Text style={styles.reportLabel}>Run Time</Text>
        </View>
      </View>
      <View style={styles.reportSection}>
        <Text style={styles.reportSectionTitle}>Nutrition</Text>
        <View style={styles.reportRow}>
          <Text style={styles.reportRowLabel}>Calories Burned</Text>
          <Text style={[styles.reportRowValue, { color: colors.accent.green }]}>{report.totalCaloriesBurned}</Text>
        </View>
        <View style={styles.reportRow}>
          <Text style={styles.reportRowLabel}>Calories Consumed</Text>
          <Text style={[styles.reportRowValue, { color: colors.brand.blue }]}>{report.totalCaloriesConsumed}</Text>
        </View>
        <View style={styles.reportRow}>
          <Text style={styles.reportRowLabel}>Avg Protein / day</Text>
          <Text style={styles.reportRowValue}>{report.avgProtein}g</Text>
        </View>
        <View style={styles.reportRow}>
          <Text style={styles.reportRowLabel}>Avg Carbs / day</Text>
          <Text style={styles.reportRowValue}>{report.avgCarbs}g</Text>
        </View>
        <View style={styles.reportRow}>
          <Text style={styles.reportRowLabel}>Avg Fat / day</Text>
          <Text style={styles.reportRowValue}>{report.avgFat}g</Text>
        </View>
      </View>
      <View style={styles.reportSection}>
        <Text style={styles.reportSectionTitle}>Hydration & Body</Text>
        <View style={styles.reportRow}>
          <Text style={styles.reportRowLabel}>Avg Water / day</Text>
          <Text style={[styles.reportRowValue, { color: '#06B6D4' }]}>{(report.avgWater / 1000).toFixed(1)}L</Text>
        </View>
        {report.weightChange != null && report.weightChange !== 0 && (
          <View style={styles.reportRow}>
            <Text style={styles.reportRowLabel}>Weight Change</Text>
            <Text style={[styles.reportRowValue, { color: report.weightChange < 0 ? colors.accent.green : colors.status.warning }]}>
              {report.weightChange > 0 ? '+' : ''}{report.weightChange.toFixed(1)} kg
            </Text>
          </View>
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  statsGrid: { flexDirection: 'row', marginBottom: spacing.xxl },
  reportBtn: {
    flexDirection: 'row', alignItems: 'center',
    padding: spacing.lg, borderRadius: radius.lg,
    marginBottom: spacing.lg,
  },
  progressBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg,
    backgroundColor: colors.bg.card, marginBottom: spacing.md,
  },
  reportBtnTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: '#fff' },
  reportBtnSub: { fontSize: fontSize.xs, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  reportGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    marginBottom: spacing.lg,
  },
  reportItem: {
    width: '50%', alignItems: 'center',
    paddingVertical: spacing.md,
  },
  reportValue: {
    fontSize: fontSize.xl, fontWeight: fontWeight.bold,
    color: colors.text.primary, marginTop: spacing.xs,
  },
  reportLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  reportSection: {
    backgroundColor: colors.bg.elevated, borderRadius: radius.md,
    padding: spacing.md, marginBottom: spacing.md,
  },
  reportSectionTitle: {
    fontSize: fontSize.md, fontWeight: fontWeight.semibold,
    color: colors.text.primary, marginBottom: spacing.md,
  },
  reportRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: spacing.xs,
  },
  reportRowLabel: { fontSize: fontSize.sm, color: colors.text.muted },
  reportRowValue: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.primary },
});
