import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Pressable, TextInput, Modal, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from '../../lib/store';
import { Card, Button, SearchBar } from '../../components/ui';
import { exercises, muscleGroupLabels, searchExercises } from '../../data/exercises';
import { WorkoutExercise, WorkoutSet, WorkoutTemplate } from '../../lib/types';
import { formatDuration } from '../../lib/calculators';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';

const defaultTemplates: WorkoutTemplate[] = [
  {
    id: 'push', name: 'Push Day', color: colors.accent.green, icon: 'body',
    exercises: [
      { exerciseId: 'bench_press', exerciseName: 'Bench Press', defaultSets: 4, defaultReps: 8, defaultWeight: 60 },
      { exerciseId: 'incline_db', exerciseName: 'Incline DB Press', defaultSets: 3, defaultReps: 10, defaultWeight: 20 },
      { exerciseId: 'ohp', exerciseName: 'Overhead Press', defaultSets: 3, defaultReps: 8, defaultWeight: 40 },
      { exerciseId: 'lateral_raise', exerciseName: 'Lateral Raise', defaultSets: 3, defaultReps: 15, defaultWeight: 8 },
      { exerciseId: 'tricep_pushdown', exerciseName: 'Tricep Pushdown', defaultSets: 3, defaultReps: 12, defaultWeight: 25 },
    ],
  },
  {
    id: 'pull', name: 'Pull Day', color: colors.brand.blue, icon: 'body',
    exercises: [
      { exerciseId: 'deadlift', exerciseName: 'Deadlift', defaultSets: 4, defaultReps: 5, defaultWeight: 100 },
      { exerciseId: 'barbell_row', exerciseName: 'Barbell Row', defaultSets: 4, defaultReps: 8, defaultWeight: 60 },
      { exerciseId: 'lat_pulldown', exerciseName: 'Lat Pulldown', defaultSets: 3, defaultReps: 10, defaultWeight: 50 },
      { exerciseId: 'face_pull', exerciseName: 'Face Pull', defaultSets: 3, defaultReps: 15, defaultWeight: 15 },
      { exerciseId: 'barbell_curl', exerciseName: 'Barbell Curl', defaultSets: 3, defaultReps: 10, defaultWeight: 25 },
    ],
  },
  {
    id: 'legs', name: 'Leg Day', color: colors.status.warning, icon: 'walk',
    exercises: [
      { exerciseId: 'squat', exerciseName: 'Barbell Squat', defaultSets: 4, defaultReps: 8, defaultWeight: 80 },
      { exerciseId: 'romanian_dl', exerciseName: 'Romanian Deadlift', defaultSets: 3, defaultReps: 10, defaultWeight: 60 },
      { exerciseId: 'leg_press', exerciseName: 'Leg Press', defaultSets: 3, defaultReps: 12, defaultWeight: 120 },
      { exerciseId: 'leg_curl', exerciseName: 'Leg Curl', defaultSets: 3, defaultReps: 12, defaultWeight: 40 },
      { exerciseId: 'calf_raise_standing', exerciseName: 'Standing Calf Raise', defaultSets: 4, defaultReps: 15, defaultWeight: 60 },
    ],
  },
  {
    id: 'upper', name: 'Upper Body', color: '#8B5CF6', icon: 'body',
    exercises: [
      { exerciseId: 'bench_press', exerciseName: 'Bench Press', defaultSets: 4, defaultReps: 8, defaultWeight: 60 },
      { exerciseId: 'barbell_row', exerciseName: 'Barbell Row', defaultSets: 4, defaultReps: 8, defaultWeight: 60 },
      { exerciseId: 'db_shoulder_press', exerciseName: 'DB Shoulder Press', defaultSets: 3, defaultReps: 10, defaultWeight: 16 },
      { exerciseId: 'db_curl', exerciseName: 'Dumbbell Curl', defaultSets: 3, defaultReps: 10, defaultWeight: 12 },
      { exerciseId: 'tricep_pushdown', exerciseName: 'Tricep Pushdown', defaultSets: 3, defaultReps: 12, defaultWeight: 25 },
    ],
  },
];

