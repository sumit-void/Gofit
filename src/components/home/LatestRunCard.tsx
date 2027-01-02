import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Card, RouteMap } from '../ui';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { formatDuration, formatPace } from '../../lib/calculators';
import { activityIcon, activityTitle, effortColor } from '../../lib/activities';
import { relativeDay } from '../../lib/dates';
import { RunSession } from '../../lib/types';

export function LatestRunCard({ run }: { run: RunSession }) {
  const { width } = useWindowDimensions();
  return (
    <Card style={styles.latestRunCard}>
      <View style={styles.latestRunHeader}>
        <View style={styles.latestRunLeft}>
          <View style={styles.latestRunIconWrap}>
            <Ionicons name={activityIcon(run.activityType)} size={20} color={colors.brand.blue} />
          </View>
          <View>
            <Text style={styles.latestRunTitle}>{activityTitle(run)}</Text>
            <Text style={styles.latestRunDate}>{relativeDay(run.date)}</Text>
          </View>
        </View>
        {run.perceivedEffort && (
          <View style={[styles.effortBadge, { backgroundColor: effortColor(run.perceivedEffort) + '20' }]}>
            <Ionicons name="heart" size={12} color={effortColor(run.perceivedEffort)} />
            <Text style={[styles.effortBadgeText, { color: effortColor(run.perceivedEffort) }]}>{run.perceivedEffort}/10</Text>
          </View>
        )}
      </View>

      {/* Stats Row */}
      <View style={styles.latestStatsRow}>
        <View style={styles.latestStat}>
          <Text style={styles.latestStatValue}>{run.distance.toFixed(2)}</Text>
          <Text style={styles.latestStatUnit}>km</Text>
        </View>
        <View style={styles.latestDivider} />
        <View style={styles.latestStat}>
          <Text style={styles.latestStatValue}>{formatDuration(run.activeDuration || run.duration)}</Text>
          <Text style={styles.latestStatUnit}>time</Text>
        </View>
        <View style={styles.latestDivider} />
        <View style={styles.latestStat}>
          <Text style={styles.latestStatValue}>{formatPace(run.avgPace)}</Text>
          <Text style={styles.latestStatUnit}>avg pace</Text>
        </View>
      </View>

      {/* Mini detail row */}
      <View style={styles.latestDetailRow}>
        <View style={styles.latestDetail}>
          <Ionicons name="flame-outline" size={13} color={colors.status.warning} />
          <Text style={styles.latestDetailText}>{run.calories} cal</Text>
        </View>
        <View style={styles.latestDetail}>
          <Ionicons name="speedometer-outline" size={13} color={colors.brand.blue} />
          <Text style={styles.latestDetailText}>{run.avgSpeed.toFixed(1)} km/h</Text>
        </View>
        {(run.elevationGain || 0) > 0 && (
          <View style={styles.latestDetail}>
            <Ionicons name="trending-up" size={13} color={colors.accent.green} />
            <Text style={styles.latestDetailText}>{(run.elevationGain || 0).toFixed(0)}m</Text>
          </View>
        )}
      </View>

      {/* Mini Route Map */}
      {run.route.length > 2 && (
        <View style={styles.latestMapWrap}>
          <RouteMap route={run.route} width={width - spacing.lg * 4} height={150} strokeWidth={3} />
        </View>
      )}

      {/* Split highlights */}
      {run.splits.length > 0 && (
        <View style={styles.splitHighlights}>
          {run.splits.slice(0, 5).map((split, i) => {
            const best = Math.min(...run.splits.map((s) => s.pace));
            const isBest = split.pace === best && run.splits.length > 1;
            return (
              <View key={i} style={[styles.splitChip, isBest && styles.splitChipBest]}>
                <Text style={[styles.splitChipKm, isBest && { color: colors.accent.green }]}>K{split.km}</Text>
                <Text style={[styles.splitChipPace, isBest && { color: colors.accent.green }]}>{formatPace(split.pace)}</Text>
              </View>
            );
          })}
          {run.splits.length > 5 && (
            <View style={styles.splitChip}>
              <Text style={styles.splitChipKm}>+{run.splits.length - 5}</Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.latestViewMore}>
        <Text style={styles.latestViewMoreText}>View details</Text>
        <Ionicons name="chevron-forward" size={14} color={colors.brand.blue} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  latestRunCard: { marginBottom: spacing.lg },
  latestRunHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  latestRunLeft: { flexDirection: 'row', alignItems: 'center' },
  latestRunIconWrap: {
    width: 40, height: 40, borderRadius: radius.sm,
    backgroundColor: colors.brand.blueBg, alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  latestRunTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  latestRunDate: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  effortBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full,
  },
  effortBadgeText: { fontSize: fontSize.xs, fontWeight: fontWeight.bold },
  latestStatsRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.bg.elevated, borderRadius: radius.md,
    padding: spacing.lg, marginBottom: spacing.md,
  },
  latestStat: { flex: 1, alignItems: 'center' },
  latestStatValue: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary },
  latestStatUnit: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  latestDivider: { width: 1, height: 32, backgroundColor: colors.border.subtle },
  latestDetailRow: { flexDirection: 'row', gap: spacing.lg, marginBottom: spacing.md },
  latestDetail: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  latestDetailText: { fontSize: fontSize.xs, color: colors.text.muted },
  latestMapWrap: {
    backgroundColor: colors.bg.elevated, borderRadius: radius.sm,
    overflow: 'hidden', marginBottom: spacing.sm,
  },
  splitHighlights: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  splitChip: {
    backgroundColor: colors.bg.elevated, borderRadius: radius.sm,
    paddingHorizontal: spacing.sm, paddingVertical: 4,
    alignItems: 'center',
  },
  splitChipBest: { backgroundColor: colors.accent.greenBg },
  splitChipKm: { fontSize: 9, color: colors.text.muted, fontWeight: fontWeight.bold },
  splitChipPace: { fontSize: fontSize.xs, color: colors.text.primary, fontWeight: fontWeight.medium },
  latestViewMore: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingTop: spacing.sm },
  latestViewMoreText: { fontSize: fontSize.sm, color: colors.brand.blue },
});
