import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityResult, useStore } from '../../lib/store';
import { Button, Card, Pressable, RestTimer } from '../ui';
import { Workout } from '../../lib/types';
import { formatDuration } from '../../lib/calculators';
import { dayKey } from '../../lib/dates';
import { adviseLift } from '../../lib/coach';
import { confirm, toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { ExerciseCard } from './ExerciseCard';
import { ExercisePickerModal } from './ExercisePicker';

export function ActiveWorkoutView({ onFinished }: { onFinished: (r: ActivityResult | null) => void }) {
  const workouts = useStore((s) => s.workouts);
  const workout = useStore((s) => s.activeWorkout)!;
  const addExerciseToWorkout = useStore((s) => s.addExerciseToWorkout);
  const completeWorkout = useStore((s) => s.completeWorkout);
  const cancelWorkout = useStore((s) => s.cancelWorkout);
  const restTimerSeconds = useStore((s) => s.restTimerSeconds);

  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const restEndsAt = useStore((s) => s.restEndsAt);
  const setRestEndsAt = (at: number | null) => useStore.setState({ restEndsAt: at });

  const finish = () => {
    const sets = workout.exercises.flatMap((e) => e.sets);
    const done = sets.filter((st) => st.completed).length;
    if (done === 0) { haptics.error(); toast('Tick off at least one set to finish'); return; }
    const save = () => onFinished(completeWorkout());
    if (done < sets.length) confirm('Finish workout?', `${sets.length - done} unticked sets won't be saved.`, 'Finish', save);
    else save();
  };

  return (
    <View style={styles.container}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <WorkoutHeader workout={workout} />

        <RestSetting />

        {workout.exercises.map((ex, i) => <ExerciseCard key={ex.id} exercise={ex} index={i} />)}

        <Text style={styles.tip}>Tap a set number to mark it as a warm-up.</Text>

        {/* Add Exercise Button */}
        <Pressable
          onPress={() => setShowExercisePicker(true)}
          style={({ pressed }) => [styles.addExerciseBtn, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="add-circle" size={20} color={colors.accent.green} />
          <Text style={styles.addExerciseText}>Add Exercise</Text>
        </Pressable>

        {/* Finish / Cancel */}
        <View style={styles.finishRow}>
          <Button title="Cancel" variant="ghost" onPress={() => confirm('Cancel workout?', 'Everything in this session will be lost.', 'Cancel workout', cancelWorkout)} style={{ flex: 1 }} />
          <View style={{ width: spacing.md }} />
          <Button title="Finish Workout" onPress={finish} style={{ flex: 2 }} />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {restEndsAt !== null && (
        <RestTimer
          endsAt={restEndsAt} total={restTimerSeconds} onChange={setRestEndsAt} onDone={() => setRestEndsAt(null)}
        />
      )}

      {/* Exercise Picker Modal */}
      <ExercisePickerModal
        visible={showExercisePicker}
        onClose={() => setShowExercisePicker(false)}
        onSelect={(id, name) => {
          addExerciseToWorkout({
            id: Date.now().toString(36),
            exerciseId: id,
            exerciseName: name,
            sets: Array.from({ length: 3 }, () => {
              const { weight, reps } = adviseLift(id, workouts, dayKey());
              return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), weight, reps, completed: false };
            }),
          });
          setShowExercisePicker(false);
        }}
      />
    </View>
  );
}

function WorkoutHeader({ workout }: { workout: Workout }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - new Date(workout.startTime).getTime()) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [workout.startTime]);

  const totalVolume = workout.exercises.reduce(
    (sum, e) => sum + e.sets.filter((s) => s.completed).reduce((s2, s) => s2 + s.weight * s.reps, 0),
    0
  );

  return (
    <View style={styles.workoutHeader}>
      <View>
        <Text style={styles.workoutName}>{workout.name}</Text>
        <Text style={styles.workoutTimer}>{formatDuration(elapsed)}</Text>
      </View>
      <View style={styles.workoutStats}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{totalVolume.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Volume (kg)</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>
            {workout.exercises.reduce((s, e) => s + e.sets.filter((st) => st.completed).length, 0)}
          </Text>
          <Text style={styles.statLabel}>Sets</Text>
        </View>
      </View>
    </View>
  );
}

function RestSetting() {
  const restTimerSeconds = useStore((s) => s.restTimerSeconds);
  const setRestTimer = useStore((s) => s.setRestTimer);

  return (
    <Card style={styles.restSetting}>
      <View style={styles.restSettingRow}>
        <Ionicons name="timer" size={18} color={colors.text.muted} />
        <Text style={styles.restSettingLabel}>Rest Timer</Text>
        <View style={styles.restOptions}>
          {[60, 90, 120, 180].map((s) => (
            <Pressable
              key={s}
              haptic="select" onPress={() => setRestTimer(s)}
              style={[styles.restOption, restTimerSeconds === s && styles.restOptionActive]}
            >
              <Text style={[styles.restOptionText, restTimerSeconds === s && styles.restOptionTextActive]}>
                {s}s
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  content: { padding: spacing.lg, paddingTop: 60 },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  workoutName: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text.primary },
  workoutTimer: { fontSize: fontSize.xl, color: colors.accent.green, fontWeight: fontWeight.bold, marginTop: 4 },
  workoutStats: { flexDirection: 'row', gap: spacing.lg },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary },
  statLabel: { fontSize: fontSize.xs, color: colors.text.muted },
  restSetting: { marginBottom: spacing.lg },
  restSettingRow: { flexDirection: 'row', alignItems: 'center' },
  restSettingLabel: { fontSize: fontSize.sm, color: colors.text.muted, marginLeft: spacing.sm, flex: 1 },
  restOptions: { flexDirection: 'row', gap: spacing.xs },
  restOption: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.bg.elevated,
  },
  restOptionActive: { backgroundColor: colors.accent.greenBg },
  restOptionText: { fontSize: fontSize.xs, color: colors.text.muted },
  restOptionTextActive: { color: colors.accent.green },
  tip: { fontSize: fontSize.xs, color: colors.text.muted, textAlign: 'center', marginBottom: spacing.md },
  addExerciseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    backgroundColor: colors.bg.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderStyle: 'dashed',
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  addExerciseText: { fontSize: fontSize.md, color: colors.accent.green, fontWeight: fontWeight.semibold },
  finishRow: { flexDirection: 'row', marginBottom: spacing.xxl },
});
