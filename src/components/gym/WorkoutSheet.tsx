import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { KeptBanner } from '../coach/KeptBanner';
import { ActivityResult, useStore } from '../../lib/store';
import { Button, Confetti, Sheet } from '../ui';
import { Workout } from '../../lib/types';
import { formatDuration } from '../../lib/calculators';
import { dayKey, relativeDay } from '../../lib/dates';
import { adviseLift } from '../../lib/coach';
import { confirm, toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';

export function WorkoutSheet({ workout, result, onClose }: { workout: Workout; result: ActivityResult | null; onClose: () => void }) {
  const deleteWorkout = useStore((s) => s.deleteWorkout);
  const workouts = useStore((s) => s.workouts);
  const sets = workout.exercises.flatMap((e) => e.sets.filter((s) => s.completed));
  const volume = sets.reduce((t, s) => t + s.weight * s.reps, 0);
  const seconds = workout.endTime ? (new Date(workout.endTime).getTime() - new Date(workout.startTime).getTime()) / 1000 : 0;

  useEffect(() => {
    if (!result) return;
    if (result.prs.length) haptics.celebrate(); else haptics.success();
  }, []);

  return (
    <Sheet visible onClose={onClose} title={result ? 'Workout complete' : workout.name}>
      <Text style={styles.sheetDate}>{result ? `${workout.name} · ` : ''}{relativeDay(workout.date)}</Text>
      {result && <KeptBanner />}
      <View style={styles.sheetStats}>
        {[[formatDuration(seconds), 'Time'], [volume.toLocaleString(), 'Volume (kg)'], [String(sets.length), 'Sets']].map(([v, l]) => (
          <View key={l} style={styles.sheetStat}>
            <Text style={styles.statValue}>{v}</Text>
            <Text style={styles.statLabel}>{l}</Text>
          </View>
        ))}
      </View>
      {!!result?.prs.length && <Confetti />}
      {result?.prs.map((pr) => (
        <View key={pr} style={styles.prRow}>
          <Ionicons name="trophy" size={18} color={colors.status.warning} />
          <Text style={styles.prText}>New record. {pr}</Text>
        </View>
      ))}
      {workout.exercises.map((e) => (
        <View key={e.id} style={styles.sheetExercise}>
          <Text style={styles.historyName}>{e.exerciseName}</Text>
          <Text style={styles.historyExercise}>
            {e.sets.filter((s) => s.completed).map((s) => `${s.weight}kg × ${s.reps}`).join('   ')}
          </Text>
          {result && <Text style={styles.nextTime}>Next time: {adviseLift(e.exerciseId, workouts, dayKey()).headline}</Text>}
        </View>
      ))}
      <Button title="Done" size="lg" onPress={onClose} fullWidth style={{ marginTop: spacing.lg }} />
      {!result && (
        <Button
          title="Delete workout" variant="danger" fullWidth style={{ marginTop: spacing.md }}
          onPress={() => confirm('Delete this workout?', 'Your records will be recalculated without it.', 'Delete', () => {
            onClose();
            deleteWorkout(workout.id);
            toast('Workout deleted');
          })}
        />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  historyName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  historyExercise: { fontSize: fontSize.sm, color: colors.text.secondary, marginTop: 2 },
  statValue: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary },
  statLabel: { fontSize: fontSize.xs, color: colors.text.muted },
  sheetDate: { color: colors.text.secondary, fontSize: fontSize.sm, marginBottom: spacing.md },
  sheetStats: { flexDirection: 'row', backgroundColor: colors.bg.card, borderRadius: radius.lg, paddingVertical: spacing.lg, marginBottom: spacing.md },
  sheetStat: { flex: 1, alignItems: 'center' },
  nextTime: { color: colors.accent.greenLight, fontSize: fontSize.sm, fontWeight: fontWeight.medium, marginTop: spacing.xs },
  sheetExercise: { paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border.subtle },
  prRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, marginBottom: spacing.sm,
    backgroundColor: colors.status.warningBg, borderRadius: radius.md,
  },
  prText: { flex: 1, color: colors.text.primary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
});
