import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, Sheet } from '../ui';
import { exercises, muscleGroupLabels, searchExercises } from '../../data/exercises';
import { WorkoutTemplate } from '../../lib/types';
import { toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';

export function CreateTemplateModal({ visible, onClose, onSave }: {
  visible: boolean; onClose: () => void;
  onSave: (t: WorkoutTemplate) => void;
}) {
  const [name, setName] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<string[]>([]);
  const [search, setSearch] = useState('');

  const filtered = search ? searchExercises(search) : exercises;

  const toggleExercise = (exName: string) => {
    setSelectedExercises((prev) =>
      prev.includes(exName) ? prev.filter((e) => e !== exName) : [...prev, exName]
    );
  };

  const save = () => {
    if (!name.trim()) { haptics.error(); toast('Give your template a name'); return; }
    if (selectedExercises.length === 0) { haptics.error(); toast('Pick at least one exercise'); return; }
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
    <Sheet visible={visible} onClose={onClose} title="Create template" tall>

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

          <ScrollView keyboardShouldPersistTaps="handled" style={styles.tmplList} showsVerticalScrollIndicator={false}>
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
                    <Text style={styles.tmplExMeta}>{muscleGroupLabels[ex.muscleGroup]} · {ex.equipment}</Text>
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
    </Sheet>
  );
}

const styles = StyleSheet.create({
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
  tmplList: { flex: 1, marginBottom: spacing.md },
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