export default function GymScreen() {
  const activeWorkout = useStore((s) => s.activeWorkout);
  const templates = useStore((s) => s.templates);
  const workouts = useStore((s) => s.workouts);
  const startWorkout = useStore((s) => s.startWorkout);
  const saveTemplate = useStore((s) => s.saveTemplate);

  const [showCreateTemplate, setShowCreateTemplate] = useState(false);

  const allTemplates = [...defaultTemplates.filter((d) => !templates.find((t) => t.id === d.id)), ...templates];

  if (activeWorkout) {
    return <ActiveWorkoutView />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Gym</Text>

      {/* Quick Start */}
      <Pressable
        onPress={() => startWorkout('Quick Workout')}
        style={({ pressed }) => [pressed && { opacity: 0.9 }]}
      >
        <LinearGradient
          colors={[colors.accent.green, colors.accent.greenDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.quickStart}
        >
          <Ionicons name="flash" size={24} color="#fff" />
          <View style={{ marginLeft: spacing.md }}>
            <Text style={styles.quickStartTitle}>Start Empty Workout</Text>
            <Text style={styles.quickStartSub}>Add exercises as you go</Text>
          </View>
        </LinearGradient>
      </Pressable>

      {/* Templates */}
      <Text style={styles.sectionTitle}>Workout Templates</Text>
      <View style={styles.templateGrid}>
        {allTemplates.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => startWorkout(t.name, t)}
            style={({ pressed }) => [styles.templateCard, pressed && { opacity: 0.85 }]}
          >
            <View style={[styles.templateIcon, { backgroundColor: t.color + '20' }]}>
              <Ionicons name="barbell" size={20} color={t.color} />
            </View>
            <Text style={styles.templateName}>{t.name}</Text>
            <Text style={styles.templateMeta}>{t.exercises.length} exercises</Text>
          </Pressable>
        ))}
        <Pressable
          onPress={() => setShowCreateTemplate(true)}
          style={({ pressed }) => [styles.templateCard, styles.createTemplateCard, pressed && { opacity: 0.85 }]}
        >
          <View style={[styles.templateIcon, { backgroundColor: colors.brand.blueBg }]}>
            <Ionicons name="add" size={24} color={colors.brand.blue} />
          </View>
          <Text style={[styles.templateName, { color: colors.brand.blue }]}>Create Custom</Text>
          <Text style={styles.templateMeta}>Build your own</Text>
        </Pressable>
      </View>

      {/* History */}
      {workouts.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>History</Text>
          {workouts.slice(0, 10).map((w) => (
            <Card key={w.id} style={styles.historyCard}>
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
                <Text style={styles.historyDate}>{w.date}</Text>
              </View>
              {w.exercises.slice(0, 3).map((e) => (
                <Text key={e.id} style={styles.historyExercise}>
                  {e.exerciseName}: {e.sets.filter((s) => s.completed).map((s) => `${s.weight}x${s.reps}`).join(', ')}
                </Text>
              ))}
            </Card>
          ))}
        </>
      )}
      <View style={{ height: 40 }} />

      {/* Create Template Modal */}
      <CreateTemplateModal
        visible={showCreateTemplate}
        onClose={() => setShowCreateTemplate(false)}
        onSave={(tmpl) => { saveTemplate(tmpl); setShowCreateTemplate(false); }}
      />
    </ScrollView>
  );
}

