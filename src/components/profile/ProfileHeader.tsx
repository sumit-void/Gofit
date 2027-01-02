import { View, Text, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from '../../lib/store';
import { Card, Pressable } from '../ui';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';

export function ProfileHeader({ onEdit }: { onEdit: () => void }) {
  const profile = useStore((s) => s.profile);
  const streak = useStore((s) => s.streak);
  const workouts = useStore((s) => s.workouts.length);
  const runs = useStore((s) => s.runs.length);
  const records = useStore((s) => s.personalRecords.length + s.runningPRs.length);

  return (
    <>
      {/* Profile Card */}
      <Card style={styles.profileCard}>
        <View style={styles.profileRow}>
          <LinearGradient
            colors={[colors.accent.green, colors.accent.greenDark]}
            style={styles.avatar}
          >
            <Text style={styles.avatarText}>
              {profile.name.charAt(0).toUpperCase()}
            </Text>
          </LinearGradient>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{profile.name}</Text>
            {profile.email && <Text style={styles.profileEmail}>{profile.email}</Text>}
            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <Ionicons name="flame" size={12} color={colors.status.warning} />
                <Text style={styles.badgeText}>{streak.currentStreak} day streak</Text>
              </View>
              <View style={styles.badge}>
                <Ionicons name="barbell" size={12} color={colors.accent.green} />
                <Text style={styles.badgeText}>{workouts} workouts</Text>
              </View>
            </View>
          </View>
          <Pressable onPress={onEdit} accessibilityLabel="Edit profile">
            <Ionicons name="create-outline" size={20} color={colors.text.muted} />
          </Pressable>
        </View>
      </Card>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        {[
          { label: 'Workouts', value: workouts.toString(), icon: 'barbell' as const, color: colors.accent.green },
          { label: 'Runs', value: runs.toString(), icon: 'footsteps' as const, color: colors.brand.blue },
          { label: 'PRs', value: records.toString(), icon: 'trophy' as const, color: colors.status.warning },
        ].map((s, i) => (
          <View key={i} style={styles.statBox}>
            <View style={[styles.statIcon, { backgroundColor: s.color + '20' }]}>
              <Ionicons name={s.icon} size={16} color={s.color} />
            </View>
            <Text style={styles.statValue}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  profileCard: { marginBottom: spacing.lg },
  profileRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: '#fff' },
  profileInfo: { flex: 1 },
  profileName: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text.primary },
  profileEmail: { fontSize: fontSize.sm, color: colors.text.muted },
  badgeRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.elevated,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    gap: 4,
  },
  badgeText: { fontSize: fontSize.xs, color: colors.text.muted },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.bg.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  statValue: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary },
  statLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
});
