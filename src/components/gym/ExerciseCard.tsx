import { memo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { Card, NumberInput, Pressable } from '../ui';
import { WorkoutExercise, WorkoutSet } from '../../lib/types';
import { useToday } from '../../lib/dates';
import { adviseLift } from '../../lib/coach';
import { confirm, toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';

export const ExerciseCard = memo(function ExerciseCard({ exercise: ex, index }: { exercise: WorkoutExercise; index: number }) {
  const updateSet = useStore((s) => s.updateSet);
  const addSet = useStore((s) => s.addSet);
  const removeSet = useStore((s) => s.removeSet);
  const removeExercise = useStore((s) => s.removeExercise);

  const handleCompleteSet = (setIdx: number, set: WorkoutSet) => {
    if (!set.completed && !set.reps) { haptics.error(); toast('Enter the reps first'); return; }
    updateSet(index, setIdx, { completed: !set.completed });
    if (set.completed) { haptics.light(); return; }
    haptics.success();
    useStore.setState({ restEndsAt: Date.now() + useStore.getState().restTimerSeconds * 1000 });
  };

  return (
    <Card style={styles.exerciseCard}>
      <View style={styles.exerciseHeader}>
        <Pressable haptic="select" onPress={() => router.push({ pathname: '/progress', params: { exercise: ex.exerciseId } })} accessibilityHint="Shows your progress">
          <Text style={styles.exerciseName}>{ex.exerciseName}</Text>
        </Pressable>
        <Pressable haptic="none" accessibilityLabel={`Remove ${ex.exerciseName}`}
          onPress={() => confirm(`Remove ${ex.exerciseName}?`, 'Its sets will be cleared.', 'Remove', () => removeExercise(index))}>
          <Ionicons name="trash-outline" size={18} color={colors.status.error} />
        </Pressable>
      </View>
      <CoachLine exerciseId={ex.exerciseId} />
      {/* Set Headers */}
      <View style={styles.setHeader}>
        <Text style={[styles.setHeaderText, { width: 36 }]}>SET</Text>
        <Text style={[styles.setHeaderText, { flex: 1 }]}>KG</Text>
        <Text style={[styles.setHeaderText, { flex: 1 }]}>REPS</Text>
        <Text style={[styles.setHeaderText, { width: 44 }]}></Text>
      </View>
      {ex.sets.map((set, setIdx) => (
        <View key={set.id} style={[styles.setRow, set.completed && styles.setCompleted]}>
          <Pressable
            haptic="select" onPress={() => updateSet(index, setIdx, { isWarmup: !set.isWarmup })}
            accessibilityLabel={`Set ${setIdx + 1}, ${set.isWarmup ? 'warm-up' : 'working'} set`}
          >
            <Text style={[styles.setNum, set.isWarmup && styles.warmupLabel]}>{set.isWarmup ? 'W' : setIdx + 1}</Text>
          </Pressable>
          <NumberInput
            style={styles.setInput} accessibilityLabel={`Set ${setIdx + 1} weight`}
            value={set.weight} onChange={(weight) => updateSet(index, setIdx, { weight })}
          />
          <NumberInput
            style={styles.setInput} accessibilityLabel={`Set ${setIdx + 1} reps`} keyboardType="number-pad"
            value={set.reps} onChange={(reps) => updateSet(index, setIdx, { reps: Math.round(reps) })}
          />
          <Pressable
            haptic="none" accessibilityLabel={`Complete set ${setIdx + 1}`}
            onPress={() => handleCompleteSet(setIdx, set)}
            style={[styles.checkBtn, set.completed && styles.checkBtnDone]}
          >
            <Ionicons
              name="checkmark"
              size={18}
              color={set.completed ? '#fff' : colors.text.muted}
            />
          </Pressable>
        </View>
      ))}
      <View style={styles.setActions}>
        {ex.sets.length > 1 && (
          <Pressable onPress={() => removeSet(index, ex.sets.length - 1)} style={styles.addSetBtn}>
            <Ionicons name="remove" size={16} color={colors.text.secondary} />
            <Text style={[styles.addSetText, { color: colors.text.secondary }]}>Remove Set</Text>
          </Pressable>
        )}
        <Pressable onPress={() => addSet(index)} style={styles.addSetBtn}>
          <Ionicons name="add" size={16} color={colors.accent.green} />
          <Text style={styles.addSetText}>Add Set</Text>
        </Pressable>
      </View>
    </Card>
  );
});

function CoachLine({ exerciseId }: { exerciseId: string }) {
  const workouts = useStore((s) => s.workouts);
  const today = useToday();
  const [open, setOpen] = useState(false);
  const advice = adviseLift(exerciseId, workouts, today);
  const up = advice.move === 'up';
  return (
    <Pressable haptic="select" onPress={() => setOpen(!open)} style={[styles.coach, up && styles.coachUp]}>
      <View style={styles.coachRow}>
        <Ionicons name={up ? 'arrow-up-circle' : 'fitness'} size={16} color={up ? colors.accent.greenLight : colors.brand.blueLight} />
        <Text style={styles.coachText}>{advice.move === 'first' ? 'Start light, leave 2 reps in the tank' : advice.headline}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={colors.text.muted} />
      </View>
      {open && <Text style={styles.coachWhy}>{advice.why}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  exerciseCard: { marginBottom: spacing.md },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  exerciseName: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.accent.green },
  setHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  setHeaderText: { fontSize: fontSize.xs, color: colors.text.muted, fontWeight: fontWeight.semibold },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.sm,
    marginBottom: 2,
  },
  setCompleted: { backgroundColor: colors.accent.greenBg },
  setNum: {
    width: 36,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.text.muted,
    textAlign: 'center',
  },
  warmupLabel: { color: colors.status.warning },
  setInput: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.bg.elevated,
    borderRadius: radius.sm,
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
    fontSize: fontSize.md,
    color: colors.text.primary,
    textAlign: 'center',
    marginHorizontal: 4,
    fontWeight: fontWeight.semibold,
  },
  checkBtn: {
    width: 44,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  checkBtnDone: { backgroundColor: colors.accent.green },
  setActions: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xxl },
  coach: { backgroundColor: colors.brand.blueBg, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  coachUp: { backgroundColor: colors.accent.greenBg },
  coachRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  coachText: { flex: 1, color: colors.text.primary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  coachWhy: { color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 18, marginTop: spacing.sm },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
    gap: 4,
  },
  addSetText: { fontSize: fontSize.sm, color: colors.accent.green, fontWeight: fontWeight.medium },
});
