import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Card, Pressable, Sheet } from '../ui';
import { formatDuration, parseNum } from '../../lib/calculators';
import { useToday, weekStartKey } from '../../lib/dates';
import { confirm, toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

export function GoalsTab() {
  const runs = useStore((s) => s.runs);
  const runGoals = useStore((s) => s.runGoals);
  const addRunGoal = useStore((s) => s.addRunGoal);
  const deleteRunGoal = useStore((s) => s.deleteRunGoal);
  const [showAdd, setShowAdd] = useState(false);
  const [goalType, setGoalType] = useState<'weekly' | 'monthly'>('weekly');
  const [goalMetric, setGoalMetric] = useState<'distance' | 'count' | 'time'>('distance');
  const [goalTarget, setGoalTarget] = useState('');

  const today = useToday();
  const thisWeekRuns = runs.filter((r) => r.date >= weekStartKey(today));
  const thisMonthRuns = runs.filter((r) => r.date.startsWith(today.slice(0, 7)));

  const getProgress = (goal: typeof runGoals[0]) => {
    const relevantRuns = goal.type === 'weekly' ? thisWeekRuns : thisMonthRuns;
    if (goal.metric === 'distance') return relevantRuns.reduce((s, r) => s + r.distance, 0);
    if (goal.metric === 'count') return relevantRuns.length;
    return relevantRuns.reduce((s, r) => s + (r.activeDuration || r.duration), 0);
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.screenTitle}>Goals</Text>
        <Pressable onPress={() => setShowAdd(true)} style={styles.addBtn}>
          <Ionicons name="add" size={24} color={colors.brand.blue} />
        </Pressable>
      </View>

      {runGoals.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Ionicons name="flag-outline" size={48} color={colors.text.muted} />
          <Text style={styles.emptyText}>Set a training goal</Text>
          <Text style={styles.emptySub}>Track your weekly or monthly distance, time, or run count</Text>
          <Pressable onPress={() => setShowAdd(true)} style={styles.emptyBtn}>
            <Text style={styles.emptyBtnText}>Add Goal</Text>
          </Pressable>
        </Card>
      ) : (
        runGoals.map((goal) => {
          const progress = getProgress(goal);
          const pct = Math.min(1, progress / goal.target);
          return (
            <Card key={goal.id} style={styles.goalItemCard}>
              <View style={styles.goalItemHeader}>
                <View>
                  <Text style={styles.goalItemTitle}>
                    {goal.type === 'weekly' ? 'Weekly' : 'Monthly'} {goal.metric}
                  </Text>
                  <Text style={styles.goalItemSub}>
                    {goal.metric === 'distance' ? `${progress.toFixed(1)} / ${goal.target} km`
                      : goal.metric === 'count' ? `${progress} / ${goal.target} activities`
                      : `${formatDuration(progress)} / ${formatDuration(goal.target)}`}
                  </Text>
                </View>
                <Pressable onPress={() => confirm('Delete goal?', 'Your activities are not affected.', 'Delete', () => deleteRunGoal(goal.id))} haptic="none">
                  <Ionicons name="trash-outline" size={18} color={colors.status.error} />
                </Pressable>
              </View>
              <View style={styles.goalTrack}>
                <LinearGradient
                  colors={pct >= 1 ? [colors.accent.green, colors.accent.greenDark] : [colors.brand.blue, '#1D4ED8']}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={[styles.goalFillGrad, { width: `${pct * 100}%` }]}
                />
              </View>
              <Text style={styles.goalPctText}>
                {pct >= 1 ? 'Goal reached!' : `${Math.round(pct * 100)}% complete`}
              </Text>
            </Card>
          );
        })
      )}

      {/* Add Goal Modal */}
      <Sheet visible={showAdd} onClose={() => setShowAdd(false)} title="New goal">
            <Text style={styles.settingLabel}>Period</Text>
            <View style={styles.chipRow}>
              {(['weekly', 'monthly'] as const).map((t) => (
                <Pressable key={t} onPress={() => setGoalType(t)}
                  style={[styles.chip, goalType === t && styles.chipActive]}>
                  <Text style={[styles.chipText, goalType === t && styles.chipTextActive]}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.settingLabel}>Metric</Text>
            <View style={styles.chipRow}>
              {([
                { key: 'distance' as const, label: 'Distance (km)' },
                { key: 'count' as const, label: 'Run Count' },
                { key: 'time' as const, label: 'Time (min)' },
              ]).map((m) => (
                <Pressable key={m.key} onPress={() => setGoalMetric(m.key)}
                  style={[styles.chip, goalMetric === m.key && styles.chipActive]}>
                  <Text style={[styles.chipText, goalMetric === m.key && styles.chipTextActive]}>
                    {m.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.settingLabel}>Target</Text>
            <TextInput
              style={styles.textInput}
              value={goalTarget}
              onChangeText={setGoalTarget}
              keyboardType="numeric"
              placeholder={goalMetric === 'distance' ? '20' : goalMetric === 'count' ? '4' : '120'}
              placeholderTextColor={colors.text.muted}
            />
            <Pressable
              onPress={() => {
                const target = parseNum(goalTarget);
                if (!target) { haptics.error(); toast('Enter a target first'); return; }
                addRunGoal({ type: goalType, metric: goalMetric, target: goalMetric === 'time' ? target * 60 : target, isActive: true });
                setShowAdd(false);
                setGoalTarget('');
              }}
              style={styles.saveGoalBtn}
            >
              <Text style={styles.saveGoalText}>Save Goal</Text>
            </Pressable>
          </Sheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingTop: 20 },
  screenTitle: {
    fontSize: fontSize.xxxl, fontWeight: fontWeight.bold,
    color: colors.text.primary, marginBottom: spacing.lg,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  addBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.brand.blueBg, alignItems: 'center', justifyContent: 'center',
  },
  goalTrack: { height: 6, backgroundColor: colors.bg.elevated, borderRadius: 3, overflow: 'hidden', marginBottom: spacing.xs },
  goalFillGrad: { height: '100%', borderRadius: 3 },
  goalItemCard: { marginBottom: spacing.md },
  goalItemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm },
  goalItemTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary, textTransform: 'capitalize' },
  goalItemSub: { fontSize: fontSize.sm, color: colors.text.muted, marginTop: 2 },
  goalPctText: { fontSize: fontSize.xs, color: colors.brand.blue, marginTop: spacing.xs },
  settingLabel: { fontSize: fontSize.sm, color: colors.text.muted, marginBottom: spacing.xs, marginTop: spacing.sm },
  textInput: {
    backgroundColor: colors.bg.card, borderRadius: radius.md,
    paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
    fontSize: fontSize.md, color: colors.text.primary,
    borderWidth: 1, borderColor: colors.border.subtle,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    backgroundColor: colors.bg.card, borderRadius: radius.full,
    borderWidth: 1, borderColor: colors.border.subtle,
  },
  chipActive: { backgroundColor: colors.brand.blueBg, borderColor: colors.brand.blue },
  chipText: { fontSize: fontSize.sm, color: colors.text.muted },
  chipTextActive: { color: colors.brand.blue },
  saveGoalBtn: {
    backgroundColor: colors.brand.blue, borderRadius: radius.md,
    paddingVertical: spacing.lg, alignItems: 'center', marginTop: spacing.lg,
  },
  saveGoalText: { color: '#fff', fontWeight: fontWeight.bold, fontSize: fontSize.md },
  emptyCard: { alignItems: 'center', paddingVertical: spacing.xxl },
  emptyText: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.text.primary, marginTop: spacing.md },
  emptySub: { fontSize: fontSize.sm, color: colors.text.muted, marginTop: spacing.xs, textAlign: 'center', paddingHorizontal: spacing.lg },
  emptyBtn: {
    marginTop: spacing.lg, backgroundColor: colors.brand.blueBg,
    paddingHorizontal: spacing.xl, paddingVertical: spacing.sm, borderRadius: radius.md,
  },
  emptyBtnText: { color: colors.brand.blue, fontWeight: fontWeight.semibold, fontSize: fontSize.sm },
});
