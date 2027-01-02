import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, SearchBar, Sheet } from '../ui';
import { exercises, muscleGroupLabels, searchExercises } from '../../data/exercises';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';

export function ExercisePickerModal({ visible, onClose, onSelect }: {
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
    <Sheet visible={visible} onClose={onClose} title="Add exercise" tall>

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

          <ScrollView keyboardShouldPersistTaps="handled" style={styles.exerciseList}>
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
    </Sheet>
  );
}

const styles = StyleSheet.create({
  chipRow: { flexGrow: 0, marginVertical: spacing.md },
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
  exerciseList: { flex: 1, marginTop: spacing.sm },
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
});
