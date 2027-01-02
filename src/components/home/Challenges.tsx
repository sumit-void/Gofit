import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore } from '../../lib/store';
import { Card, Pressable } from '../ui';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { weekEndKey, weekStartKey } from '../../lib/dates';
import { toast } from '../../lib/feedback';
import { Challenge } from '../../lib/types';

const DEFAULT_CHALLENGES: Omit<Challenge, 'id'>[] = [
  { title: '10K Week', description: 'Run 10km this week', icon: 'footsteps', type: 'distance', target: 10, progress: 0, unit: 'km', startDate: '', endDate: '', completed: false, color: colors.brand.blue },
  { title: 'Workout Warrior', description: 'Complete 5 workouts this week', icon: 'barbell', type: 'workouts', target: 5, progress: 0, unit: 'sessions', startDate: '', endDate: '', completed: false, color: colors.accent.green },
  { title: 'Hydration Hero', description: 'Drink 21L of water this week', icon: 'water', type: 'water', target: 21000, progress: 0, unit: 'ml', startDate: '', endDate: '', completed: false, color: '#06B6D4' },
  { title: 'Full Week', description: 'Be active on all 7 days this week', icon: 'flame', type: 'streak', target: 7, progress: 0, unit: 'days', startDate: '', endDate: '', completed: false, color: colors.status.warning },
];

export function Challenges({ today }: { today: string }) {
  const challenges = useStore((s) => s.challenges);
  const joinChallenge = useStore((s) => s.joinChallenge);
  const updateChallengeProgress = useStore((s) => s.updateChallengeProgress);
  const active = challenges.filter((c) => c.endDate >= today);
  const open = DEFAULT_CHALLENGES.filter((d) => !active.some((c) => c.title === d.title));

  return (
    <>
      <View style={styles.sectionHeader}>
        <Ionicons name="trophy" size={18} color="#8B5CF6" />
        <Text style={styles.sectionTitle}>Weekly Challenges</Text>
      </View>
      {active.map((c) => {
          const pct = Math.min(1, c.progress / c.target);
          return (
            <Card key={c.id} style={styles.challengeCard}>
              <View style={styles.challengeRow}>
                <View style={[styles.challengeIcon, { backgroundColor: c.color + '20' }]}>
                  <Ionicons name={c.icon as keyof typeof Ionicons.glyphMap} size={18} color={c.color} />
                </View>
                <View style={styles.challengeInfo}>
                  <View style={styles.challengeTop}>
                    <Text style={styles.challengeName}>{c.title}</Text>
                    <Text style={[styles.challengePct, { color: c.color }]}>{c.completed ? 'Done' : `${Math.round(pct * 100)}%`}</Text>
                  </View>
                  <Text style={styles.challengeDesc}>{c.description}</Text>
                  <View style={styles.challengeTrack}>
                    <LinearGradient
                      colors={[c.color, c.color + 'CC']}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      style={[styles.challengeFill, { width: `${pct * 100}%` }]}
                    />
                  </View>
                  <Text style={styles.challengeProgress}>
                    {c.type === 'water' ? `${(c.progress / 1000).toFixed(1)}L / ${(c.target / 1000).toFixed(1)}L`
                     : c.type === 'distance' ? `${c.progress.toFixed(1)} / ${c.target} ${c.unit}`
                     : `${Math.round(c.progress)} / ${c.target} ${c.unit}`}
                  </Text>
                </View>
              </View>
            </Card>
          );
        })}
      {open.length > 0 && (
        <Card style={styles.joinCard}>
          <Text style={styles.joinTitle}>Join a Challenge</Text>
          <Text style={styles.joinSub}>Push yourself with weekly fitness challenges</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.md }}>
            {open.map((c, i) => {
              return (
                <Pressable
                  key={i}
                  onPress={() => { joinChallenge({ ...c, startDate: weekStartKey(today), endDate: weekEndKey(today) }); updateChallengeProgress(); toast(`Joined ${c.title}`); }}
                  haptic="success"
                  style={({ pressed }) => [styles.joinChip, pressed && { opacity: 0.8 }]}
                >
                  <Ionicons name={c.icon as keyof typeof Ionicons.glyphMap} size={16} color={c.color} />
                  <Text style={styles.joinChipText}>{c.title}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Card>
      )}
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
  challengeCard: { marginBottom: spacing.sm },
  challengeRow: { flexDirection: 'row', alignItems: 'flex-start' },
  challengeIcon: {
    width: 40, height: 40, borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center', marginRight: spacing.md,
  },
  challengeInfo: { flex: 1 },
  challengeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  challengeName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  challengePct: { fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  challengeDesc: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2, marginBottom: spacing.sm },
  challengeTrack: {
    height: 6, backgroundColor: colors.bg.elevated,
    borderRadius: radius.full, overflow: 'hidden', marginBottom: 4,
  },
  challengeFill: { height: '100%', borderRadius: radius.full },
  challengeProgress: { fontSize: fontSize.xs, color: colors.text.muted },
  joinCard: { marginBottom: spacing.lg },
  joinTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  joinSub: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  joinChip: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    backgroundColor: colors.bg.elevated, borderRadius: radius.full,
    marginRight: spacing.sm,
  },
  joinChipText: { fontSize: fontSize.sm, color: colors.text.primary, fontWeight: fontWeight.medium },
});
