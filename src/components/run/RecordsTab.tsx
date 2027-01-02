import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Card } from '../ui';
import { PR_LABELS } from '../../lib/activities';
import { formatDuration, formatPace } from '../../lib/calculators';
import { relativeDay } from '../../lib/dates';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, spacing } from '../../lib/theme';

export function PRsTab() {
  const runningPRs = useStore((s) => s.runningPRs);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Personal Records</Text>
      {runningPRs.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Ionicons name="trophy-outline" size={48} color={colors.text.muted} />
          <Text style={styles.emptyText}>Complete runs to set PRs</Text>
          <Text style={styles.emptySub}>Your fastest 1K, 5K, 10K, half and full marathon are found inside every run</Text>
        </Card>
      ) : (
        runningPRs.map((pr) => (
          <Card key={pr.distance} style={styles.prCard}>
            <View style={styles.prRow}>
              <View style={styles.prLeft}>
                <View style={styles.prIconWrap}>
                  <Ionicons name="trophy" size={20} color={colors.status.warning} />
                </View>
                <View>
                  <Text style={styles.prLabel}>{PR_LABELS[pr.distance] || pr.distance}</Text>
                  <Text style={styles.prDate}>{relativeDay(pr.date)}</Text>
                </View>
              </View>
              <View style={styles.prRight}>
                <Text style={styles.prTime}>{pr.distance === 'longest' ? `${pr.distanceKm.toFixed(2)} km` : formatDuration(pr.time)}</Text>
                <Text style={styles.prPace}>{pr.distance === 'longest' ? formatDuration(pr.time) : `${formatPace(pr.pace)}/km`}</Text>
              </View>
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingTop: 20 },
  screenTitle: {
    fontSize: fontSize.xxxl, fontWeight: fontWeight.bold,
    color: colors.text.primary, marginBottom: spacing.lg,
  },
  prCard: { marginBottom: spacing.sm },
  prRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  prLeft: { flexDirection: 'row', alignItems: 'center' },
  prIconWrap: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.status.warningBg, alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  prLabel: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  prDate: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  prRight: { alignItems: 'flex-end' },
  prTime: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.accent.green },
  prPace: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  emptyCard: { alignItems: 'center', paddingVertical: spacing.xxl },
  emptyText: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.text.primary, marginTop: spacing.md },
  emptySub: { fontSize: fontSize.sm, color: colors.text.muted, marginTop: spacing.xs, textAlign: 'center', paddingHorizontal: spacing.lg },
});
