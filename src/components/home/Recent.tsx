import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { Card, Pressable } from '../ui';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { formatDuration, formatPace } from '../../lib/calculators';
import { activityIcon, activityNoun, effortColor } from '../../lib/activities';
import { relativeDay } from '../../lib/dates';

export function RecentWorkouts() {
  const workouts = useStore((s) => s.workouts);
  if (!workouts.length) return null;

  return (
    <>
      <Text style={styles.sectionTitle}>Recent Workouts</Text>
      {workouts.slice(0, 3).map((w) => (
        <Card key={w.id} style={styles.recentCard}>
          <View style={styles.recentRow}>
            <View style={[styles.recentIcon, { backgroundColor: colors.accent.greenBg }]}>
              <Ionicons name="barbell" size={18} color={colors.accent.green} />
            </View>
            <View style={styles.recentInfo}>
              <Text style={styles.recentName}>{w.name}</Text>
              <Text style={styles.recentMeta}>
                {w.exercises.length} exercises &middot; {relativeDay(w.date)}
              </Text>
            </View>
            {w.rating && (
              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={12} color={colors.status.warning} />
                <Text style={styles.ratingText}>{w.rating}</Text>
              </View>
            )}
          </View>
        </Card>
      ))}
    </>
  );
}

export function RecentRuns() {
  const runs = useStore((s) => s.runs);
  if (runs.length < 2) return null;

  return (
    <>
      <Text style={styles.sectionTitle}>Recent Runs</Text>
      {runs.slice(1, 4).map((r) => (
        <Pressable key={r.id} onPress={() => router.push('/(tabs)/run')}>
          <Card style={styles.recentCard}>
            <View style={styles.recentRow}>
              <View style={[styles.recentIcon, { backgroundColor: colors.brand.blueBg }]}>
                <Ionicons name={activityIcon(r.activityType)} size={18} color={colors.brand.blue} />
              </View>
              <View style={styles.recentInfo}>
                <Text style={styles.recentName}>
                  {r.distance.toFixed(2)} km {activityNoun(r.activityType)}
                </Text>
                <Text style={styles.recentMeta}>
                  {formatDuration(r.activeDuration || r.duration)} &middot; {formatPace(r.avgPace)}/km &middot; {relativeDay(r.date)}
                </Text>
              </View>
              {r.perceivedEffort && (
                <View style={[styles.ratingBadge, { backgroundColor: effortColor(r.perceivedEffort) + '20' }]}>
                  <Ionicons name="heart" size={12} color={effortColor(r.perceivedEffort)} />
                  <Text style={[styles.ratingText, { color: effortColor(r.perceivedEffort) }]}>{r.perceivedEffort}</Text>
                </View>
              )}
            </View>
          </Card>
        </Pressable>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: fontSize.lg, fontWeight: fontWeight.semibold,
    color: colors.text.primary, marginBottom: spacing.md,
  },
  recentCard: { marginBottom: spacing.sm },
  recentRow: { flexDirection: 'row', alignItems: 'center' },
  recentIcon: {
    width: 40, height: 40, borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center', marginRight: spacing.md,
  },
  recentInfo: { flex: 1 },
  recentName: { fontSize: fontSize.md, fontWeight: fontWeight.medium, color: colors.text.primary },
  recentMeta: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  ratingBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.status.warningBg,
    paddingHorizontal: spacing.sm, paddingVertical: 3,
    borderRadius: radius.full, gap: 3,
  },
  ratingText: { fontSize: fontSize.xs, color: colors.status.warning, fontWeight: fontWeight.semibold },
});
