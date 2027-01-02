import { StyleSheet, Text, View } from 'react-native';
import { useStore } from '../../lib/store';
import { Card } from '../ui';
import { formatDuration } from '../../lib/calculators';
import { relativeDay } from '../../lib/dates';
import { colors, spacing, fontSize, fontWeight } from '../../lib/theme';

export function WorkoutHistory({ onOpen }: { onOpen: (id: string) => void }) {
  const workouts = useStore((s) => s.workouts);
  if (!workouts.length) return null;

  return (
    <>
      <Text style={styles.sectionTitle}>History</Text>
      {workouts.slice(0, 20).map((w) => (
        <Card key={w.id} style={styles.historyCard} onPress={() => onOpen(w.id)}>
          <View style={styles.historyRow}>
            <View>
              <Text style={styles.historyName}>{w.name}</Text>
              <Text style={styles.historyMeta}>
                {w.exercises.length} exercises &middot;{' '}
                {w.exercises.reduce((s, e) => s + e.sets.filter((st) => st.completed).length, 0)} sets
                {w.endTime && w.startTime && (
                  <> &middot; {formatDuration((new Date(w.endTime).getTime() - new Date(w.startTime).getTime()) / 1000)}</>
                )}
              </Text>
            </View>
            <Text style={styles.historyDate}>{relativeDay(w.date)}</Text>
          </View>
          {w.exercises.slice(0, 3).map((e) => (
            <Text key={e.id} style={styles.historyExercise}>
              {e.exerciseName}: {e.sets.filter((s) => s.completed).map((s) => `${s.weight}x${s.reps}`).join(', ')}
            </Text>
          ))}
        </Card>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  historyCard: { marginBottom: spacing.sm },
  historyRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  historyName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  historyMeta: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  historyDate: { fontSize: fontSize.xs, color: colors.text.muted },
  historyExercise: { fontSize: fontSize.sm, color: colors.text.secondary, marginTop: 2 },
});
