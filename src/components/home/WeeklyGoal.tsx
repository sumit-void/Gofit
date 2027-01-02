import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore } from '../../lib/store';
import { Card } from '../ui';
import { colors, spacing, fontSize, fontWeight } from '../../lib/theme';
import { weekStartKey } from '../../lib/dates';
import { goalProgress, goalText, runTotals } from '../../lib/week';

export function WeeklyGoal({ today }: { today: string }) {
  const goal = useStore((s) => s.runGoals.find((g) => g.type === 'weekly' && g.isActive));
  const runs = useStore((s) => s.runs);
  if (!goal) return null;
  const week = runTotals(runs, weekStartKey(today));
  const progress = goalProgress(goal, week);

  return (
    <Card style={styles.goalCard}>
      <View style={styles.goalHeader}>
        <View style={styles.goalLeft}>
          <View style={styles.goalIconWrap}>
            <Ionicons name="flag" size={16} color={colors.brand.blue} />
          </View>
          <View>
            <Text style={styles.goalTitle}>Weekly Goal</Text>
            <Text style={styles.goalSub}>
              {goalText(goal, week)}
            </Text>
          </View>
        </View>
        <Text style={styles.goalPct}>{Math.min(100, Math.round(progress * 100))}%</Text>
      </View>
      <View style={styles.goalTrack}>
        <LinearGradient
          colors={progress >= 1 ? [colors.accent.green, colors.accent.greenDark] : [colors.brand.blue, '#1D4ED8']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={[styles.goalFill, { width: `${Math.min(100, progress * 100)}%` }]}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  goalCard: { marginBottom: spacing.lg },
  goalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  goalLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  goalIconWrap: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.brand.blueBg, alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  goalTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  goalSub: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  goalPct: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.brand.blue },
  goalTrack: { height: 6, backgroundColor: colors.bg.elevated, borderRadius: 3, overflow: 'hidden' },
  goalFill: { height: '100%', borderRadius: 3 },
});
