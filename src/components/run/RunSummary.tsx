import React, { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Confetti, ElevationChart, MapExplorer, PaceChart, Pressable, RouteMap } from '../ui';
import { KeptBanner } from '../coach/KeptBanner';
import { activityNoun, activityTitle, effortColor, PR_LABELS, RUN_TYPES } from '../../lib/activities';
import { formatDuration, formatPace } from '../../lib/calculators';
import { shareGpx } from '../../lib/backup';
import { relativeDay } from '../../lib/dates';
import { confirm, toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';
import { RunSession } from '../../lib/types';

export function RunSummary({ run, onClose }: { run: RunSession; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const chartWidth = width - spacing.lg * 4;
  const shoes = useStore((s) => s.shoes);
  const deleteRun = useStore((s) => s.deleteRun);
  const result = useStore((s) => (s.lastRunResult?.id === run.id ? s.lastRunResult : null));
  const isRide = run.activityType === 'bike';
  const wins = result ? [
    ...result.prs.map((key) => ({ icon: 'trophy' as const, title: `New ${PR_LABELS[key]} record` })),
    ...result.badges.map((b) => ({ icon: b.icon as keyof typeof Ionicons.glyphMap, title: `${b.title} unlocked` })),
  ] : [];
  const [explore, setExplore] = useState(false);
  const enter = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!result) return;
    if (wins.length) haptics.celebrate(); else haptics.success();
    Animated.spring(enter, { toValue: 1, useNativeDriver: true, bounciness: 12 }).start();
  }, []);

  const share = () => Share.share({
    message: `${activityTitle(run)}: ${run.distance.toFixed(2)} km in ${formatDuration(run.activeDuration || run.duration)} ` +
      `(${isRide ? `${run.avgSpeed.toFixed(1)} km/h` : `${formatPace(run.avgPace)}/km`}). Tracked with GoFit.`,
  }).catch(() => {});
  const remove = () => confirm('Delete this activity?', 'Records and goals will be recalculated without it.', 'Delete', () => {
    onClose();
    deleteRun(run.id);
    toast('Activity deleted');
  });

  const shoe = shoes.find((s) => s.id === run.shoeId);

  return (
    <View style={styles.container}>
    <ScrollView contentContainerStyle={[styles.summaryContent, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl }]}>
      <View style={styles.summaryHeader}>
        <View>
          <Text style={styles.summaryTitle}>
            {activityTitle(run)}
          </Text>
          <Text style={styles.summaryDate}>{relativeDay(run.date)}{run.activityType === 'run' ? ` · ${RUN_TYPES.find((t) => t.key === run.runType)?.label ?? 'Easy'}` : ''}</Text>
          {run.perceivedEffort && (
            <View style={[styles.effortBadgeLg, { backgroundColor: effortColor(run.perceivedEffort) + '20' }]}>
              <Ionicons name="heart" size={14} color={effortColor(run.perceivedEffort)} />
              <Text style={[styles.effortBadgeLgText, { color: effortColor(run.perceivedEffort) }]}>
                Effort: {run.perceivedEffort}/10
              </Text>
            </View>
          )}
        </View>
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={colors.text.primary} />
        </Pressable>
      </View>

      {wins.length > 0 && (
        <Animated.View style={[styles.wins, { opacity: enter, transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }]}>
          {wins.map((w) => (
            <View key={w.title} style={styles.win}>
              <Ionicons name={w.icon} size={20} color={colors.status.warning} />
              <Text style={styles.winText}>{w.title}</Text>
            </View>
          ))}
        </Animated.View>
      )}
      {result && <KeptBanner />}
      {run.notes ? <Text style={styles.notes}>{run.notes}</Text> : null}

      {/* Route Map */}
      {run.route.length > 2 && (
        <Pressable onPress={() => setExplore(true)} style={styles.summaryMap} accessibilityLabel="Open map">
          <RouteMap route={run.route}
            width={width - spacing.lg * 2} height={240}
             />
        <View style={styles.expand}><Ionicons name="expand" size={16} color="#fff" /></View>
        </Pressable>
      )}

      {/* Key Stats */}
      <View style={styles.keyStatsRow}>
        <KeyStat label="Distance" value={run.distance.toFixed(2)} unit="km" big />
        <KeyStat label="Time" value={formatDuration(run.activeDuration || run.duration)} unit="" big />
        {isRide
          ? <KeyStat label="Avg Speed" value={run.avgSpeed.toFixed(1)} unit="km/h" big />
          : <KeyStat label="Avg Pace" value={formatPace(run.avgPace)} unit="/km" big />}
      </View>

      {/* Elevation Profile */}
      {run.route.filter((p) => p.altitude !== undefined).length >= 3 && (
        <Card style={styles.detailCard}>
          <Text style={styles.detailTitle}>Elevation Profile</Text>
          <ElevationChart route={run.route} width={chartWidth} height={120} />
          <View style={styles.elevStats}>
            <View style={styles.elevStat}>
              <Ionicons name="arrow-up" size={14} color={colors.accent.green} />
              <Text style={styles.elevValue}>{(run.elevationGain || 0).toFixed(0)}m</Text>
            </View>
            <View style={styles.elevStat}>
              <Ionicons name="arrow-down" size={14} color={colors.status.error} />
              <Text style={styles.elevValue}>{(run.elevationLoss || 0).toFixed(0)}m</Text>
            </View>
          </View>
        </Card>
      )}

      {/* Pace Chart */}
      {run.splits.length > 1 && (
        <Card style={styles.detailCard}>
          <Text style={styles.detailTitle}>Pace Analysis</Text>
          <PaceChart splits={run.splits} width={chartWidth} height={140} />
        </Card>
      )}

      {/* Details */}
      <Card style={styles.detailCard}>
        <Text style={styles.detailTitle}>Details</Text>
        <View style={styles.detailGrid}>
          <DetailRow label="Avg Speed" value={`${run.avgSpeed.toFixed(1)} km/h`} />
          <DetailRow label="Max Speed" value={`${(run.maxSpeed || 0).toFixed(1)} km/h`} />
          <DetailRow label="Calories" value={`${run.calories} kcal`} />
          <DetailRow label="Elevation Gain" value={`${(run.elevationGain || 0).toFixed(0)} m`} />
          <DetailRow label="Elevation Loss" value={`${(run.elevationLoss || 0).toFixed(0)} m`} />
          <DetailRow label="Total Time" value={formatDuration(run.duration)} />
          <DetailRow label="Active Time" value={formatDuration(run.activeDuration || run.duration)} />
          {run.pausedTime > 0 && <DetailRow label="Paused Time" value={formatDuration(run.pausedTime)} />}
          <DetailRow label="Activity" value={activityNoun(run.activityType)} />
          {shoe && <DetailRow label="Shoe" value={shoe.name} />}
        </View>
      </Card>

      {/* Splits */}
      {run.splits.length > 0 && (
        <Card style={styles.detailCard}>
          <Text style={styles.detailTitle}>Splits</Text>
          <View style={styles.splitsHeader}>
            <Text style={[styles.splitColHead, { flex: 0.5 }]}>KM</Text>
            <Text style={[styles.splitColHead, { flex: 1 }]}>PACE</Text>
            <Text style={[styles.splitColHead, { flex: 1 }]}>TIME</Text>
          </View>
          {run.splits.map((split, i) => {
            const fastestPace = Math.min(...run.splits.map((s) => s.pace));
            const slowestPace = Math.max(...run.splits.map((s) => s.pace));
            const range = slowestPace - fastestPace || 1;
            const pct = 1 - (split.pace - fastestPace) / range;
            const barColor = pct > 0.7 ? colors.accent.green : pct > 0.3 ? colors.status.warning : colors.status.error;
            return (
              <View key={i} style={styles.splitRow}>
                <Text style={[styles.splitCol, { flex: 0.5 }]}>{split.distance ? split.distance.toFixed(2) : split.km}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.splitCol}>{formatPace(split.pace)}/km</Text>
                  <View style={styles.splitBar}>
                    <View style={[styles.splitBarFill, { width: `${pct * 100}%`, backgroundColor: barColor }]} />
                  </View>
                </View>
                <Text style={[styles.splitCol, { flex: 1 }]}>{formatDuration(split.duration)}</Text>
              </View>
            );
          })}
        </Card>
      )}

      <Pressable onPress={onClose} style={styles.doneBtn}>
        <LinearGradient colors={[colors.brand.blue, '#1D4ED8']} style={styles.doneBtnGrad}>
          <Text style={styles.doneBtnText}>Done</Text>
        </LinearGradient>
      </Pressable>
      <View style={styles.footer}>
        <Button title="Share" variant="secondary" onPress={share} style={{ flex: 1 }} />
 {run.route.length > 1 && <Button title="GPX" variant="secondary" onPress={() => shareGpx(run).catch(() => toast('Couldn\'t create the file'))} style={{ flex: 1 }} />}
        <Button title="Delete" variant="danger" onPress={remove} style={{ flex: 1 }} />
      </View>
    </ScrollView>
    {wins.length > 0 && <Confetti />}
    {explore && <MapExplorer route={run.route} onClose={() => setExplore(false)} />}
    </View>
  );
}