function CreateTemplateModal({ visible, onClose, onSave }: {
  visible: boolean; onClose: () => void;
  onSave: (t: WorkoutTemplate) => void;
}) {
  const [name, setName] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<string[]>([]);
  const [search, setSearch] = useState('');

  const filtered = search ? searchExercises(search) : exercises.slice(0, 30);

  const toggleExercise = (exName: string) => {
    setSelectedExercises((prev) =>
      prev.includes(exName) ? prev.filter((e) => e !== exName) : [...prev, exName]
    );
  };

  const save = () => {
    if (!name.trim()) { Alert.alert('Missing Name', 'Please enter a template name.'); return; }
    if (selectedExercises.length === 0) { Alert.alert('No Exercises', 'Please select at least one exercise.'); return; }
    const tmpl: WorkoutTemplate = {
      id: `custom_${Date.now()}`,
      name: name.trim(),
      exercises: selectedExercises.map((exName) => {
        const ex = exercises.find((e) => e.name === exName);
        return {
          exerciseId: ex?.id || exName.toLowerCase().replace(/\s/g, '_'),
          exerciseName: exName,
          defaultSets: 3,
          defaultReps: 10,
          defaultWeight: 0,
        };
      }),
      color: ['#3B82F6', '#8B5CF6', '#06B6D4', '#F59E0B', '#EF4444'][Math.floor(Math.random() * 5)],
      icon: 'barbell',
    };
    onSave(tmpl);
    setName(''); setSelectedExercises([]); setSearch('');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.modalContentLarge} onPress={(e) => e.stopPropagation()}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Create Template</Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.text.primary} />
            </Pressable>
          </View>

          <TextInput
            style={styles.tmplInput}
            placeholder="Template Name"
            placeholderTextColor={colors.text.muted}
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.tmplLabel}>Select Exercises ({selectedExercises.length})</Text>
          <TextInput
            style={styles.tmplInput}
            placeholder="Search exercises..."
            placeholderTextColor={colors.text.muted}
            value={search}
            onChangeText={setSearch}
          />

          <ScrollView style={styles.tmplList} showsVerticalScrollIndicator={false}>
            {filtered.map((ex) => {
              const selected = selectedExercises.includes(ex.name);
              return (
                <Pressable
                  key={ex.id}
                  onPress={() => toggleExercise(ex.name)}
                  style={[styles.tmplExRow, selected && styles.tmplExRowActive]}
                >
                  <View style={styles.tmplExInfo}>
                    <Text style={[styles.tmplExName, selected && { color: colors.accent.green }]}>{ex.name}</Text>
                    <Text style={styles.tmplExMeta}>{ex.muscleGroup} · {ex.equipment}</Text>
                  </View>
                  <Ionicons
                    name={selected ? 'checkmark-circle' : 'add-circle-outline'}
                    size={22}
                    color={selected ? colors.accent.green : colors.text.muted}
                  />
                </Pressable>
              );
            })}
          </ScrollView>

          {selectedExercises.length > 0 && (
            <View style={styles.tmplSelected}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {selectedExercises.map((ex) => (
                  <View key={ex} style={styles.tmplChip}>
                    <Text style={styles.tmplChipText}>{ex}</Text>
                    <Pressable onPress={() => toggleExercise(ex)}>
                      <Ionicons name="close-circle" size={16} color={colors.text.muted} />
                    </Pressable>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          <Pressable
            onPress={save}
            style={({ pressed }) => [styles.tmplSaveBtn, pressed && { opacity: 0.9 }, (!name.trim() || selectedExercises.length === 0) && { opacity: 0.5 }]}
          >
            <LinearGradient
              colors={[colors.accent.green, colors.accent.greenDark]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={styles.tmplSaveBtnInner}
            >
              <Text style={styles.tmplSaveBtnText}>Create Template ({selectedExercises.length} exercises)</Text>
            </LinearGradient>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function ActiveWorkoutView() {
  const workout = useStore((s) => s.activeWorkout)!;
  const updateSet = useStore((s) => s.updateSet);
  const addSet = useStore((s) => s.addSet);
  const removeSet = useStore((s) => s.removeSet);
  const removeExercise = useStore((s) => s.removeExercise);
  const addExerciseToWorkout = useStore((s) => s.addExerciseToWorkout);
  const completeWorkout = useStore((s) => s.completeWorkout);
  const cancelWorkout = useStore((s) => s.cancelWorkout);
  const restTimerSeconds = useStore((s) => s.restTimerSeconds);
  const setRestTimer = useStore((s) => s.setRestTimer);

  const [elapsed, setElapsed] = useState(0);
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [restCountdown, setRestCountdown] = useState(0);
  const restRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - new Date(workout.startTime).getTime()) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [workout.startTime]);

  useEffect(() => {
    if (restCountdown > 0) {
      restRef.current = setInterval(() => {
        setRestCountdown((p) => {
          if (p <= 1) {
            if (restRef.current) clearInterval(restRef.current);
            return 0;
          }
          return p - 1;
        });
      }, 1000);
      return () => { if (restRef.current) clearInterval(restRef.current); };
    }
  }, [restCountdown > 0]);

  const handleCompleteSet = (exIdx: number, setIdx: number, set: WorkoutSet) => {
    updateSet(exIdx, setIdx, { completed: !set.completed });
    if (!set.completed) {
      setRestCountdown(restTimerSeconds);
    }
  };

  const totalVolume = workout.exercises.reduce(
    (sum, e) => sum + e.sets.filter((s) => s.completed).reduce((s2, s) => s2 + s.weight * s.reps, 0),
    0
  );

  return (
    <View style={styles.container}>
      {/* Rest Timer Overlay */}
      {restCountdown > 0 && (
        <View style={styles.restOverlay}>
          <Text style={styles.restLabel}>Rest Timer</Text>
          <Text style={styles.restTime}>{formatDuration(restCountdown)}</Text>
          <View style={styles.restButtons}>
            {[-15, 15].map((delta) => (
              <Pressable
                key={delta}
                onPress={() => setRestCountdown(Math.max(0, restCountdown + delta))}
                style={styles.restAdjust}
              >
                <Text style={styles.restAdjustText}>{delta > 0 ? '+' : ''}{delta}s</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => setRestCountdown(0)} style={styles.restSkip}>
              <Text style={styles.restSkipText}>Skip</Text>
            </Pressable>
          </View>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.content}>
        {/* Workout Header */}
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

        {/* Rest Timer Setting */}
        <Card style={styles.restSetting}>
          <View style={styles.restSettingRow}>
            <Ionicons name="timer" size={18} color={colors.text.muted} />
            <Text style={styles.restSettingLabel}>Rest Timer</Text>
            <View style={styles.restOptions}>
              {[60, 90, 120, 180].map((s) => (
                <Pressable
                  key={s}
                  onPress={() => setRestTimer(s)}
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

        {/* Exercises */}
        {workout.exercises.map((ex, exIdx) => (
          <Card key={ex.id} style={styles.exerciseCard}>
            <View style={styles.exerciseHeader}>
              <Text style={styles.exerciseName}>{ex.exerciseName}</Text>
              <Pressable onPress={() => removeExercise(exIdx)}>
                <Ionicons name="trash-outline" size={18} color={colors.status.error} />
              </Pressable>
            </View>

            {/* Set Headers */}
            <View style={styles.setHeader}>
              <Text style={[styles.setHeaderText, { width: 36 }]}>SET</Text>
              <Text style={[styles.setHeaderText, { flex: 1 }]}>KG</Text>
              <Text style={[styles.setHeaderText, { flex: 1 }]}>REPS</Text>
              <Text style={[styles.setHeaderText, { width: 44 }]}></Text>
            </View>

            {ex.sets.map((set, setIdx) => (
              <View key={set.id} style={[styles.setRow, set.completed && styles.setCompleted]}>
                <Text style={[styles.setNum, set.isWarmup && styles.warmupLabel]}>
                  {set.isWarmup ? 'W' : setIdx + 1}
                </Text>
                <TextInput
                  style={styles.setInput}
                  value={set.weight > 0 ? set.weight.toString() : ''}
                  onChangeText={(t) => updateSet(exIdx, setIdx, { weight: parseFloat(t) || 0 })}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.text.muted}
                />
                <TextInput
                  style={styles.setInput}
                  value={set.reps > 0 ? set.reps.toString() : ''}
                  onChangeText={(t) => updateSet(exIdx, setIdx, { reps: parseInt(t) || 0 })}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.text.muted}
                />
                <Pressable
                  onPress={() => handleCompleteSet(exIdx, setIdx, set)}
                  style={[styles.checkBtn, set.completed && styles.checkBtnDone]}
                >
                  <Ionicons
                    name={set.completed ? 'checkmark' : 'checkmark'}
                    size={18}
                    color={set.completed ? '#fff' : colors.text.muted}
                  />
                </Pressable>
              </View>
            ))}

            <Pressable onPress={() => addSet(exIdx)} style={styles.addSetBtn}>
              <Ionicons name="add" size={16} color={colors.accent.green} />
              <Text style={styles.addSetText}>Add Set</Text>
            </Pressable>
          </Card>
        ))}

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
          <Button title="Cancel" variant="ghost" onPress={cancelWorkout} style={{ flex: 1 }} />
          <View style={{ width: spacing.md }} />
          <Button title="Finish Workout" onPress={() => completeWorkout(undefined, undefined)} style={{ flex: 2 }} />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Exercise Picker Modal */}
      <ExercisePickerModal
        visible={showExercisePicker}
        onClose={() => setShowExercisePicker(false)}
        onSelect={(id, name) => {
          addExerciseToWorkout({
            id: Date.now().toString(36),
            exerciseId: id,
            exerciseName: name,
            sets: Array.from({ length: 3 }, () => ({
              id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
              weight: 0,
              reps: 10,
              completed: false,
            })),
          });
          setShowExercisePicker(false);
        }}
      />
    </View>
  );
}

function ExercisePickerModal({ visible, onClose, onSelect }: {
  visible: boolean; onClose: () => void;
  onSelect: (id: string, name: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);

  const filtered = query
    ? searchExercises(query)
    : selectedGroup
    ? exercises.filter((e) => e.muscleGroup === selectedGroup)
    : exercises;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Exercise</Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.text.primary} />
            </Pressable>
          </View>

          <SearchBar
            value={query}
            onChangeText={setQuery}
            placeholder="Search exercises..."
          />

          {!query && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
              <Pressable
                onPress={() => setSelectedGroup(null)}
                style={[styles.chip, !selectedGroup && styles.chipActive]}
              >
                <Text style={[styles.chipText, !selectedGroup && styles.chipTextActive]}>All</Text>
              </Pressable>
              {Object.entries(muscleGroupLabels).map(([key, label]) => (
                <Pressable
                  key={key}
                  onPress={() => setSelectedGroup(key)}
                  style={[styles.chip, selectedGroup === key && styles.chipActive]}
                >
                  <Text style={[styles.chipText, selectedGroup === key && styles.chipTextActive]}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

          <ScrollView style={styles.exerciseList}>
            {filtered.map((e) => (
              <Pressable
                key={e.id}
                onPress={() => onSelect(e.id, e.name)}
                style={({ pressed }) => [styles.exerciseItem, pressed && { backgroundColor: colors.bg.elevated }]}
              >
                <View>
                  <Text style={styles.exerciseItemName}>{e.name}</Text>
                  <Text style={styles.exerciseItemMeta}>
                    {muscleGroupLabels[e.muscleGroup]} &middot; {e.equipment}
                  </Text>
                </View>
                <Ionicons name="add-circle-outline" size={22} color={colors.accent.green} />
              </Pressable>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  content: { padding: spacing.lg, paddingTop: 60 },
  screenTitle: {
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    color: colors.text.primary,
    marginBottom: spacing.xxl,
  },
  quickStart: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: radius.lg,
    marginBottom: spacing.xxl,
  },
  quickStartTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: '#fff' },
  quickStartSub: { fontSize: fontSize.sm, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  templateCard: {
    width: '47%',
    backgroundColor: colors.bg.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  templateIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  templateName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  templateMeta: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 4 },
  historyCard: { marginBottom: spacing.sm },
  historyRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  historyName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  historyMeta: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  historyDate: { fontSize: fontSize.xs, color: colors.text.muted },
  historyExercise: { fontSize: fontSize.sm, color: colors.text.secondary, marginTop: 2 },

  // Active Workout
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
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  checkBtnDone: { backgroundColor: colors.accent.green },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
    gap: 4,
  },
  addSetText: { fontSize: fontSize.sm, color: colors.accent.green, fontWeight: fontWeight.medium },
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

  // Rest Timer Overlay
  restOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.75)',
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },
  restLabel: { fontSize: fontSize.sm, color: colors.text.muted, marginBottom: spacing.xs },
  restTime: { fontSize: 48, fontWeight: fontWeight.black, color: colors.accent.green },
  restButtons: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  restAdjust: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.bg.elevated,
    borderRadius: radius.sm,
  },
  restAdjustText: { color: colors.text.secondary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  restSkip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.accent.greenBg,
    borderRadius: radius.sm,
  },
  restSkipText: { color: colors.accent.green, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.bg.primary,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary },
  chipRow: { flexDirection: 'row', marginVertical: spacing.md },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.bg.card,
    borderRadius: radius.full,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  chipActive: { backgroundColor: colors.accent.greenBg, borderColor: colors.accent.green },
  chipText: { fontSize: fontSize.sm, color: colors.text.muted },
  chipTextActive: { color: colors.accent.green },
  exerciseList: { marginTop: spacing.sm },
  exerciseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  exerciseItemName: { fontSize: fontSize.md, color: colors.text.primary, fontWeight: fontWeight.medium },
  exerciseItemMeta: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },

  // Create template
  createTemplateCard: { borderStyle: 'dashed', borderWidth: 1, borderColor: colors.brand.blue + '40' },
  modalContentLarge: {
    backgroundColor: colors.bg.primary,
    borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    padding: spacing.lg, maxHeight: '85%',
  },
  tmplInput: {
    backgroundColor: colors.bg.card, borderRadius: radius.md,
    paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
    fontSize: fontSize.md, color: colors.text.primary,
    borderWidth: 1, borderColor: colors.border.subtle, marginBottom: spacing.md,
  },
  tmplLabel: {
    fontSize: fontSize.sm, fontWeight: fontWeight.semibold,
    color: colors.text.primary, marginBottom: spacing.sm,
  },
  tmplList: { maxHeight: 300, marginBottom: spacing.md },
  tmplExRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: spacing.sm, paddingHorizontal: spacing.sm,
    borderBottomWidth: 1, borderBottomColor: colors.border.subtle,
  },
  tmplExRowActive: { backgroundColor: colors.accent.greenBg },
  tmplExInfo: { flex: 1 },
  tmplExName: { fontSize: fontSize.md, color: colors.text.primary, fontWeight: fontWeight.medium },
  tmplExMeta: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  tmplSelected: { marginBottom: spacing.md },
  tmplChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.accent.greenBg, paddingHorizontal: spacing.sm,
    paddingVertical: 4, borderRadius: radius.full, marginRight: spacing.xs,
  },
  tmplChipText: { fontSize: fontSize.xs, color: colors.accent.green },
  tmplSaveBtn: { borderRadius: radius.md, overflow: 'hidden' },
  tmplSaveBtnInner: { paddingVertical: spacing.md, alignItems: 'center' },
  tmplSaveBtnText: { color: '#fff', fontSize: fontSize.md, fontWeight: fontWeight.semibold },
});
