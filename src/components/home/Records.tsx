import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { Card, Pressable } from '../ui';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { formatDuration, formatPace } from '../../lib/calculators';
import { PR_LABELS } from '../../lib/activities';
import { relativeDay } from '../../lib/dates';

export function RunningRecords() {
  const runningPRs = useStore((s) => s.runningPRs);
  if (!runningPRs.length) return null;

  return (
    <>
      <View style={styles.sectionHeader}>
        <Ionicons name="trophy" size={18} color={colors.status.warning} />
        <Text style={styles.sectionTitle}>Running PRs</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.prScroll}>
        {runningPRs.map((pr) => (
          <View key={pr.distance} style={styles.runPrCard}>
            <LinearGradient colors={['rgba(245,158,11,0.15)', 'rgba(245,158,11,0.05)']} style={styles.runPrGrad}>
              <Ionicons name="trophy" size={20} color={colors.status.warning} />
              <Text style={styles.runPrDist}>{PR_LABELS[pr.distance] || pr.distance}</Text>
              <Text style={styles.runPrTime}>
                {pr.distance === 'longest' ? `${pr.distanceKm.toFixed(1)} km` : formatDuration(pr.time)}
              </Text>
              <Text style={styles.runPrPace}>
                {pr.distance === 'longest' ? formatDuration(pr.time) : `${formatPace(pr.pace)}/km`}
              </Text>
            </LinearGradient>
          </View>
        ))}
      </ScrollView>
    </>
  );
}

export function Badges() {
  const runAchievements = useStore((s) => s.runAchievements);
  const unlockedAchievements = runAchievements.filter((a) => a.unlockedAt);
  const nearAchievements = runAchievements
    .filter((a) => !a.unlockedAt && a.target > 0)
    .sort((a, b) => (b.progress / b.target) - (a.progress / a.target))
    .slice(0, 3);
  if (!runAchievements.length) return null;

  return (
    <>
      <View style={styles.sectionHeader}>
        <Ionicons name="ribbon" size={18} color="#8B5CF6" />
        <Text style={styles.sectionTitle}>Achievements</Text>
        <Pressable onPress={() => router.push('/(tabs)/run')} style={styles.seeAllBtn}>
          <Text style={styles.seeAllText}>See All</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.brand.blue} />
        </Pressable>
      </View>
      {/* Unlocked badges */}
      {unlockedAchievements.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.badgeScroll}>
          {unlockedAchievements.slice(0, 8).map((a) => (
            <View key={a.id} style={styles.badgeCard}>
              <LinearGradient colors={[colors.status.warning, '#D97706']} style={styles.badgeIcon}>
                <Ionicons name={a.icon as keyof typeof Ionicons.glyphMap} size={20} color="#fff" />
              </LinearGradient>
              <Text style={styles.badgeTitle} numberOfLines={1}>{a.title}</Text>
            </View>
          ))}
        </ScrollView>
      )}
      {/* Near achievements */}
      {nearAchievements.length > 0 && (
        <Card style={styles.nearCard}>
          <Text style={styles.nearTitle}>Next badges</Text>
          {nearAchievements.map((a) => {
            const pct = Math.min(1, a.progress / a.target);
            return (
              <View key={a.id} style={styles.nearRow}>
                <View style={styles.nearIconWrap}>
                  <Ionicons name={a.icon as keyof typeof Ionicons.glyphMap} size={16} color={colors.text.muted} />
                </View>
                <View style={styles.nearInfo}>
                  <View style={styles.nearTop}>
                    <Text style={styles.nearName}>{a.title}</Text>
                    <Text style={styles.nearPct}>{Math.round(pct * 100)}%</Text>
                  </View>
                  <View style={styles.nearTrack}>
                    <View style={[styles.nearFill, { width: `${pct * 100}%` }]} />
                  </View>
                </View>
              </View>
            );
          })}
        </Card>
      )}
    </>
  );
}

export function GymRecords() {
  const personalRecords = useStore((s) => s.personalRecords);
  if (!personalRecords.length) return null;

  return (
    <>
      <View style={styles.sectionHeader}>
        <Ionicons name="barbell" size={18} color={colors.accent.green} />
        <Text style={styles.sectionTitle}>Gym PRs</Text>
      </View>
      {personalRecords.slice(0, 5).map((pr) => (
        <Card key={pr.exerciseId} style={styles.prCard}>
          <View style={styles.prRow}>
            <View>
              <Text style={styles.prName}>{pr.exerciseName}</Text>
              <Text style={styles.prDate}>{relativeDay(pr.date)}</Text>
            </View>
            <View style={styles.prValues}>
              <Text style={styles.prWeight}>{pr.weight}kg x {pr.reps}</Text>
              <Text style={styles.prEstimate}>~{pr.estimated1RM}kg 1RM</Text>
            </View>
          </View>
        </Card>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: fontSize.lg, fontWeight: fontWeight.semibold,
    color: colors.text.primary, marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm,
    marginBottom: spacing.md,
  },
  seeAllBtn: { flexDirection: 'row', alignItems: 'center', marginLeft: 'auto', gap: 2 },
  seeAllText: { fontSize: fontSize.sm, color: colors.brand.blue },
  prScroll: { marginBottom: spacing.xl },
  runPrCard: { marginRight: spacing.md, width: 110 },
  runPrGrad: { borderRadius: radius.lg, padding: spacing.md, alignItems: 'center', gap: spacing.xs },
  runPrDist: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.text.primary },
  runPrTime: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.status.warning },
  runPrPace: { fontSize: 10, color: colors.text.muted },
  badgeScroll: { marginBottom: spacing.md },
  badgeCard: { width: 72, alignItems: 'center', marginRight: spacing.md },
  badgeIcon: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs,
  },
  badgeTitle: { fontSize: 9, color: colors.text.muted, textAlign: 'center' },
  nearCard: { marginBottom: spacing.xl },
  nearTitle: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.muted, marginBottom: spacing.md },
  nearRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  nearIconWrap: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.bg.elevated, alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  nearInfo: { flex: 1 },
  nearTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  nearName: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, color: colors.text.primary },
  nearPct: { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.brand.blue },
  nearTrack: { height: 3, backgroundColor: colors.bg.elevated, borderRadius: 2, overflow: 'hidden' },
  nearFill: { height: '100%', backgroundColor: colors.brand.blue, borderRadius: 2 },
  prCard: { marginBottom: spacing.sm },
  prRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  prName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  prDate: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  prValues: { alignItems: 'flex-end' },
  prWeight: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.accent.green },
  prEstimate: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
});