function KeyStat({ label, value, unit, big }: { label: string; value: string; unit: string; big?: boolean }) {
  return (
    <View style={styles.keyStat}>
      <Text style={styles.keyStatLabel}>{label}</Text>
      <Text style={[styles.keyStatValue, big && styles.keyStatValueBig]}>{value}</Text>
      <Text style={styles.keyStatUnit}>{unit}</Text>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  summaryContent: { padding: spacing.lg, paddingTop: 60 },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.xl },
  summaryTitle: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text.primary },
  summaryDate: { fontSize: fontSize.md, color: colors.text.muted, marginTop: 4 },
  effortBadgeLg: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full, marginTop: spacing.sm, alignSelf: 'flex-start' },
  effortBadgeLgText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bg.card, alignItems: 'center', justifyContent: 'center' },
  keyStatsRow: {
    flexDirection: 'row', backgroundColor: colors.bg.card, borderRadius: radius.lg,
    padding: spacing.xl, marginBottom: spacing.lg,
    borderWidth: 1, borderColor: colors.border.subtle,
  },
  detailCard: { marginBottom: spacing.lg },
  detailTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.text.primary, marginBottom: spacing.md },
  elevStats: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xl, marginTop: spacing.sm },
  elevStat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  elevValue: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.primary },
  detailGrid: { gap: spacing.sm },
  splitsHeader: { flexDirection: 'row', paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border.default, marginBottom: spacing.sm },
  splitColHead: { fontSize: fontSize.xs, color: colors.text.muted, fontWeight: fontWeight.bold },
  splitRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
  splitCol: { fontSize: fontSize.sm, color: colors.text.primary, fontWeight: fontWeight.medium },
  splitBar: { height: 3, backgroundColor: colors.bg.elevated, borderRadius: 2, marginTop: 4, overflow: 'hidden' },
  splitBarFill: { height: '100%', borderRadius: 2 },
  doneBtn: { marginTop: spacing.md },
  doneBtnGrad: { borderRadius: radius.md, paddingVertical: spacing.lg, alignItems: 'center' },
  doneBtnText: { color: '#fff', fontWeight: fontWeight.bold, fontSize: fontSize.lg },
  keyStat: { flex: 1, alignItems: 'center' },
  keyStatLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginBottom: spacing.xs },
  keyStatValue: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text.primary },
  keyStatValueBig: { fontSize: fontSize.xxl },
  keyStatUnit: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border.subtle },
  detailLabel: { fontSize: fontSize.sm, color: colors.text.muted },
  detailValue: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.primary },
  expand: { position: 'absolute', top: 10, right: 10, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(9,9,11,0.8)', alignItems: 'center', justifyContent: 'center' },
  summaryMap: { marginBottom: spacing.xl },
  wins: {
    backgroundColor: colors.status.warningBg, borderRadius: radius.lg, borderWidth: 1, borderColor: 'rgba(245,158,11,0.35)',
    padding: spacing.lg, gap: spacing.md, marginBottom: spacing.lg,
  },
  win: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  winText: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  notes: { color: colors.text.secondary, fontSize: fontSize.md, lineHeight: 22, marginBottom: spacing.lg },
  footer: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
});
