import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Appear, Card, Pressable, RouteMap } from '../ui';
import { activityIcon, activityTitle, effortColor } from '../../lib/activities';
import { formatDuration, formatPace } from '../../lib/calculators';
import { relativeDay } from '../../lib/dates';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';
import { RunSession } from '../../lib/types';

export function RunHistory({ onOpen }: { onOpen: (run: RunSession) => void }) {
  const { width } = useWindowDimensions();
  const runs = useStore((s) => s.runs);
  if (!runs.length) return null;

  return (
    <>
      <Text style={styles.sectionTitle}>Recent Activities</Text>
      {runs.slice(0, 20).map((r, i) => (
        <Appear key={r.id} index={i}><Pressable onPress={() => onOpen(r)}>
          <Card style={styles.historyCard}>
            <View style={styles.historyTop}>
              <View style={styles.historyLeft}>
                <View style={styles.historyIconWrap}>
                  <Ionicons
                    name={activityIcon(r.activityType)}
                    size={18} color={colors.brand.blue}
                  />
                </View>
                <View>
                  <Text style={styles.historyTitle}>
                    {activityTitle(r)}
                  </Text>
                  <Text style={styles.historyDate}>{relativeDay(r.date)}</Text>
                </View>
              </View>
              {r.perceivedEffort && (
                <View style={styles.effortBadge}>
                  <Ionicons name="heart" size={10} color={effortColor(r.perceivedEffort)} />
                  <Text style={[styles.effortText, { color: effortColor(r.perceivedEffort) }]}>
                    {r.perceivedEffort}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.historyStats}>
              <HistoryStat label="Distance" value={`${r.distance.toFixed(2)} km`} />
              <HistoryStat label="Time" value={formatDuration(r.activeDuration || r.duration)} />
              <HistoryStat label="Pace" value={`${formatPace(r.avgPace)}/km`} />
              <HistoryStat label="Cal" value={`${r.calories}`} />
            </View>
            {r.route.length > 2 && (
              <View style={styles.historyMapWrap}>
                <RouteMap
                  route={r.route}
                  width={width - spacing.lg * 4}
                  height={130} strokeWidth={3}
                />
              </View>
            )}
          </Card>
        </Pressable></Appear>
      ))}
    </>
  );
}

function HistoryStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.historyStat}>
      <Text style={styles.historyStatValue}>{value}</Text>
      <Text style={styles.historyStatLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: fontSize.lg, fontWeight: fontWeight.semibold,
    color: colors.text.primary, marginBottom: spacing.md,
  },
  historyCard: { marginBottom: spacing.md },
  historyTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  historyLeft: { flexDirection: 'row', alignItems: 'center' },
  historyIconWrap: {
    width: 36, height: 36, borderRadius: radius.sm,
    backgroundColor: colors.brand.blueBg, alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  historyTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  historyDate: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  historyStats: { flexDirection: 'row', justifyContent: 'space-between' },
  historyStat: { alignItems: 'center' },
  historyStatValue: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.text.primary },
  historyStatLabel: { fontSize: 10, color: colors.text.muted, marginTop: 2 },
  historyMapWrap: {
    marginTop: spacing.md, backgroundColor: colors.bg.elevated,
    borderRadius: radius.sm, overflow: 'hidden',
  },
  effortBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: colors.bg.elevated, paddingHorizontal: spacing.sm,
    paddingVertical: 2, borderRadius: radius.full,
  },
  effortText: { fontSize: fontSize.xs, fontWeight: fontWeight.bold },
});
