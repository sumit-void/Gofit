import { StyleSheet, Text, View } from 'react-native';
import { useStore } from '../../lib/store';
import { Card } from '../ui';
import { colors, spacing, fontSize, fontWeight } from '../../lib/theme';

export function WeekDots() {
  const week = useStore((s) => s.streak.weekActivity);

  return (
    <Card style={styles.weekCard}>
      <Text style={styles.sectionTitle}>This Week</Text>
      <View style={styles.weekDots}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => (
          <View key={i} style={styles.dotColumn}>
            <View
              style={[
                styles.dot,
                week[i] && styles.dotActive,
              ]}
            />
            <Text style={[styles.dayLabel, week[i] && styles.dayLabelActive]}>
              {day}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  weekCard: { marginBottom: spacing.lg },
  sectionTitle: {
    fontSize: fontSize.lg, fontWeight: fontWeight.semibold,
    color: colors.text.primary, marginBottom: spacing.md,
  },
  weekDots: { flexDirection: 'row', justifyContent: 'space-around', marginTop: spacing.sm },
  dotColumn: { alignItems: 'center' },
  dot: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.bg.elevated, marginBottom: 4 },
  dotActive: { backgroundColor: colors.accent.green },
  dayLabel: { fontSize: fontSize.xs, color: colors.text.muted },
  dayLabelActive: { color: colors.accent.green },
});
