import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

export function AchievementsTab() {
  const achievements = useStore((s) => s.runAchievements);
  const unlocked = achievements.filter((a) => a.unlockedAt);
  const locked = achievements.filter((a) => !a.unlockedAt);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Achievements</Text>
      <Text style={styles.achieveCount}>{unlocked.length} / {achievements.length} unlocked</Text>

      {unlocked.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Unlocked</Text>
          <View style={styles.achieveGrid}>
            {unlocked.map((a) => (
              <View key={a.id} style={styles.achieveCard}>
                <LinearGradient
                  colors={[colors.status.warning, '#D97706']}
                  style={styles.achieveIconWrap}
                >
                  <Ionicons name={a.icon as keyof typeof Ionicons.glyphMap} size={24} color="#fff" />
                </LinearGradient>
                <Text style={styles.achieveTitle}>{a.title}</Text>
                <Text style={styles.achieveDesc}>{a.description}</Text>
              </View>
            ))}
          </View>
        </>
      )}

      {locked.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Locked</Text>
          <View style={styles.achieveGrid}>
            {locked.map((a) => {
              const pct = a.target > 0 ? Math.min(1, a.progress / a.target) : 0;
              return (
                <View key={a.id} style={[styles.achieveCard, styles.achieveCardLocked]}>
                  <View style={styles.achieveIconLocked}>
                    <Ionicons name={a.icon as keyof typeof Ionicons.glyphMap} size={24} color={colors.text.muted} />
                  </View>
                  <Text style={[styles.achieveTitle, { color: colors.text.muted }]}>{a.title}</Text>
                  <Text style={styles.achieveDesc}>{a.description}</Text>
                  <View style={styles.achieveProgress}>
                    <View style={[styles.achieveProgressFill, { width: `${pct * 100}%` }]} />
                  </View>
                  <Text style={styles.achievePct}>{Math.round(pct * 100)}%</Text>
                </View>
              );
            })}
          </View>
        </>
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
  sectionTitle: {
    fontSize: fontSize.lg, fontWeight: fontWeight.semibold,
    color: colors.text.primary, marginBottom: spacing.md,
  },
  achieveCount: { fontSize: fontSize.sm, color: colors.text.muted, marginBottom: spacing.lg, marginTop: -spacing.sm },
  achieveGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginBottom: spacing.xl },
  achieveCard: {
    width: '47%', backgroundColor: colors.bg.card, borderRadius: radius.lg,
    padding: spacing.lg, alignItems: 'center', borderWidth: 1, borderColor: colors.border.subtle,
  },
  achieveCardLocked: { opacity: 0.6 },
  achieveIconWrap: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm,
  },
  achieveIconLocked: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: colors.bg.elevated, alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  achieveTitle: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.text.primary, textAlign: 'center' },
  achieveDesc: { fontSize: 10, color: colors.text.muted, textAlign: 'center', marginTop: 2 },
  achieveProgress: { height: 3, width: '100%', backgroundColor: colors.bg.elevated, borderRadius: 2, marginTop: spacing.sm, overflow: 'hidden' },
  achieveProgressFill: { height: '100%', backgroundColor: colors.brand.blue, borderRadius: 2 },
  achievePct: { fontSize: 9, color: colors.text.muted, marginTop: 2 },
});
